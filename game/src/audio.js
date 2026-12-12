// audio.js — tiny WebAudio synth: snips, chimes, thuds and coin ticks.
// No audio files; every sound is two or three oscillators shaped by an
// envelope, created lazily on the first user gesture so browsers allow it.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

// One shaped tone: frequency glide, short decay, optional waveform.
function tone(freqFrom, freqTo, seconds, type = 'sine', volume = 0.16, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

// A little noise burst for snips and leaf-rustle.
function noiseBurst(seconds, volume = 0.1, delay = 0, highpass = 1200) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const length = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = highpass;
  const gain = ac.createGain();
  gain.gain.value = volume;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(start);
}

export const sounds = {
  select() { tone(660, 880, 0.08, 'triangle', 0.08); },
  playCard() { noiseBurst(0.09, 0.07, 0, 900); tone(440, 660, 0.12, 'triangle', 0.1, 0.02); },
  attack() { noiseBurst(0.12, 0.14, 0, 2000); tone(220, 90, 0.16, 'sawtooth', 0.1); },
  block() { tone(180, 140, 0.14, 'square', 0.07); tone(520, 520, 0.1, 'sine', 0.06, 0.03); },
  hurt() { tone(160, 70, 0.22, 'sawtooth', 0.14); },
  poison() { tone(900, 300, 0.25, 'sine', 0.09); tone(1200, 500, 0.2, 'sine', 0.05, 0.06); },
  draw() { noiseBurst(0.06, 0.05, 0, 1600); },
  endTurn() { tone(392, 392, 0.1, 'triangle', 0.1); tone(330, 330, 0.12, 'triangle', 0.1, 0.1); },
  coin() { tone(1320, 1320, 0.07, 'square', 0.05); tone(1760, 1760, 0.12, 'square', 0.05, 0.07); },
  reward() { [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.1, i * 0.09)); },
  heal() { tone(523, 784, 0.3, 'sine', 0.1); },
  death() { tone(320, 60, 0.4, 'triangle', 0.12); noiseBurst(0.25, 0.06, 0, 500); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.24, 'triangle', 0.12, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.94, 0.3, 'triangle', 0.11, i * 0.18)); },
  error() { tone(200, 160, 0.12, 'square', 0.06); },
};
