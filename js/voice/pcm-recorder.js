/* Captura audio del micrófono en PCM16 a 16 kHz mono (base64) para Gemini Live.
 * Flujo continuo con cancelación de eco por hardware: sin pitidos del sistema ni cortes por silencio. */

export const TARGET_RATE = 16000;
const BUFFER_SIZE = 4096;
const INT16_MAX = 0x7fff;
const INT16_MIN = 0x8000;

export function downsampleToInt16(float32, inputRate) {
  if (inputRate === TARGET_RATE) {
    const out = new Int16Array(float32.length);
    for (let i = 0; i < float32.length; i++) {
      const s = Math.max(-1, Math.min(1, float32[i]));
      out[i] = s < 0 ? Math.round(s * INT16_MIN) : Math.round(s * INT16_MAX);
    }
    return out;
  }
  const ratio = inputRate / TARGET_RATE;
  const outLen = Math.floor(float32.length / ratio);
  const out = new Int16Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const a = float32[idx] || 0;
    const b = float32[Math.min(idx + 1, float32.length - 1)] || a;
    const s = Math.max(-1, Math.min(1, a + (b - a) * frac));
    out[i] = s < 0 ? Math.round(s * INT16_MIN) : Math.round(s * INT16_MAX);
  }
  return out;
}

export function int16ToBase64(int16) {
  const bytes = new Uint8Array(int16.buffer, int16.byteOffset, int16.byteLength);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

export class PcmRecorder {
  #stream = null;
  #ctx = null;
  #source = null;
  #proc = null;
  #paused = false;
  #onChunk;

  constructor({ onChunk } = {}) {
    this.#onChunk = onChunk;
  }

  get active() {
    return Boolean(this.#stream);
  }

  setPaused(paused) {
    this.#paused = Boolean(paused);
  }

  async start() {
    if (this.#stream) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Este dispositivo no permite capturar micrófono. Escríbele a Bía.');
    }
    /* Se crea dentro del gesto táctil antes del primer await para evitar que quede suspended. */
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (err) {
      ctx.close().catch(() => {});
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        throw new Error('Permite el micrófono para hablar con Bía.');
      }
      throw new Error('No se pudo abrir el micrófono.');
    }

    if (ctx.state === 'suspended') await ctx.resume();

    const source = ctx.createMediaStreamSource(stream);
    const proc = ctx.createScriptProcessor(BUFFER_SIZE, 1, 1);

    proc.onaudioprocess = (e) => {
      e.outputBuffer.getChannelData(0).fill(0);
      if (this.#paused || !this.#onChunk) return;
      const pcm = downsampleToInt16(e.inputBuffer.getChannelData(0), ctx.sampleRate);
      if (pcm.length > 0) this.#onChunk(int16ToBase64(pcm));
    };

    source.connect(proc);
    proc.connect(ctx.destination);

    this.#stream = stream;
    this.#ctx = ctx;
    this.#source = source;
    this.#proc = proc;
  }

  stop() {
    if (this.#proc) {
      this.#proc.onaudioprocess = null;
      try { this.#proc.disconnect(); } catch {}
    }
    try { this.#source?.disconnect(); } catch {}
    this.#stream?.getTracks().forEach((t) => t.stop());
    if (this.#ctx && this.#ctx.state !== 'closed') {
      this.#ctx.close().catch(() => {});
    }
    this.#proc = null;
    this.#source = null;
    this.#stream = null;
    this.#ctx = null;
    this.#paused = false;
  }
}
