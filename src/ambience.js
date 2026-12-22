// The sounds of the Focus room. Everything is made here, with no recordings and no words, because lyrics
// get in the way of reading. Each vibe is drawn once as a loop of one or two minutes, then simply repeats,
// so a hidden tab or a busy laptop can't make it stutter.
const R = 32000, TAIL = 5, LEN = { rain: 48, forest: 64, train: 57.6, lofi: 320 / 3 }, LEVEL = { rain: .050, forest: .042, train: .075, lofi: .078 };
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function kit(L, seed) {
  const c = new OfflineAudioContext(2, Math.ceil((L + TAIL) * R), R), rnd = rng(seed), out = c.createGain(); out.connect(c.destination);
  const gain = (v, to = out) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (type, f, q = .7, to = out) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }, spots = new Map(), pan = (p, to = out) => { const at = Math.round(p * 4) / 4; if (!spots.has(to)) spots.set(to, {}); return spots.get(to)[at] ||= (n => { n.pan.value = at; n.connect(to); return n; })(c.createStereoPanner()); };
  // Steady noise, with ends that overlap so the loop has no seam.
  function noise(kind, to) {
    const n = Math.ceil((L + TAIL) * R), b = c.createBuffer(2, n, R); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let a = 0, p = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1; if (kind === 'brown') { a = (a + .02 * w) / 1.02; d[i] = a * 3.5; } else if (kind === 'pink') { p[0] = .99886 * p[0] + w * .0555179; p[1] = .99332 * p[1] + w * .0750759; p[2] = .969 * p[2] + w * .153852; p[3] = .8665 * p[3] + w * .3104856; p[4] = .55 * p[4] + w * .5329522; p[5] = -.7616 * p[5] - w * .016898; d[i] = (p[0] + p[1] + p[2] + p[3] + p[4] + p[5] + p[6] + w * .5362) * .11; p[6] = w * .115926; } else d[i] = w; const t = i / R, f = t < TAIL ? Math.sin(t / TAIL * Math.PI / 2) : t > L ? Math.cos((t - L) / TAIL * Math.PI / 2) : 1; d[i] *= f; } }
    const s = c.createBufferSource(); s.buffer = b; s.connect(to); s.start(); return s;
  }
  // A slow swell that fits the loop a whole number of times.
  const swell = (param, mid, by, times, phase = 0) => { const n = 256, v = new Float32Array(n + 1); for (let i = 0; i <= n; i++) v[i] = mid + by * Math.sin((i / n * (L + TAIL) / L * times + phase) * Math.PI * 2); param.setValueCurveAtTime(v, 0, L + TAIL - .01); };
  const room = (sec, bright, wet) => { const n = Math.ceil(sec * R), b = c.createBuffer(2, n, R); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { l += ((rnd() * 2 - 1) - l) * bright; d[i] = l * Math.pow(1 - i / n, 2.6); } } const v = c.createConvolver(); v.buffer = b; v.connect(gain(wet)); return v; };
  const blip = (t, f, to, { a = .004, d = .1, v = .1, type = 'sine', slide = null }) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) for (const [dt, ff] of slide) o.frequency.linearRampToValueAtTime(ff, t + dt); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + a, d / 3.2); o.connect(g).connect(to); o.start(t); o.stop(t + a + d * 2.2); };
  const strip = c.createBuffer(1, R * 2, R); { const x = strip.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = rnd() * 2 - 1; }
  const puff = (t, to, { a = .003, d = .1, v = .2 }) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = strip; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + a, d / 3.2); s.connect(g).connect(to); s.start(t, rnd() * 1.4, a + d * 2); };
  return { L, c, rnd, out, gain, filt, pan, noise, swell, room, blip, puff };
}

