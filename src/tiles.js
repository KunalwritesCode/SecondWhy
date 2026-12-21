// Glass question tiles. Each one is cut into shards from the exact point where it is hit.
import * as THREE from 'three';
import { Delaunay } from '../vendor/libs.js';
import { COLORS } from './content.js';

export const TW = .70, TH = .47, TD = .034;
const R = .065, BEV = .0030;

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function outline() { // rounded rectangle, counter-clockwise
  const p = [], c = [[TW / 2 - R, TH / 2 - R, 0], [-TW / 2 + R, TH / 2 - R, 1], [-TW / 2 + R, -TH / 2 + R, 2], [TW / 2 - R, -TH / 2 + R, 3]];
  for (const [x, y, q] of c) for (let i = 0; i <= 6; i++) { const a = (q + i / 6) * Math.PI / 2; p.push([x + Math.cos(a) * R, y + Math.sin(a) * R]); }
  return p;
}
function clip(poly, by) { // both convex, `by` counter-clockwise
  let out = poly;
  for (let i = 0; i < by.length && out.length; i++) {
    const [ax, ay] = by[i], [bx, by2] = by[(i + 1) % by.length], side = p => (bx - ax) * (p[1] - ay) - (by2 - ay) * (p[0] - ax), inp = out; out = [];
    for (let k = 0; k < inp.length; k++) {
      const p = inp[k], q = inp[(k + 1) % inp.length], sp = side(p), sq = side(q);
      if (sp >= 0) out.push(p);
      if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
  }
  return out;
}
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

export function shatter(ix, iy, seed) {
  const r = rng(seed), pts = [[ix + .004, iy]], rings = [.045, .10, .18, .29, .44, .62];
  rings.forEach((d, k) => { const n = [6, 8, 9, 10, 11, 10][k], off = r() * 6.28; for (let i = 0; i < n; i++) { const a = off + (i + (r() - .5) * .55) / n * 6.283, q = d * (1 + (r() - .5) * .35); pts.push([ix + Math.cos(a) * q, iy + Math.sin(a) * q]); } });
  const v = Delaunay.from(pts).voronoi([-1.5, -1.5, 1.5, 1.5]), o = outline(), out = [];
  for (let i = 0; i < pts.length; i++) { let c = v.cellPolygon(i); if (!c) continue; c = c.slice(0, -1); if (area(c) < 0) c.reverse(); c = clip(c, o); if (c.length > 2 && area(c) > 2e-5) out.push(c); }
  return out;
}
export const whole = () => [outline()];

export function shardGeometry(polys, ix = 0, iy = 0, seed = 1) {
  const r = rng(seed + 9), P = [], N = [], C = [], VV = [], A = [], cap = { P: [], C: [], V: [], A: [] };
  for (const poly of polys) {
    const n = poly.length, cx = poly.reduce((s, p) => s + p[0], 0) / n, cy = poly.reduce((s, p) => s + p[1], 0) / n;
    let dx = cx - ix, dy = cy - iy; const d = Math.hypot(dx, dy) || .001; dx /= d; dy /= d;
    const speed = .55 + r() * .75 + .25 / (d + .25), vel = [dx * speed + (r() - .5) * .35, dy * speed * .82 + (r() - .5) * .35, (r() * r() * 1.5 + .12) * (r() < .28 ? -1 : 1)];
    const ax = [(r() - .5) * 7 - dy * 2.4, (r() - .5) * 7 + dx * 2.4, (r() - .5) * 5];
    const put = (list, nn) => { for (const p of list) { P.push(...p); N.push(...nn); C.push(cx, cy, 0); VV.push(...vel); A.push(...ax); } };
    // bevel: pull every corner toward the centre a little, so edges catch the light
    const rad = Math.max(...poly.map(p => Math.hypot(p[0] - cx, p[1] - cy))), k = Math.max(.55, 1 - BEV / Math.max(rad * .7, .004));
    const inn = poly.map(p => [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]), z = TD / 2, zb = z - BEV;
    for (let i = 1; i < n - 1; i++) {
      const f = [[...inn[0], z], [...inn[i], z], [...inn[i + 1], z]];
      put(f, [0, 0, 1]); put([[...inn[0], -z], [...inn[i + 1], -z], [...inn[i], -z]], [0, 0, -1]);
      for (const p of f) { cap.P.push(p[0], p[1], z + .0012); cap.C.push(cx, cy, 0); cap.V.push(...vel); cap.A.push(...ax); }
    }
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n], ai = inn[i], bi = inn[(i + 1) % n]; let ex = b[1] - a[1], ey = -(b[0] - a[0]); const l = Math.hypot(ex, ey) || 1; ex /= l; ey /= l; const h = .7071;
      const q = (p1, p2, p3, p4, nn) => { put([p1, p2, p3], nn); put([p1, p3, p4], nn); };
      q([...ai, z], [...a, zb], [...b, zb], [...bi, z], [ex * h, ey * h, h]);
      q([...a, zb], [...a, -zb], [...b, -zb], [...b, zb], [ex, ey, 0]);
      q([...a, -zb], [...ai, -z], [...bi, -z], [...b, -zb], [ex * h, ey * h, -h]);
    }
  }
  const mk = (p, c, v, a, nn) => { const g = new THREE.BufferGeometry(), f = (k, d) => g.setAttribute(k, new THREE.Float32BufferAttribute(d, 3)); f('position', p); f('aC', c); f('aV', v); f('aA', a); f('normal', nn || p.map((_, i) => i % 3 === 2 ? 1 : 0)); return g; };
  return { slab: mk(P, C, VV, A, N), face: mk(cap.P, cap.C, cap.V, cap.A) };
}

