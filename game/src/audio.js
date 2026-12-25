// audio.js — original WebAudio signals, created only after a user gesture.
let context = null;
let muted = false;

export function ensureAudio() {
  if (!context) {
    try {
      context = new (window.AudioContext || window.webkitAudioContext)();
    } catch (error) {
      context = null;
    }
  }
  if (context && context.state === 'suspended') context.resume();
  return context;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(frequency, duration, type, volume, delay) {
  if (muted) return;
  const audio = ensureAudio();
  if (!audio) return;
  const start = audio.currentTime + (delay || 0);
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type || 'sine';
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume || 0.06, start + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.04);
}

export const sfx = {
  chime() { tone(660, 0.22, 'sine', 0.07, 0); tone(990, 0.28, 'sine', 0.05, 0.08); },
  thud() { tone(95, 0.16, 'triangle', 0.1, 0); },
  mount() { tone(390, 0.12, 'square', 0.035, 0); tone(620, 0.16, 'square', 0.035, 0.07); },
  step() { tone(180, 0.045, 'triangle', 0.018, 0); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'sine', 0.06, i * 0.11)); },
  lose() { tone(220, 0.4, 'sawtooth', 0.04, 0); tone(155, 0.6, 'sawtooth', 0.04, 0.14); },
};
