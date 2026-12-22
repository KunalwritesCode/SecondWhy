// The topic map in 3D: pearls for topics, threads for the links between them.
// Threads bend in the shader, so groups can open up without rebuilding anything.
import * as THREE from 'three';
import { GROUPS, TOPICS, LINKS } from './map-data.js';
import { COLORS } from './content.js';
import * as store from './store.js';

const N = TOPICS.length, E = LINKS.length, SEG = 26, idx = Object.fromEntries(TOPICS.map((t, i) => [t.id, i])), C = k => ({ value: new THREE.Color(COLORS[k] || k) });
const parents = TOPICS.map((_, i) => LINKS.filter(l => idx[l[1]] === i).map(l => idx[l[0]])), damp = (a, b, k) => a + (b - a) * k;

export function pathTo(id, depth = 9) { // everything a topic rests on
  const seen = new Set([idx[id]]); let edge = [idx[id]];
  while (edge.length && depth-- > 0) { edge = edge.flatMap(i => parents[i]).filter(i => !seen.has(i) && seen.add(i)); }
  return new Set([...seen].map(i => TOPICS[i].id));
}

export class TopicMap {
  constructor(scene) {
    this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
    this.pos = TOPICS.map(() => new THREE.Vector3()); this.open = GROUPS.map(() => 0); this.focus = null; this.lit = new Map(); this.litNodes = null; this.hot = TOPICS.map(() => 0); this.big = TOPICS.map(() => 1);
    this.view = { x: 0, y: 0, h: 3 }; this.goal = { x: 0, y: 0, h: 3 };
    // threads
    const p = [], a = [], t = [], ix = [];
    LINKS.forEach((l, e) => { const b = p.length / 3; for (let i = 0; i <= SEG; i++) for (const s of [-1, 1]) { p.push(i / SEG, s, 0); a.push(idx[l[0]], idx[l[1]], e); t.push(((e * 37) % 11 / 11 - .5) * 2); if (i < SEG && s < 0) { const k = b + i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(t, 1)); g.setIndex(ix);
    this.lu = { uPos: { value: this.pos }, uE: { value: new Float32Array(E) }, uTime: { value: 0 }, uDim: { value: 0 }, uDraw: { value: 0 }, uPx: { value: .004 }, uPort: { value: 0 }, sage: C('#4F9A7A'), leaf: C('leaf'), living: C('living'), gold: C('gold') };
    this.lines = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.lu, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 aE; attribute float aB; uniform vec3 uPos[${N}]; uniform float uE[${E}],uPx,uPort; varying float vT,vS,vH,vO;
        vec3 at(vec3 a,vec3 c,vec3 b,float t){ return mix(mix(a,c,t),mix(c,b,t),t); }
        void main(){ vec3 A=uPos[int(aE.x+.5)], B=uPos[int(aE.y+.5)]; vec3 d=B-A; vec3 M=(A+B)*.5+vec3(-d.y,d.x,0.)*.16*aB; M+=uPort>.5?vec3(0.,0.,0.):vec3(0.,.10*aB,0.); float t=position.x;
          vec3 q=at(A,M,B,t), r=at(A,M,B,t+.02)-at(A,M,B,t-.02); vec2 n=normalize(vec2(-r.y,r.x)+1e-5); vH=uE[int(aE.z+.5)]; q.xy+=n*position.y*uPx*(1.9+vH*2.4); q.z-=.02; vT=t; vS=position.y; vO=A.x*(1.-uPort)-A.y*uPort;
          gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
      fragmentShader: `varying float vT,vS,vH,vO; uniform float uTime,uDim,uDraw; uniform vec3 sage,leaf,living,gold;
        void main(){ float on=smoothstep(0.,.10,uDraw*1.5-((vO+4.)/8.+vT*.16)*1.15); float edge=smoothstep(1.,.35,abs(vS));
          float p=fract(vT*1.0-uTime*.28); float flow=smoothstep(.80,.97,p)*smoothstep(1.,.985,p);
          vec3 c=mix(sage,leaf,clamp(vH*1.2,0.,1.)); c=mix(c,gold,flow*step(.2,vH)); float al=mix(.58-.44*uDim,1.,clamp(vH,0.,1.)); gl_FragColor=vec4(c,al*edge*on);
          #include <colorspace_fragment>
        }` })); this.lines.frustumCulled = false; this.lines.renderOrder = 1; this.group.add(this.lines);
    // pearls, each with a soft white halo that lifts it off the threads
    const quad = (order, frag, r) => { const q = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2); q.index = b.index; q.setAttribute('position', b.attributes.position); q.instanceCount = N; q.setAttribute('aP', this.aP); q.setAttribute('aS', this.aS);
      const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: this.nu, transparent: true, depthWrite: false, depthTest: false, vertexShader: `attribute vec4 aP,aS; varying vec2 v; varying vec4 vS; void main(){ v=position.xy; vS=aS; gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+vec3(position.xy*aP.w*${r},0.),1.); }`, fragmentShader: frag })); m.frustumCulled = false; m.renderOrder = order; this.group.add(m); return m; };
    this.aP = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.aS = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    this.nu = { white: C('white'), mint: C('mint'), sage: C('sage'), living: C('living'), leaf: C('leaf'), pine: C('pine'), gold: C('gold'), amber: C('#C8932B'), uTime: this.lu.uTime };
    quad(2, `varying vec2 v; varying vec4 vS; uniform vec3 white; void main(){ float r=length(v); gl_FragColor=vec4(white,smoothstep(1.,.25,r)*.85*vS.w);
      #include <colorspace_fragment>
    }`, '2.6');
    quad(3, `varying vec2 v; varying vec4 vS; uniform vec3 white,mint,sage,living,leaf,pine,gold,amber; uniform float uTime;
      void main(){ float r=length(v); if(r>1.) discard; vec2 p=v/.80; float q=length(p), aa=fwidth(q)*1.2; float z=sqrt(max(0.,1.-min(q*q,1.))); vec3 n=vec3(p,z);
        float shaky=1.-abs(clamp(vS.x,0.,2.)-1.), done=clamp(vS.x-1.,0.,1.); float l=dot(n,normalize(vec3(-.4,.7,.6)))*.5+.5;
        vec3 body=mix(mix(mix(leaf,sage,.62),white,smoothstep(.05,.8,l)),mix(leaf*.8,living*1.05,l),shaky); body=mix(body,mix(pine*.75,leaf,l*.8),done);
        float f=pow(1.-z,2.2); body=mix(body,mix(mix(leaf,living,.35),mint,max(shaky,done)),f*.85); body+=smoothstep(.93,1.,dot(n,normalize(vec3(-.38,.58,.72))))*.85;
        float now=step(1.5,vS.y), rw=max(mix(.055,.075,now),fwidth(r)*1.1), ring=smoothstep(rw,rw*.36,abs(r-.92))*min(vS.y,1.); vec3 rc=mix(mix(leaf,gold,done),amber,now); float a=max(smoothstep(1.+aa,1.-aa,q),ring); gl_FragColor=vec4(mix(rc,body,smoothstep(1.+aa,1.-aa,q)),a*vS.z);
        #include <colorspace_fragment>
      }`, '1.25');
  }
  layout(port, asp) {
    this.port = port; this.lu.uPort.value = port ? 1 : 0;
    this.home = GROUPS.map(g => port ? new THREE.Vector3(g.at[1] * 1.28, -g.at[0] * 1.08, 0) : new THREE.Vector3(g.at[0], g.at[1], 0));
    this.spot = TOPICS.map((t, i) => { // topics sit in an oval round their group's name
      const mates = TOPICS.filter(o => o.g === t.g), k = mates.indexOf(t), n = mates.length, a = (n === 3 ? -.5 : n === 4 ? -.75 : -.5) * Math.PI + (n - 1 - k) / n * Math.PI * 2 + (n === 3 ? Math.PI : 0), wob = 1 + ((i * 53) % 7 / 7 - .5) * .16;
      return { g: GROUPS.findIndex(g => g.id === t.g), x: Math.cos(a) * wob, y: Math.sin(a) * wob, z: ((i * 29) % 9 / 9 - .5) * .22, s: i * 1.7 }; });
  }
  // How far topics sit from the group name, closed and open.
  radii(k) { const o = this.open[k]; return this.port ? [damp(.66, .56, o), damp(.30, .92, o)] : [damp(.62, .96, o), damp(.40, .60, o)]; }
  update(dt, t, stage) {
    const L = this.lu, rate = 1 - Math.exp(-dt * 5), f = this.focus; L.uTime.value = t;
    GROUPS.forEach((g, k) => { this.open[k] = damp(this.open[k], f === g.id ? 1 : 0, rate * .8); });
    TOPICS.forEach((n, i) => { const s = this.spot[i], h = this.home[s.g], [rx, ry] = this.radii(s.g); this.pos[i].set(h.x + s.x * rx + Math.sin(t * .5 + s.s) * .012, h.y + s.y * ry + Math.cos(t * .43 + s.s) * .012, s.z);
      const inF = f && n.g === f, lit = this.litNodes?.has(n.id), quiet = this.litNodes ? !lit : f ? !inF : false;
      this.hot[i] = damp(this.hot[i], this.sel === n.id || this.over === n.id ? 1 : 0, rate * 1.6); this.big[i] = damp(this.big[i], quiet ? .32 : 1, rate);
      const r = (n.g === 'roles' ? .098 : .068) * (this.port ? 1.05 : 1) * (1 + this.hot[i] * .28) * damp(1, .92, this.open[s.g]) * (this.now === n.id ? 1.34 + (stage.calm ? 0 : Math.sin(t * 2.1) * .07) : 1), show = THREE.MathUtils.smoothstep(L.uDraw.value * 1.5 - ((this.port ? -h.y : h.x) + 4) / 8 * 1.15, 0, .18);
      this.aP.setXYZW(i, this.pos[i].x, this.pos[i].y, this.pos[i].z, r * Math.max(.001, show)); this.aS.setXYZW(i, store.recall(n.id), this.now === n.id ? 2 : Math.max(this.hot[i], lit ? .8 : 0), this.big[i], this.big[i]); }); // 2 marks today's topic
    this.aP.needsUpdate = this.aS.needsUpdate = true;
    const any = this.lit.size > 0; L.uDim.value = damp(L.uDim.value, any ? 1 : 0, rate); for (let e = 0; e < E; e++) L.uE.value[e] = damp(L.uE.value[e], this.lit.get(e) || 0, rate * 1.3);
    const v = this.view, q = this.goal, z = 1 - Math.exp(-dt * 3.4); if (stage.calm) Object.assign(v, q); else { v.x = damp(v.x, q.x, z); v.y = damp(v.y, q.y, z); v.h *= Math.pow(q.h / v.h, z); }
    L.uPx.value = v.h * 2 / stage.h * .55 * Math.max(1, stage.h / 900);
  }
  // Light the threads around one topic, or along the whole path that leads to it.
  light(id, set) {
    this.lit.clear(); this.litNodes = set || null;
    LINKS.forEach((l, e) => { if (set) { if (set.has(l[0]) && set.has(l[1])) this.lit.set(e, l[1] === id ? 1 : .62); } else if (id && (l[0] === id || l[1] === id)) this.lit.set(e, 1); });
  }
  lightGroup(g) { this.lit.clear(); this.litNodes = null; if (g) LINKS.forEach((l, e) => { if (TOPICS[idx[l[0]]].g === g || TOPICS[idx[l[1]]].g === g) this.lit.set(e, .55); }); }
  // Aim the camera so a box of the map fits a rectangle of the screen (in pixels).
  frame(box, rect, w, h, now) { const s = Math.min((rect.r - rect.l) / box.w, (rect.b - rect.t) / box.h); Object.assign(this.goal, { h: h / 2 / s, x: box.x - ((rect.l + rect.r) / 2 - w / 2) / s, y: box.y + ((rect.t + rect.b) / 2 - h / 2) / s }); if (now) Object.assign(this.view, this.goal); }
  boxAll() { return this.port ? { x: 0, y: -.08, w: 4.5, h: 8.7 } : { x: .08, y: 0, w: 8.75, h: 3.5 }; }
  boxGroup(id) { const h = this.home[GROUPS.findIndex(g => g.id === id)]; return this.port ? { x: h.x, y: h.y - .06, w: 1.75, h: 2.35 } : { x: h.x, y: h.y - .04, w: 2.6, h: 1.55 }; }
  boxOf(ids) { let a = 9, b = -9, c = 9, d = -9; TOPICS.forEach((t, i) => { if (!ids.has(t.id)) return; const q = this.spot[i], o = this.home[q.g], [rx, ry] = this.port ? [.66, .30] : [.62, .40], p = { x: o.x + q.x * rx, y: o.y + q.y * ry }; a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.y); d = Math.max(d, p.y); }); return { x: (a + b) / 2, y: (c + d) / 2 - .05, w: Math.max(1.8, b - a + (this.port ? 1.75 : 1.1)), h: Math.max(1.4, d - c + .55) }; }
}
export const indexOf = id => idx[id];
