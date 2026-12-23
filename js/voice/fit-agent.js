/* Sesión de voz de Bía en el navegador: estado de la charla, flujo continuo de micrófono,
 * avisos del entreno y herramientas. La conexión con cada proveedor vive en su archivo
 * (gemini-live.js, openai-realtime.js), el audio entrante en pcm-recorder.js y el saliente en pcm-player.js.
 * Es un adaptador del navegador, no un servicio: las reglas viven en services/bia/. */

import { buildSystemInstruction } from '../services/bia/prompt.js';
import { getAgentConfig } from '../services/bia/config.js';
import { executeToolCall } from '../services/bia/tools.js';
import { captureSpokenEffort } from '../services/effort.js';
import { loadFitChat, formatChatForContext } from '../services/fit-chat.js';
import { state, isModuleOn } from '../store.js';
import { emit, EVENTS } from '../utils/events.js';
import { GeminiLiveTransport } from './gemini-live.js';
import { OpenAIRealtimeTransport } from './openai-realtime.js';
import { PcmPlayer } from './pcm-player.js';
import { PcmRecorder } from './pcm-recorder.js';

/* Espera corta tras acabar la voz de Bía para no recoger eco del altavoz. */
const RESUME_MIC_AFTER_SPEECH_MS = 320;
const IDLE_DISCONNECT_MAX_MS = 12000;

const contextNote = (note) =>
  `[CONTEXTO DE ENTRENAMIENTO - NO LO DIGAS EN VOZ ALTA]: ${note}. Usa esto únicamente como contexto para tus próximas intervenciones.`;
const systemEvent = (instruction) => `[EVENTO DEL SISTEMA]: ${instruction}`;

let currentAgentInstance = null;
let autoConnectPromise = null;

export function getActiveAgent() {
  return currentAgentInstance;
}

/* Conecta Bía en silencio (micrófono apagado) durante un entreno si el atleta ya tiene clave
 * y dejó activada la conexión automática. Si falla o no hay red, nunca rompe el entreno. */
export async function ensureWorkoutAgent() {
  if (!isModuleOn('modBia') || state.settings.biaAutoConectar === false) return null;
  if (currentAgentInstance?.connected) return currentAgentInstance;
  if (autoConnectPromise) return autoConnectPromise;
  autoConnectPromise = (async () => {
    try {
      const config = await getAgentConfig();
      if (!config.activeKey) return null;
      const agent = currentAgentInstance || new FitAgent(config);
      await agent.connect();
      agent.muteMic();
      const prior = formatChatForContext(await loadFitChat());
      if (prior) agent.seedPriorChat(prior);
      return agent;
    } catch {
      if (currentAgentInstance && !currentAgentInstance.connected) currentAgentInstance = null;
      return null;
    } finally {
      autoConnectPromise = null;
    }
  })();
  return autoConnectPromise;
}

export class FitAgent {
  #provider;
  #transport;
  #player;
  #recorder;
  #handlers = {};
  #isLiveMode = false;
  #isSpeaking = false;
  #isMuted = false;
  #isUserSpeaking = false;
  #pendingCheckIn = null;
  #userTranscript = '';
  #resumeTimer = null;
  #connectPromise = null;
  #disconnectAfterIdle = false;
  #idleDisconnectTimer = null;

