/**
 * Hold-to-speak capture on the audio thread (AudioWorklet), resampled to 16 kHz mono WAV.
 * Push-to-talk means sewing-machine noise never starts a turn.
 */

const WORKLET = `
class Capture extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor("tl-capture", Capture);
`;

export class Recorder {
  private ctx?: AudioContext;
  private stream?: MediaStream;
  private node?: AudioWorkletNode;
  private chunks: Float32Array[] = [];

  async start(): Promise<void> {
    this.chunks = [];
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
    this.ctx = new AudioContext();
    const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
    await this.ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.node = new AudioWorkletNode(this.ctx, "tl-capture");
    this.node.port.onmessage = (e: MessageEvent<Float32Array>) => this.chunks.push(e.data);
    src.connect(this.node);
  }

  /** Stops and returns a 16 kHz mono WAV, or null if nothing useful was captured. */
  async stop(): Promise<{ wav: Blob; seconds: number } | null> {
    const ctx = this.ctx;
    this.node?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    if (!ctx) return null;
    const rate = ctx.sampleRate;
    await ctx.close();
    this.ctx = undefined;
    const length = this.chunks.reduce((n, c) => n + c.length, 0);
    if (length < rate * 0.3) return null; // under 300 ms: treat as an accidental tap
    const pcm = new Float32Array(length);
    let off = 0;
    for (const c of this.chunks) { pcm.set(c, off); off += c.length; }
    const resampled = await resample(pcm, rate, 16000);
    return { wav: encodeWav(resampled, 16000), seconds: length / rate };
  }
}

async function resample(pcm: Float32Array, from: number, to: number): Promise<Float32Array> {
  if (from === to) return pcm;
  const offline = new OfflineAudioContext(1, Math.ceil((pcm.length * to) / from), to);
  const buf = offline.createBuffer(1, pcm.length, from);
  buf.copyToChannel(pcm, 0);
  const src = offline.createBufferSource();
  src.buffer = buf;
  src.connect(offline.destination);
  src.start();
  return (await offline.startRendering()).getChannelData(0);
}

function encodeWav(samples: Float32Array, rate: number): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); str(8, "WAVE");
  str(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, "data"); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}

let current: HTMLAudioElement | undefined;
export function playBase64Wav(b64: string): Promise<void> {
  current?.pause();
  const a = new Audio(`data:audio/wav;base64,${b64}`);
  current = a;
  return new Promise((resolve) => { a.onended = () => resolve(); a.onerror = () => resolve(); void a.play().catch(() => resolve()); });
}
export function stopPlayback() { current?.pause(); }
