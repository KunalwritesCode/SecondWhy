// Small synthesised sounds, always on. No audio files.
let ctx, out, hum;
const env = (g, t, a, d, v) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
const tone = (f, a, d, v, type = 'sine', to) => { if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + d); env(g, t, a, d, v); o.connect(g).connect(out); o.start(t); o.stop(t + a + d + .05); };
const noise = (d, f, q, v) => { if (!ctx) return; const t = ctx.currentTime, b = ctx.createBuffer(1, ctx.sampleRate * d, ctx.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; env(g, t, .003, d, v); s.connect(l).connect(g).connect(out); s.start(t); };
// Browsers keep every page silent until the first click, tap or key press, so the sound starts there.
// The listeners stay, because phones can stop the sound when you leave the page and come back.
function wake() {
  if (ctx?.state === 'running' || navigator.userActivation?.isActive === false) return;
  if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination); }
  ctx.resume().catch(() => { });
}
for (const k of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(k, wake, { capture: true, passive: true });
export function strain(p) { // the hum while holding
  if (!ctx) return;
  if (!hum && p > 0) { const f = ctx.createBiquadFilter(), g = ctx.createGain(), o = [110, 164.8, 220.6].map(v => { const k = ctx.createOscillator(); k.type = 'triangle'; k.frequency.value = v; k.connect(f); k.start(); return k; }); f.type = 'lowpass'; g.gain.value = 0; f.connect(g).connect(out); hum = { f, g, o }; }
  if (hum) { const t = ctx.currentTime; hum.g.gain.setTargetAtTime(p * .22, t, .05); hum.f.frequency.setTargetAtTime(120 + p * p * 1500, t, .05); hum.o.forEach((k, i) => k.frequency.setTargetAtTime([110, 164.8, 220.6][i] * (1 + p * .12), t, .05)); }
}
export const tick = i => { tone(440 * [1, 1.125, 1.25, 1.5][i % 4], .02, 1.1, .08); noise(.10, 5200, 2, .025); };
export const hit = () => { tone(98, .01, 1.6, .35, 'sine', 55); noise(1.4, 1800, .4, .06); [220, 330, 440, 554, 659, 880].forEach((f, i) => setTimeout(() => tone(f, .12, 2.6, .07), i * 70)); };
export const crack = () => { noise(.06, 5200, 1.2, .5); noise(.18, 3100, 3, .2); };
export const burst = () => { noise(.35, 4200, .7, .4); for (let i = 0; i < 16; i++) setTimeout(() => tone(1800 + Math.random() * 5200, .002, .12 + Math.random() * .4, .035), Math.random() * 420); };
export const mend = i => { const s = [392, 440, 523, 587, 659, 784][i % 6]; tone(s, .01, 1.0, .14, 'triangle'); setTimeout(() => tone(s * 1.5, .01, 1.2, .09), 90); };
