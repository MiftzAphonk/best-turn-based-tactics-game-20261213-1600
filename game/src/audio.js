// WebAudio synth — no assets. Sea-shanty arpeggio + combat blips. Mute persisted.
let ctx = null, master = null, musicTimer = null, step = 0;
export let muted = false;
try { muted = localStorage.getItem('tideborne-muted') === '1'; } catch {}
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('tideborne-muted', m ? '1' : '0'); } catch {}
  if (master) master.gain.value = m ? 0 : 0.5;
}
function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return true;
  } catch { return false; }
}
function tone(freq, dur = 0.15, type = 'sine', vol = 0.2, slide = 0) {
  if (!ensure() || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g); g.connect(master); o.start(); o.stop(ctx.currentTime + dur);
}
function noise(dur = 0.2, vol = 0.15, freq = 800) {
  if (!ensure() || muted) return;
  const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start();
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.12),
  move: () => noise(0.12, 0.06, 500),
  hit: () => { noise(0.15, 0.2, 1200); tone(180, 0.12, 'square', 0.1, -80); },
  crit: () => { tone(880, 0.2, 'sawtooth', 0.15, 440); noise(0.25, 0.2, 2000); },
  miss: () => tone(300, 0.15, 'sine', 0.08, 200),
  heal: () => { tone(523, 0.2, 'sine', 0.12); setTimeout(() => tone(784, 0.25, 'sine', 0.12), 90); },
  death: () => tone(220, 0.5, 'triangle', 0.18, -160),
  tide: () => noise(0.9, 0.22, 400),
  victory: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.16), i * 140)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.16), i * 180)),
  ability: () => tone(440, 0.25, 'sawtooth', 0.08, 330),
  turn: () => tone(392, 0.12, 'triangle', 0.1),
};
// D dorian shanty loop, generated
const MELODY = [293, 0, 349, 440, 392, 349, 293, 0, 261, 293, 349, 293, 220, 0, 293, 0,
  293, 0, 349, 440, 523, 440, 392, 349, 440, 392, 349, 293, 261, 0, 293, 0];
export function startMusic() {
  if (musicTimer || !ensure()) return;
  musicTimer = setInterval(() => {
    if (muted) return;
    const f = MELODY[step % MELODY.length];
    if (f) tone(f, 0.32, 'triangle', 0.07);
    if (step % 8 === 0) tone(146, 0.7, 'sine', 0.09);
    if (step % 4 === 2) noise(0.08, 0.02, 3000);
    step++;
  }, 300);
}
export function unlockAudio() { ensure(); startMusic(); }