const flyPars = `
  attribute vec3 aC,aV,aA; uniform float uT;
  mat3 rotv(vec3 w){ float a=length(w); if(a<1e-4) return mat3(1.); vec3 u=w/a; float s=sin(a),c=cos(a),t=1.-c;
    return mat3(t*u.x*u.x+c,t*u.x*u.y+s*u.z,t*u.x*u.z-s*u.y, t*u.x*u.y-s*u.z,t*u.y*u.y+c,t*u.y*u.z+s*u.x, t*u.x*u.z+s*u.y,t*u.y*u.z-s*u.x,t*u.z*u.z+c); }
  vec3 fly(vec3 p){ return aC+rotv(aA*uT*.55)*(p-aC)+aV*uT; }`;

function wrap(ctx, text, maxW) { const out = []; let l = ''; for (const w of text.split(' ')) { const t = l ? l + ' ' + w : w; if (ctx.measureText(t).width > maxW && l) { out.push(l); l = w; } else l = t; } out.push(l); return out; }

export class Tile {
  constructor(data, i) {
    this.data = data; this.i = i; this.group = new THREE.Group(); this.done = false;
    this.u = { uT: { value: 0 }, uMap: { value: null }, uSeam: { value: null }, uHit: { value: new THREE.Vector2() }, uReach: { value: 0 }, uGold: { value: 0 }, uFade: { value: 1 }, uDone: { value: 0 },
      cGold: { value: new THREE.Color(COLORS.gold) }, cInk: { value: new THREE.Color(COLORS.pine) }, cPap: { value: new THREE.Color('#FFFFFF') }, cAi: { value: new THREE.Color(COLORS.pine) }, cMint: { value: new THREE.Color(COLORS.mint) }, cLine: { value: new THREE.Color('#8FB5A3') } };
    const glass = new THREE.MeshPhysicalMaterial({ color: '#fff', transmission: 1, roughness: .26, thickness: .14, ior: 1.32, envMapIntensity: .9, toneMapped: false, attenuationColor: new THREE.Color('#E4FBEF'), attenuationDistance: 2 });
    glass.onBeforeCompile = s => { s.uniforms.uT = this.u.uT;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + flyPars)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=rotv(aA*uT*.55)*normal;')
        .replace('#include <begin_vertex>', 'vec3 transformed=fly(position);'); };
    this.glass = glass;
    this.ink = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: flyPars + ` varying vec2 vU,vL; void main(){ vL=position.xy; vU=position.xy/vec2(${TW},${TH})+.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(fly(position),1.); }`,
      fragmentShader: `varying vec2 vU,vL; uniform sampler2D uMap,uSeam; uniform vec2 uHit; uniform float uReach,uGold,uFade,uDone; uniform vec3 cGold,cInk,cPap,cAi,cMint,cLine;
        void main(){ float t=texture2D(uMap,vU).r; float s=texture2D(uSeam,vU).r;
          float hit=s*smoothstep(uReach,uReach-.05,length(vL-uHit));
          float sheen=smoothstep(.0,.5,vU.x*.5+vU.y*.7);
          vec3 base=mix(cPap,cAi,uDone); float ba=mix(.52+.22*sheen,.97,uDone); vec2 e=abs(vU-.5)*2.; float rim=smoothstep(.93,1.,max(e.x,e.y)); base=mix(base,mix(cPap,cGold,uDone*uGold),rim*.8); ba=mix(ba,.95,rim*.8);
          vec3 c=mix(base,mix(cInk,cMint,uDone),t); float a=mix(ba,1.,t);
          c=mix(c,mix(cLine,cGold,uGold),hit); a=mix(a,1.,hit);
          gl_FragColor=vec4(c,a*uFade);
          #include <colorspace_fragment>
        }`,
    });
    this.canvas = document.createElement('canvas'); this.seam = document.createElement('canvas'); this.seam.width = 1024; this.seam.height = Math.round(1024 * TH / TW);
    this.setGeometry(whole(), 0, 0, i + 1);
    this.slab = new THREE.Mesh(this.geo.slab, glass); this.face = new THREE.Mesh(this.geo.face, this.ink); this.face.renderOrder = 5;
    // gold that shows through the joins once a tile is mended
    const og = new THREE.ShapeGeometry(new THREE.Shape(outline().map(p => new THREE.Vector2(p[0] * .993, p[1] * .99))));
    this.gold = new THREE.Mesh(og, new THREE.MeshBasicMaterial({ color: COLORS.gold, transparent: true, opacity: 0, depthWrite: false })); this.gold.position.z = TD / 2 + .0005; this.gold.renderOrder = 4; this.gold.visible = false; this.group.add(this.gold);
    // soft shadow, so white glass still stands out from white mist
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(TW * 1.7, TH * 1.9), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 1 }, c: { value: new THREE.Color(COLORS.pine) } },
      vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float a; uniform vec3 c; void main(){ vec2 q=abs(v)-vec2(${(TW / 2 - .06).toFixed(3)},${(TH / 2 - .06).toFixed(3)}); float d=length(max(q,0.))+min(max(q.x,q.y),0.); gl_FragColor=vec4(c,smoothstep(.20,-.05,d)*.30*a);
        #include <colorspace_fragment>
      }` })); this.shadow.position.set(.0, -.05, -.06); this.shadow.renderOrder = 2; this.group.add(this.shadow);
    this.slab.frustumCulled = this.face.frustumCulled = false; this.group.add(this.slab, this.face);
  }
  setGeometry(polys, ix, iy, seed) {
    this.geo?.slab.dispose(); this.geo?.face.dispose(); this.geo = shardGeometry(polys, ix, iy, seed);
    if (this.slab) { this.slab.geometry = this.geo.slab; this.face.geometry = this.geo.face; }
    const c = this.seam, x = c.getContext('2d'), S = 1024 / TW; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    if (polys.length > 1) { x.strokeStyle = '#fff'; x.lineWidth = 7; x.lineJoin = 'round'; for (const p of polys) { x.beginPath(); p.forEach(([a, b], k) => x[k ? 'lineTo' : 'moveTo']((a + TW / 2) * S, (TH / 2 - b) * S)); x.closePath(); x.stroke(); } }
    this.#tex('uSeam', c);
  }
  #tex(k, c) { this.u[k].value?.dispose(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; this.u[k].value = t; }
  draw(mode) { // 'full' label and question, 'label' for small screens, 'question' when it fills a phone
    const c = this.canvas, W = 1024, H = Math.round(W * TH / TW), x = c.getContext('2d'), P = 72; c.width = W; c.height = H;
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    if (mode === 'label') {
      const words = this.data.label.split(' '); let s = 250; const f = () => x.font = `${s}px "Instrument Serif"`;
      f(); while (Math.max(...words.map(w => x.measureText(w).width)) > W - P * 2 || s * .88 * words.length > H - P * 1.6) { s -= 6; f(); }
      const lh = s * .88, y0 = (H - lh * words.length) / 2 + s * .72; words.forEach((w, i) => x.fillText(w, P, y0 + i * lh));
    } else {
      const k = mode === 'question' ? 42 : 52; x.font = `600 ${k}px "Instrument Sans"`; x.fillStyle = '#d6d6d6'; x.fillText(this.data.label, P, P + k * .74); x.fillStyle = '#fff';
      let s = mode === 'question' ? 118 : 104, L; const room = H - P * 2 - k - 26; do { x.font = `${s}px "Instrument Serif"`; L = wrap(x, this.data.q, W - P * 1.7); s -= 2; } while (L.length * s * 1.0 > room);
      const lh = s + 2; L.forEach((l, i) => x.fillText(l, P, H - P - (L.length - 1 - i) * lh));
    }
    this.#tex('uMap', c);
  }
  crack(ix, iy) { this.u.uHit.value.set(ix, iy); this.setGeometry(shatter(ix, iy, this.i * 77 + 5), ix, iy, this.i * 13 + 3); }
  setData(data) { this.reset(); this.data = data; }
  mended() { // already answered on an earlier visit
    this.crack((this.i % 3 - 1) * .14, (this.i % 2 - .5) * .12); this.u.uReach.value = 2; this.u.uDone.value = this.u.uGold.value = 1; this.done = true;
  }
  reset() { this.done = this.big = false; this.u.uDone.value = this.u.uGold.value = this.u.uReach.value = this.u.uT.value = 0; this.setGeometry(whole(), 0, 0, 1); }
}
