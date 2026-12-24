// audio.js — suara WebAudio disintesis: ombak, angin, lonceng, klik, sukses, petir. Tanpa file eksternal.
let ctx = null, master = null, muted = false, waveGain = null, windGain = null;

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    // Ombak: noise lowpass dengan LFO pelan
    const waveSrc = ctx.createBufferSource(); waveSrc.buffer = noiseBuffer(4); waveSrc.loop = true;
    const waveFilter = ctx.createBiquadFilter(); waveFilter.type = 'lowpass'; waveFilter.frequency.value = 420;
    waveGain = ctx.createGain(); waveGain.gain.value = 0.10;
    waveSrc.connect(waveFilter).connect(waveGain).connect(master); waveSrc.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.045;
    lfo.connect(lfoGain).connect(waveGain.gain); lfo.start();
    // Angin: noise bandpass
    const windSrc = ctx.createBufferSource(); windSrc.buffer = noiseBuffer(3); windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 700; windFilter.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0.02;
    windSrc.connect(windFilter).connect(windGain).connect(master); windSrc.start();
  } catch (e) { ctx = null; }
}
export function setStormAudio(level) { // level 0..1
  if (!ctx) return;
  windGain.gain.value = 0.02 + level * 0.16;
  waveGain.gain.value = 0.10 + level * 0.10;
}
function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
export const sfx = {
  click: () => tone(660, 0.08, 'triangle', 0.12),
  pickup: () => { tone(880, 0.12, 'sine', 0.14); tone(1318, 0.18, 'sine', 0.12, 0.07); },
  bell: () => { tone(1046, 1.4, 'sine', 0.16); tone(1568, 1.0, 'sine', 0.07); tone(2093, 0.6, 'sine', 0.04); },
  success: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.15, i * 0.13)),
  splash: () => tone(300, 0.25, 'sine', 0.08, 0, 90),
  thud: () => tone(90, 0.3, 'sine', 0.22, 0, 45),
  jump: () => tone(380, 0.16, 'sine', 0.06, 0, 620),
  thunder: () => {
    if (!ctx || muted) return;
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(1.6);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
    src.connect(f).connect(g).connect(master); src.start();
  },
};
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}
export const isMuted = () => muted;
