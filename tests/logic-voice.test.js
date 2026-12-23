import test from 'node:test';
import assert from 'node:assert/strict';
import { downsampleToInt16, int16ToBase64, TARGET_RATE } from '../js/voice/pcm-recorder.js';
import { GeminiLiveTransport } from '../js/voice/gemini-live.js';

test('downsampleToInt16 convierte 48 kHz a 16 kHz PCM16 respetando amplitud y límites', () => {
  const inputRate = 48000;
  const len = 480;
  const src = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    src[i] = Math.sin((2 * Math.PI * 440 * i) / inputRate) * 0.5;
  }
  const pcm = downsampleToInt16(src, inputRate);
  assert.equal(pcm.length, Math.floor(len / (inputRate / TARGET_RATE)));
  const maxAbs = Math.max(...Array.from(pcm, Math.abs));
  assert.ok(maxAbs > 15000 && maxAbs <= 17000, `amplitud esperada ~16384, fue ${maxAbs}`);

  const clamped = downsampleToInt16(new Float32Array([-2, -1, 0, 1, 2]), TARGET_RATE);
  assert.deepEqual(Array.from(clamped), [-32768, -32768, 0, 32767, 32767]);
});

test('int16ToBase64 codifica PCM16 little-endian reversible', () => {
  const samples = new Int16Array([0, 1000, -1000, 32767, -32768]);
  const b64 = int16ToBase64(samples);
  const decoded = Buffer.from(b64, 'base64');
  assert.equal(decoded.byteLength, samples.byteLength);
  for (let i = 0; i < samples.length; i++) {
    assert.equal(decoded.readInt16LE(i * 2), samples[i]);
  }
});

test('GeminiLiveTransport envía setup con inputAudioTranscription y audio PCM16 en realtimeInput.audio', async () => {
  const sent = [];
  const emitted = [];
  const played = [];
  let wsInstance = null;

  const prevWS = globalThis.WebSocket;
  class FakeWebSocket {
    static OPEN = 1;
    readyState = 1;
    binaryType = '';
    constructor(url) {
      this.url = url;
      wsInstance = this;
      queueMicrotask(() => {
        this.onopen?.();
        this.onmessage?.({ data: JSON.stringify({ setupComplete: {} }) });
      });
    }
    send(raw) { sent.push(JSON.parse(raw)); }
    close() { this.readyState = 3; }
  }
  globalThis.WebSocket = FakeWebSocket;

  try {
    const transport = new GeminiLiveTransport('test-key', {
      emit: (ev, ...args) => emitted.push([ev, ...args]),
      runTool: async () => ({ ok: true }),
      playAudio: (b64) => played.push(b64),
      stopAudio: () => {},
      onClosed: () => {},
    });

    await transport.connect('Instrucción de prueba');
    assert.equal(transport.connected, true);
    assert.deepEqual(sent[0].setup.inputAudioTranscription, {});
    assert.deepEqual(sent[0].setup.outputAudioTranscription, {});

    transport.sendAudioChunk('AAAA');
    assert.deepEqual(sent[1], {
      realtimeInput: {
        audio: { mimeType: 'audio/pcm;rate=16000', data: 'AAAA' },
      },
    });
    assert.equal('mediaChunks' in sent[1].realtimeInput, false);

    await wsInstance.onmessage({
      data: JSON.stringify({
        serverContent: {
          inputTranscription: { text: 'hola bía' },
          outputTranscription: { text: 'Hola, listo para entrenar.' },
          modelTurn: { parts: [{ inlineData: { data: 'PCMOUT' } }] },
          turnComplete: true,
        },
      }),
    });

    assert.deepEqual(emitted, [
      ['ready'],
      ['user_transcript_chunk', 'hola bía'],
      ['transcript_chunk', 'Hola, listo para entrenar.'],
      ['turn_complete'],
    ]);
    assert.deepEqual(played, ['PCMOUT']);
    transport.close();
  } finally {
    globalThis.WebSocket = prevWS;
  }
});
