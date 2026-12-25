// audio.js — tiny original WebAudio blips, created on the first user gesture.
let ac = null;

export function ensureAudio() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      ac = null;
    }
  }
  if (ac && ac.state === 'suspended') ac.resume();
  return ac;
}

function tone(freq, dur, type, gain, when) {
  const a = ensureAudio();
  if (!a) return;
  const t0 = a.currentTime + (when || 0);
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type || 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain || 0.08, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

export const sfx = {
  chime() {
    tone(660, 0.25, 'sine', 0.08, 0);
    tone(990, 0.3, 'sine', 0.06, 0.08);
  },
  thud() {
    tone(90, 0.18, 'triangle', 0.12, 0);
  },
  mount() {
    tone(440, 0.12, 'square', 0.04, 0);
    tone(660, 0.15, 'square', 0.04, 0.07);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'sine', 0.07, i * 0.12));
  },
  lose() {
    tone(220, 0.5, 'sawtooth', 0.05, 0);
    tone(160, 0.7, 'sawtooth', 0.05, 0.15);
  },
};