  /* config: el resultado de getAgentConfig(). */
  constructor(config) {
    this.#provider = config.provider === 'openai' ? 'openai' : 'gemini';
    this.#player = new PcmPlayer({ onIdle: () => this.#onPlaybackIdle() });
    this.#recorder = new PcmRecorder({
      onChunk: (base64) => {
        if (this.connected && this.#isLiveMode && !this.#isMuted && !this.#isSpeaking) {
          this.#transport.sendAudioChunk?.(base64);
        }
      },
    });
    const hooks = this.#transportHooks();
    const apiKey = (config.activeKey || '').trim();
    this.#transport = this.#provider === 'openai'
      ? new OpenAIRealtimeTransport(apiKey, config.openaiModel, hooks)
      : new GeminiLiveTransport(apiKey, hooks);
    currentAgentInstance = this;
  }

  get provider() { return this.#provider; }
  get connected() { return this.#transport.connected; }
  get isLiveMode() { return this.#isLiveMode; }
  get isMuted() { return this.#isMuted; }

  on(event, fn) { this.#handlers[event] = fn; return this; }
  #emit(event, ...args) { this.#handlers[event]?.(...args); }

  async connect() {
    if (this.connected) return;
    if (this.#connectPromise) return this.#connectPromise;
    this.#connectPromise = (async () => {
      try {
        await this.#transport.connect(await buildSystemInstruction());
      } finally {
        this.#connectPromise = null;
      }
    })();
    return this.#connectPromise;
  }

  /* Desbloquea el audio tras un toque del atleta para que Bía hable sin micrófono activo. */
  unlockAudio() {
    this.#player.resume().catch(() => {});
  }

  disconnect() {
    this.#disconnectAfterIdle = false;
    if (this.#idleDisconnectTimer) {
      clearTimeout(this.#idleDisconnectTimer);
      this.#idleDisconnectTimer = null;
    }
    const wasConnected = this.connected;
    this.stopLiveMode();
    this.#transport.close();
    if (currentAgentInstance === this) currentAgentInstance = null;
    if (wasConnected) emit(EVENTS.AGENT_STATUS, { connected: false });
  }

  /* Cierra al terminar de hablar (o al instante si está en silencio). */
  disconnectWhenIdle() {
    if (!this.connected || !this.#isSpeaking) {
      this.disconnect();
      return;
    }
    this.#disconnectAfterIdle = true;
    clearTimeout(this.#idleDisconnectTimer);
    this.#idleDisconnectTimer = setTimeout(() => this.disconnect(), IDLE_DISCONNECT_MAX_MS);
  }

  /* --- Lo que el entreno le dice a Bía --- */

  /* Nota invisible: Bía la usa de contexto y no habla. */
  sendContext(note) {
    if (!this.connected) return;
    this.#transport.sendContext(contextNote(note));
  }

  /* Historial de la charla tras cerrar la app. Una sola vez al abrir sesión nueva. */
  seedPriorChat(transcript) {
    const note = String(transcript || '').trim();
    if (!note) return;
    this.sendContext(
      `Conversación previa de esta charla:\n${note}\n\nNo la repitas ni la contestes. Espera la siguiente frase del atleta.`
    );
  }

  /* Aviso de fin de descanso: Bía habla. Si el atleta está hablando, espera a que termine. */
  triggerCheckIn(instruction) {
    if (!this.connected) return;
    if (this.#isUserSpeaking) {
      this.#pendingCheckIn = instruction;
      return;
    }
    this.#stopAudio();
    this.#transport.sendUserTurn(systemEvent(instruction));
  }

  cancelPendingCheckIn() {
    this.#pendingCheckIn = null;
  }

  sendText(text) {
    if (!this.connected) throw new Error('Bía no está conectada');
    this.#stopAudio();
    this.#userTranscript = '';
    this.#emit('user_message', text);
    this.#deliverText(text);
  }

  /* Si la frase es solo un esfuerzo («fácil», «8»), se anota sin pasar por la IA. */
  async #deliverText(text) {
    const saved = await captureSpokenEffort(text);
    if (saved) {
      this.#emit('effort_saved', saved);
      this.sendContext('El esfuerzo ya quedó anotado. No hables, no preguntes y no escribas comentarios.');
      return;
    }
    this.#transport.sendUserTurn(text);
  }

  /* --- Micrófono continuo (PCM16 en Gemini, WebRTC en OpenAI) --- */

  muteMic() {
    const wasStreaming = this.#recorder.active && !this.#isMuted;
    this.#isMuted = true;
    this.#clearResumeTimer();
    this.#recorder.setPaused(true);
    this.#transport?.setMicEnabled?.(false);
    if (this.connected && wasStreaming) this.#transport.endAudioStream();
    this.#emit('mic_muted');
  }

  unmuteMic() {
    this.#isMuted = false;
    this.#clearResumeTimer();
    if (this.#isLiveMode && !this.#isSpeaking) {
      this.#recorder.setPaused(false);
      this.#transport?.setMicEnabled?.(true);
    }
    this.#emit('mic_unmuted');
  }

  async startLiveMode() {
    if (!this.connected) throw new Error('Conéctate primero para activar voz');
    if (this.#isLiveMode) {
      if (this.#isMuted) this.unmuteMic();
      return;
    }
    await this.#player.resume();
    this.#isMuted = false;
    if (this.#provider === 'gemini') {
      await this.#recorder.start();
      this.#recorder.setPaused(this.#isSpeaking);
    } else {
      this.#transport?.setMicEnabled?.(true);
    }
    this.#isLiveMode = true;
    this.#emit('live_mode_started');
    if (!this.#isSpeaking) this.#emit('listening');
  }

  stopLiveMode() {
    if (!this.#isLiveMode && !this.#recorder.active) return;
    const wasStreaming = this.#recorder.active && !this.#isMuted;
    this.#isLiveMode = false;
    this.#clearResumeTimer();
    this.#recorder.stop();
    this.#transport?.setMicEnabled?.(false);
    if (this.connected && wasStreaming) this.#transport.endAudioStream();
    this.#userTranscript = '';
    this.#isUserSpeaking = false;
    this.#stopAudio();
    this.#emit('live_mode_stopped');
  }

  #clearResumeTimer() {
    if (!this.#resumeTimer) return;
    clearTimeout(this.#resumeTimer);
    this.#resumeTimer = null;
  }

  #scheduleMicResume() {
    this.#clearResumeTimer();
    this.#resumeTimer = setTimeout(() => {
      this.#resumeTimer = null;
      if (!this.#isLiveMode || this.#isMuted || this.#isSpeaking) return;
      this.#recorder.setPaused(false);
      this.#emit('listening');
    }, RESUME_MIC_AFTER_SPEECH_MS);
  }

  #flushUserTranscript() {
    const text = this.#userTranscript.trim();
    this.#userTranscript = '';
    this.#isUserSpeaking = false;
    if (text) this.#emit('user_message', text);
  }

  /* --- Voz de Bía y respuestas del proveedor --- */

  #transportHooks() {
    return {
      emit: (event, ...args) => {
        if (event === 'user_transcript_chunk') {
          this.#isUserSpeaking = true;
          this.#userTranscript += args[0] || '';
          this.#emit('interim_speech', this.#userTranscript.trim());
          return;
        }
        if (event === 'transcript_chunk' || event === 'turn_complete') {
          this.#flushUserTranscript();
        }
        this.#emit(event, ...args);
        if (event === 'ready') emit(EVENTS.AGENT_STATUS, { connected: true });
      },
      runTool: (name, args) => this.#runTool(name, args),
      playAudio: (base64) => {
        this.#flushUserTranscript();
        this.#clearResumeTimer();
        this.#recorder.setPaused(true);
        this.#player.enqueue(base64);
        this.#setSpeaking(true);
      },
      stopAudio: () => this.#stopAudio(),
      setSpeaking: (speaking) => this.#setSpeaking(speaking),
      setUserSpeaking: (speaking) => { this.#isUserSpeaking = speaking; },
      onClosed: () => {
        this.stopLiveMode();
        if (currentAgentInstance === this) currentAgentInstance = null;
        this.#emit('disconnected');
        emit(EVENTS.AGENT_STATUS, { connected: false });
      },
    };
  }

  #setSpeaking(speaking) {
    this.#isSpeaking = speaking;
    this.#emit(speaking ? 'speaking_start' : 'speaking_end');
    if (!speaking && this.#disconnectAfterIdle) this.disconnect();
  }

  #stopAudio() {
    this.#player.stop();
    this.#setSpeaking(false);
  }

  /* Cuando Bía termina de hablar, se reanuda el envío de audio sin reabrir el micrófono. */
  #onPlaybackIdle() {
    this.#setSpeaking(false);
    if (this.#pendingCheckIn) {
      const checkIn = this.#pendingCheckIn;
      this.#pendingCheckIn = null;
      this.triggerCheckIn(checkIn);
      return;
    }
    if (this.#isLiveMode && !this.#isMuted) this.#scheduleMicResume();
  }

  async #runTool(name, args) {
    this.#flushUserTranscript();
    const result = await executeToolCall(name, args);
    if (name === 'usar_ejercicio' && result?.ok && result.exercise) {
      this.#emit('exercise_selected', result.exercise);
    }
    this.#emit('memory_updated', name, args, result);
    return result;
  }
}