// Each scene is a bed that runs the whole loop, plus short parts that are drawn side by side and laid over it.
const SCENES = {
  rain: { // steady rain on leaves, with drips close by
    bed(k) { const body = k.gain(.55), top = k.filt('lowpass', 6200, .5, k.filt('highpass', 380, .5, body)); k.noise('pink', top); k.swell(body.gain, .55, .09, 3); const low = k.gain(.34); k.noise('brown', k.filt('lowpass', 260, .5, low)); k.swell(low.gain, .34, .10, 2, .3); },
    parts: 6, part(k) { const drips = k.gain(1); drips.connect(k.room(1.1, .5, .20)); for (let t = 0; t < k.L; t += .03 + k.rnd() * .13) { const f = 900 + Math.pow(k.rnd(), 2) * 3400; k.blip(t, f, k.pan(k.rnd() * 1.6 - .8, drips), { a: .001, d: .018 + k.rnd() * .035, v: .03 + Math.pow(k.rnd(), 3) * .22, slide: [[.03, f * (1.1 + k.rnd() * .5)]] }); } },
  },
  forest: { // a stream, wind in the trees, a few birds far apart
    bed(k) { const st = k.gain(.30); k.noise('pink', k.filt('bandpass', 950, .55, st)); k.swell(st.gain, .30, .05, 5); const wind = k.gain(.42), wf = k.filt('bandpass', 330, .6, wind); k.noise('brown', wf); k.swell(wind.gain, .42, .20, 3); k.swell(wf.frequency, 330, 110, 3, .1); },
    parts: 8, part(k, n) {
      for (let t = 0; t < k.L; t += .05 + k.rnd() * .16) k.blip(t, 420 + k.rnd() * 900, k.pan(-.5 + k.rnd() * .5), { a: .004, d: .05 + k.rnd() * .06, v: .05 * k.rnd(), slide: [[.06, 600 + k.rnd() * 1000]] });
      const wet = k.room(2.4, .55, .5), g = k.gain(.5, k.pan(k.rnd() * 1.6 - .8)); g.connect(wet); const t = k.rnd() * 3, v = k.gain([.26, .34, .15, .20, .13][n % 5], g);
      if (n % 5 === 0 || n % 5 === 3) { let at = t; for (let i = 0; i < 4 + k.rnd() * 3; i++) { const f = [2100, 2500, 2800, 3150][k.rnd() * 4 | 0], d = .13 + k.rnd() * .12; k.blip(at, f, v, { a: .02, d, v: .5, slide: [[d * .5, f * (1 + k.rnd() * .10)], [d, f * .95]] }); at += d + .05 + k.rnd() * .10; } }
      else if (n % 5 === 1) [[0, .34, 470], [.44, .60, 520], [1.18, .32, 470]].forEach(([dt, d, f]) => k.blip(t + dt, f, v, { a: .07, d, v: .55, slide: [[d * .4, f * 1.06], [d, f * .96]] }));
      else for (let i = 0; i < 3; i++) { k.blip(t + i * .42, 3900, v, { a: .012, d: .13, v: .34 }); k.blip(t + i * .42 + .18, 3200, v, { a: .012, d: .16, v: .34 }); }
    },
  },
  train: { // a sleeper carriage at night: rumble, rails, a warm hum
    bed(k) { const rum = k.gain(.9); k.noise('brown', k.filt('lowpass', 210, .6, rum)); k.swell(rum.gain, .9, .12, 6); const air = k.gain(.16); k.noise('pink', k.filt('bandpass', 700, .4, air)); k.swell(air.gain, .16, .05, 4, .2); const hum = k.gain(.020); [98, 147.2].forEach(f => { const o = k.c.createOscillator(); o.frequency.value = Math.round(f * k.L) / k.L; o.connect(hum); o.start(); }); },
    parts: 6, part(k) { const body = k.filt('lowpass', 900, .7), rail = k.filt('bandpass', 520, 1.0, body); body.connect(k.room(.7, .25, .22)); for (let t = 0; t < k.L - .1; t += 2.4) for (const [dt, v] of [[0, 1], [.21, .72], [1.0, .55], [1.2, .40]]) { const at = t + .1 + dt + k.rnd() * .012; k.puff(at, rail, { d: .06, v: 1.5 * v }); k.blip(at, 84, body, { a: .004, d: .13, v: .34 * v, slide: [[.1, 58]] }); } },
  },
  lofi: { // slow keys, soft drums and a little dust. 72 beats a minute, 32 bars in eight verses
    bed(k) { const dust = k.gain(.05); k.noise('pink', k.filt('bandpass', 1900, .3, dust)); const air = k.gain(.05); k.noise('brown', k.filt('lowpass', 400, .5, air)); },
    parts: 8, part(k, s) {
      const beat = 60 / 72, bar = beat * 4, hz = m => 440 * Math.pow(2, (m - 69) / 12), keys = k.filt('lowpass', 2500, .4, k.gain(1.25)), dry = k.gain(1), specks = k.filt('highpass', 1500, .5), bass = k.filt('lowpass', 420, .5), brush = k.filt('bandpass', 1500, .7, k.filt('lowpass', 3000, .5, dry)), hat = k.filt('highpass', 5600, .5, dry); keys.connect(k.room(2.6, .35, .40));
      const ep = (t, m, d, v) => { const f = hz(m), o = k.c.createOscillator(), mo = k.c.createOscillator(), mg = k.c.createGain(), g = k.c.createGain(); o.frequency.value = f; o.detune.value = k.rnd() * 7 - 3.5; mo.frequency.value = f * 2; mg.gain.setValueAtTime(f * .9 * v * 5, t); mg.gain.setTargetAtTime(f * .16, t, .4); mo.connect(mg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.setTargetAtTime(v * .45, t + .012, .5); g.gain.setTargetAtTime(0, t + d, .22); o.connect(g).connect(k.pan((m - 62) / 40, keys)); o.start(t); mo.start(t); o.stop(t + d + 1.1); mo.stop(t + d + 1.1); };
      const A = [[38, [53, 57, 60, 64]], [43, [53, 57, 59, 64]], [36, [52, 55, 59, 62]], [45, [52, 55, 60, 67]]], B = [[41, [52, 57, 60, 64]], [40, [50, 55, 59, 62]], [38, [53, 57, 60, 65]], [43, [53, 57, 60, 62]]], tune = [76, 74, 72, 69, 67, 64, 79], late = () => k.rnd() * .022;
      ('AABAABBA'[s] === 'A' ? A : B).forEach(([root, notes], i) => { const t = i * bar + .02;
        notes.forEach((m, j) => ep(t + j * .018 + late(), m, bar * .62, .050)); if (i % 2) notes.slice(1).forEach(m => ep(t + beat * 2.5 + late(), m, beat * .9, .030));
        k.blip(t, hz(root), bass, { a: .02, d: beat * 1.9, v: .13, type: 'triangle' }); k.blip(t + beat * 2.5, hz(root + (i % 2 ? 7 : 0)), bass, { a: .02, d: beat * 1.1, v: .10, type: 'triangle' });
        if (s % 4) for (let q = 0; q < 8; q++) if (k.rnd() < (s % 2 ? .30 : .17)) ep(t + q * beat / 2 + (q % 2 ? beat * .07 : 0) + late(), tune[k.rnd() * tune.length | 0], beat * (.6 + k.rnd()), .036);
        const soft = s ? 1 : .55; for (const [b, v] of [[0, 1], [2.58, .7]]) k.blip(t + b * beat, 105, dry, { a: .003, d: .15, v: .17 * v * soft, slide: [[.07, 50]] }); for (const b of [1, 3]) k.puff(t + b * beat + .008, brush, { d: .11, v: .13 * soft }); if (s) for (let q = 0; q < 8; q++) k.puff(t + q * beat / 2 + (q % 2 ? beat * .08 : 0), hat, { d: .028, v: q % 2 ? .016 : .028 });
      });
      for (let t = 0; t < k.L; t += .05 + k.rnd() * .5) k.puff(t, k.pan(k.rnd() * 1.4 - .7, specks), { a: .0005, d: .003, v: .05 * k.rnd() });
    },
  },
};

// Draw a loop. Every part rings on past its end, and the last one rings over the beginning, so there is no seam.
export async function draw(id) {
  const sc = SCENES[id], L = LEN[id], n = Math.round(L * R), chans = [new Float32Array(n), new Float32Array(n)], seed = 7 + id.length * 13;
  const jobs = [[0, L, k => sc.bed(k)], ...Array.from({ length: sc.parts }, (_, i) => [Math.round(i * n / sc.parts), L / sc.parts, k => sc.part(k, i)])];
  await Promise.all(jobs.map(async ([at, len, fill], j) => { const k = kit(len, seed + j * 101); fill(k); const b = await k.c.startRendering(); for (let c = 0; c < 2; c++) { const s = b.getChannelData(c), d = chans[c]; for (let i = 0; i < s.length; i++) d[(at + i) % n] += s[i]; } }));
  let e = 0, top = 0; for (const d of chans) for (let i = 0; i < n; i++) { e += d[i] * d[i]; } const g = LEVEL[id] / Math.sqrt(e / (n * 2) || 1); for (const d of chans) for (let i = 0; i < n; i++) { const x = d[i] * g; d[i] = Math.abs(x) > .5 ? Math.sign(x) * (.5 + .4 * Math.tanh((Math.abs(x) - .5) / .4)) : x; top = Math.max(top, Math.abs(d[i])); }
  return { chans, rate: R, sec: L, top };
}

export class Ambience {
  constructor() { this.loops = {}; this.want = 'quiet'; this.vol = .6; }
  wake() { this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { }); return this.ctx; } // call this from a click
  async play(id, vol = this.vol) {
    this.vol = vol; if (id === this.want && this.now) return this.volume(vol); this.want = id; this.#fade(); if (!SCENES[id]) return; const c = this.wake();
    const l = await (this.loops[id] ||= draw(id).then(({ chans, rate }) => { const b = c.createBuffer(2, chans[0].length, rate); chans.forEach((d, i) => b.copyToChannel(d, i)); return b; }).catch(e => { delete this.loops[id]; throw e; }));
    if (this.want !== id || this.now) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = l; s.loop = true; g.gain.value = 0; s.connect(g).connect(c.destination); s.start(); g.gain.setTargetAtTime(this.vol, c.currentTime, .8); this.now = { s, g };
  }
  volume(v) { this.vol = v; if (this.now) this.now.g.gain.setTargetAtTime(v, this.ctx.currentTime, .08); }
  #fade() { const n = this.now; this.now = null; if (!n) return; n.g.gain.cancelScheduledValues(this.ctx.currentTime); n.g.gain.setTargetAtTime(0, this.ctx.currentTime, .35); setTimeout(() => { try { n.s.stop(); } catch { } n.g.disconnect(); }, 2200); }
  stop() { this.want = 'quiet'; this.#fade(); }
  bell(vol = this.vol) { // three soft notes, so the end never startles you
    const c = this.wake(); [523.25, 659.25, 783.99].forEach((f, i) => [1, 2.76].forEach((r, j) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + .05 + i * .42; o.frequency.value = f * r; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((j ? .025 : .13) * Math.max(.35, vol), t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + (j ? 1.1 : 3)); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 3.1); }));
  }
}
