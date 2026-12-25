// Every sound is synthesised here with WebAudio: no audio files, nothing to load.
let ctx = null;
const TABLE = {
  collect: [523, 0.20, 'triangle'],
  hit: [130, 0.14, 'sawtooth'],
  strike: [196, 0.10, 'square'],
  mount: [330, 0.16, 'sine'],
  win: [659, 0.60, 'triangle'],
  step: [90, 0.05, 'sine'],
};

export function sfx(name) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const [freq, dur, type] = TABLE[name] || [300, 0.1, 'sine'];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.07, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
    if (name === 'win') {
      const second = ctx.createOscillator();
      const g2 = ctx.createGain();
      second.type = 'triangle';
      second.frequency.value = freq * 1.5;
      g2.gain.setValueAtTime(0.05, ctx.currentTime + 0.18);
      g2.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.18 + dur);
      second.connect(g2).connect(ctx.destination);
      second.start(ctx.currentTime + 0.18);
      second.stop(ctx.currentTime + 0.18 + dur);
    }
  } catch {
    // Audio is optional: a browser without WebAudio still plays the game.
  }
}
