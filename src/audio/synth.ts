export type SoundStyle = 'pluck' | 'tone';

let ctx: AudioContext | null = null;
const pluckCache = new Map<number, AudioBuffer>();

function ensureCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Karplus-Strong plucked string, rendered into a cached buffer per note. */
function pluckBuffer(ac: AudioContext, midi: number): AudioBuffer {
  const cached = pluckCache.get(midi);
  if (cached) return cached;
  const sr = ac.sampleRate;
  const seconds = 2.5;
  const length = Math.floor(sr * seconds);
  const buf = ac.createBuffer(1, length, sr);
  const data = buf.getChannelData(0);
  const period = Math.max(2, Math.round(sr / midiToFreq(midi)));
  for (let i = 0; i < period; i++) data[i] = Math.random() * 2 - 1;
  for (let i = period; i < length; i++) {
    data[i] = 0.996 * 0.5 * (data[i - period] + data[i - period + 1]);
  }
  pluckCache.set(midi, buf);
  return buf;
}

function startPluck(ac: AudioContext, midi: number, t: number, out: AudioNode) {
  const src = ac.createBufferSource();
  src.buffer = pluckBuffer(ac, midi);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(1, t + 0.004);
  src.connect(gain);
  gain.connect(out);
  src.start(t);
}

function startTone(ac: AudioContext, midi: number, t: number, out: AudioNode) {
  const freq = midiToFreq(midi);
  const osc = ac.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  const osc2 = ac.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.value = freq * 2;
  const mix2 = ac.createGain();
  mix2.gain.value = 0.25;
  const env = ac.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.9, t + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0005, t + 1.6);
  osc.connect(env);
  osc2.connect(mix2);
  mix2.connect(env);
  env.connect(out);
  osc.start(t);
  osc2.start(t);
  osc.stop(t + 1.7);
  osc2.stop(t + 1.7);
}

/** Play a chord, low to high, lightly strummed. */
export function playChord(midis: number[], style: SoundStyle, strumMs = 35) {
  if (midis.length === 0) return;
  const ac = ensureCtx();
  const t0 = ac.currentTime + 0.03;
  const sorted = [...midis].sort((a, b) => a - b);
  const master = ac.createGain();
  master.gain.value = Math.min(0.5, 1.4 / sorted.length);
  master.connect(ac.destination);
  sorted.forEach((m, i) => {
    const t = t0 + (i * strumMs) / 1000;
    if (style === 'pluck') startPluck(ac, m, t, master);
    else startTone(ac, m, t, master);
  });
}

export function playNote(midi: number, style: SoundStyle) {
  playChord([midi], style, 0);
}
