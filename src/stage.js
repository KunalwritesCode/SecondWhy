// The 3D stage. main.js animates the numbers in `P`; this file turns them into a picture.
import * as THREE from 'three';
import { loadHands, POSES, SIZE } from './hands.js';
import { Backdrop } from './backdrop.js';
import { petals, fireflies, glow } from './air.js';
import { Tile, TW, TH } from './tiles.js';
import { TopicMap } from './map.js';
import { ROLES } from './content.js';

const FOV = 26, V3 = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;

function studio(r) { // the soft light that skin, green gloss and glass reflect
  const s = new THREE.Scene(), box = (c, i, p, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color('#a9c9b9'); box('#ffffff', 7, [2, 6, 3], 6, 2.4); box('#fff3dc', 4, [6, 3, 1], 2.2, 5); box('#e4fbef', 2.4, [-6, 1, 2], 2, 6); box('#4d8a6c', 1, [0, -6, 0], 12, 12); box('#ffffff', 3, [-1.5, 2.5, 7], 1.2, 3);
  const g = new THREE.PMREMGenerator(r), t = g.fromScene(s, .025).texture; g.dispose(); return t;
}

export class Stage {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 1.0; this.r.transmissionResolutionScale = .7;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(FOV, 1, .1, 60); this.scene.environment = studio(this.r);
    this.root = new THREE.Group(); this.scene.add(this.root); this.bg = new Backdrop(this.r); this.scene.add(this.bg.mesh);
    this.P = { hold: 0, shut: 0, touch: 0, shake: 0, pump: 0, intro: 0, back: 0, shiver: 0, jolt: 0, spin: 0, ring: 1, mist: 1, fly: 0, dark: 0, white: 0, flare: 0, burst: 0, petals: 0, dawn: 0, sun: .6, dusk: 0, disc: 0 };
    this.shared = { uWorld: { value: this.bg.rt.texture }, uTime: { value: 0 }, uPower: { value: 0 }, uDark: { value: 0 }, uFade: { value: .70 } };
    this.sun = new THREE.DirectionalLight('#FFF4E0', 2.3); this.sun.position.set(2.2, 3.4, 2.6); this.rim = new THREE.DirectionalLight('#BFF5D2', .9); this.rim.position.set(-2, 1.4, -2.5);
    this.sky = new THREE.HemisphereLight('#F1FFF7', '#7FA58F', .9); this.spark = new THREE.PointLight('#EFFFE6', 0, 4, 1.6); this.spark.position.set(0, .02, .32); this.scene.add(this.sun, this.rim, this.sky, this.spark);
    this.petals = petals(this.shared); this.flies = fireflies(this.shared); this.glow = glow(); this.scene.add(this.petals, this.flies, this.glow);
    this.map = new TopicMap(this.scene); this.mode = 'hands';
    this.mouse = V3(0, 0, 0); this.look = V3(0, 0, 0); this.t = 0; this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.tiles = ROLES[0].tiles.map((d, i) => { const t = new Tile(d, i); t.pop = 0; t.hover = 0; t.dim = 0; t.focus = 0; t.group.visible = false; this.scene.add(t.group); return t; });
  }
  async load(url, onProgress) { const h = await loadHands(url, this.shared, onProgress); Object.assign(this, h); this.root.add(h.human.group, h.ai.group); this.resize(); }
  resize() {
    const w = innerWidth, h = innerHeight, a = w / h; this.w = w; this.h = h; this.asp = a; this.port = a < .85;
    this.halfH = this.port ? Math.max(1.95, .95 / a) : Math.max(1.2, 1.72 / a); this.size = this.port ? 1.02 : SIZE; this.dist = this.halfH / Math.tan(FOV / 2 * Math.PI / 180);
    this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = a; this.cam.updateProjectionMatrix(); this.bg.resize(w, h, this.dpr);
    const box = [this.halfH * a, this.halfH]; this.petals.userData.u.uBox.value.set(...box); this.flies.userData.u.uBox.value.set(...box); this.flies.userData.u.uPx.value = h * this.dpr / 900;
    this.map.layout(this.port, a); this.shared.uFade.value = this.port ? .90 : .76; this.tiles.forEach(t => t.draw(this.face(t)));
  }
  face(t) { return t.big ? 'question' : this.port ? 'label' : 'full'; }
  setQuality(d) { this.dpr = d; this.r.setPixelRatio(d); this.r.setSize(this.w, this.h, false); this.bg.resize(this.w, this.h, d); this.r.transmissionResolutionScale = d < 1.2 ? .5 : .7; }
  ringSpot(i) { // where tile i sits around the hands
    const a = i / 6 * Math.PI * 2 + this.P.spin + Math.PI / 6, k = this.P.ring, H = this.halfH, W = H * this.asp;
    const rx = (this.port ? (W * (1 - .7 / this.dist) - TW * .47 - .03) / .87 : Math.min(W * (1 - .7 / this.dist) - TW * .56, 1.62)) * k, ry = (this.port ? H * .66 : H - TH * .5 - .30) * k;
    return V3(Math.cos(a) * rx, Math.sin(a) * ry + (this.port ? .035 : .06), .62 + .16 * Math.sin(a * 2 + 1) + Math.sin(this.t * .7 + i * 1.7) * .025);
  }
  focusSpot() { const s = this.port ? 1.75 : 1.4; return { p: V3(0, this.port ? .22 : .10, 1.15), s: Math.min(s, this.halfH * this.asp * (1 - 1.15 / this.dist) * 2 * .92 / TW) }; }
  update(dt) {
    this.t += dt; const P = this.P, t = this.t, H = this.halfH, u = this.bg.u, sh = this.shared, D = P.dark;
    this.look.lerp(this.mouse, 1 - Math.exp(-dt * 2.6));
    const zoom = 1 - .08 * P.hold * (1 - P.touch) + .05 * (1 - P.intro), dist = this.dist = H / Math.tan(FOV / 2 * Math.PI / 180), q = P.shiver * .004 + P.jolt * .014;
    if (this.mode === 'map') { // straight-on camera that pans and zooms over the map
      const v = this.map.view, z = v.h / Math.tan(FOV / 2 * Math.PI / 180), px = this.look.x * v.h * .035, py = this.look.y * v.h * .03; this.map.update(dt, t, this);
      this.cam.position.set(v.x + px, v.y + py, z); this.cam.lookAt(v.x + px * .4, v.y + py * .4, 0);
    } else { // flying: rise a little over the fingertips and pass between the hands
      const fz = dist * zoom * (1 - P.fly) + .1 * P.fly, up = Math.sin(P.fly * Math.PI * .5) * .05;
      this.cam.position.set((this.look.x * .16 + Math.sin(t * 41) * q) * (1 - P.fly), (this.look.y * .09 + Math.sin(t * 37 + 2) * q) * (1 - P.fly) + up, fz); this.cam.lookAt(this.look.x * .03 * (1 - P.fly), this.look.y * .02 * (1 - P.fly) + up * .8, lerp(0, fz - 1, P.fly));
    }
    u.uTime.value = t; u.uDark.value = D; u.uGlow.value = P.hold; u.uMist.value = P.mist; u.uDawn.value = P.dawn; u.uSun.value = P.sun; u.uDusk.value = P.dusk; u.uDisc.value = P.disc; if (this.mode === 'map') u.uLook.value.set(this.look.x + this.map.view.x * .8, this.look.y); else u.uLook.value.set(this.look.x, this.look.y); this.bg.f.uWhite.value = P.white;
    this.bg.f.sA.value.z = this.bg.f.sB.value.z = D; sh.uTime.value = t; sh.uDark.value = D; sh.uPower.value = P.hold;
    const day = 1 - D; this.sun.intensity = 2.7 * day + .06; this.rim.intensity = lerp(.9, 1.5, D); this.rim.color.set('#CFF7DD').lerp(new THREE.Color('#5FD48A'), D); this.sky.intensity = .45 * day + .05; this.scene.environmentIntensity = lerp(.68, .10, D);
    this.spark.intensity = D * (.08 + 1.5 * P.hold * P.hold) + P.flare * .8;
    this.map.group.visible = this.mode === 'map'; this.root.visible = this.mode === 'hands'; this.petals.position.set(0, 0, 0);
    if (this.mode === 'map') { this.glow.visible = this.flies.visible = false; this.petals.visible = P.petals > .005; this.petals.userData.u.uShow.value = P.petals * .8; const v = this.map.view; this.petals.userData.u.uBox.value.set(v.h * this.asp, v.h); this.petals.scale.setScalar(1); this.petals.userData.u.uCam.value.set(v.x, v.y, v.h / this.halfH); for (const x of this.tiles) x.group.visible = false; return; }
    this.petals.userData.u.uBox.value.set(H * this.asp, H); this.petals.userData.u.uCam.value.set(0, 0, 1);
    if (this.mode === 'valley') { this.glow.visible = false; this.petals.userData.u.uShow.value = P.petals; this.petals.userData.u.uBurst.value = 0; this.petals.visible = P.petals > .005; this.flies.visible = D > .01; for (const x of this.tiles) x.group.visible = false; return; }
    // --- hands
    const hold = P.hold, reach = lerp(this.port ? .235 : .32, .085, Math.pow(hold, .9)) * H * (1 - P.shut), away = Math.pow(1 - P.intro, 1.4) * 1.5, br = (1 - P.touch), sv = P.shiver * .004;
    const rest = clamp(1 - hold, 0, 1) * (1 - P.touch) * (1 - P.shake), rc = clamp(hold + P.touch, 0, 1) * (1 - P.shake);
    this.human.pose([[POSES.humanRest, rest], [POSES.humanReach, rc], [POSES.shakeA, P.shake]]); this.ai.pose([[POSES.aiRest, rest], [POSES.aiReach, rc], [POSES.shakeB, P.shake]]);
    this.root.rotation.z = this.port ? .60 * (1 - P.shake) : 0; this.root.updateMatrixWorld(true);
    const z = this.size; this.human.arm.scale.setScalar(z); this.ai.arm.scale.setScalar(z);
    const pump = Math.sin(P.pump * Math.PI * 4) * .07 * (1 - P.pump), a = V3(-.015 * z, pump, .086 * z), b = V3(.015 * z, pump, -.086 * z);
    this.human.place(V3(-reach - away + Math.sin(t * .9) * .010 * br + Math.sin(t * 31) * sv, -.012 + Math.sin(t * 1.1) * .012 * br, 0), a, P.shake);
    this.ai.place(V3(reach + away - Math.sin(t * .8 + .4) * .010 * br + Math.sin(t * 29 + 1) * sv, .012 + Math.sin(t * .95 + 2) * .014 * br, 0), b, P.shake);
    const back = V3(0, 0, -.55 * P.back); this.human.group.position.copy(back); this.ai.group.position.copy(back);
    this.glow.userData.u.uI.value = D * hold * hold * .75 + P.flare; this.glow.userData.u.uTime.value = t; this.glow.visible = this.glow.userData.u.uI.value > .003; this.glow.scale.setScalar(.7 + hold * .3 + P.flare * .5);
    this.petals.userData.u.uShow.value = P.petals; this.petals.userData.u.uBurst.value = P.burst; this.petals.visible = P.petals > .005; this.flies.visible = D > .01;
    // --- tiles
    const f = this.focusSpot();
    for (const tile of this.tiles) {
      const g = tile.group, k = tile.pop; g.visible = k > .002; if (!g.visible) continue;
      const s = this.ringSpot(tile.i), hv = tile.hover * (1 - tile.focus), p = V3(0, 0, .15).lerp(s, k); p.z += hv * .14; p.multiplyScalar(1 + tile.dim * .10);
      const sw = (1 - k) * (tile.i % 2 ? 1.1 : -1.1), fo = tile.focus; p.lerp(f.p, fo); g.position.copy(p);
      g.rotation.set(-p.y * .14 * (1 - fo) + this.look.y * -.08 * fo + sw * .4 + Math.sin(t * .6 + tile.i) * .03 * (1 - fo), p.x * .14 * (1 - fo) + this.look.x * .12 * fo + sw, (Math.sin(tile.i * 2.3) * .035 + Math.sin(t * .5 + tile.i * 2) * .012) * (1 - fo) + sw * .3);
      const base = (this.port ? .94 : 1.04) * lerp(1, .9, tile.dim); g.scale.setScalar(Math.max(.001, lerp(base * (1 + hv * .08), f.s, fo) * Math.min(1, k * 1.1)));
      const fade = 1 - tile.dim * .5, whole = tile.u.uT.value < .004 ? 1 : 0; tile.u.uFade.value = fade; tile.gold.material.opacity = tile.u.uGold.value * whole * fade; tile.gold.visible = tile.gold.material.opacity > .01;
      tile.shadow.material.uniforms.a.value = clamp(1 - tile.u.uT.value * 9, 0, 1) * fade * Math.min(1, k);
    }
  }
  render() { this.bg.render(); this.r.render(this.scene, this.cam); }
  project(p) { const v = V3().copy(p).project(this.cam); return [(v.x * .5 + .5) * this.w, (.5 - v.y * .5) * this.h]; }
  rect(tile) { // screen rectangle of a tile, so a real HTML button can sit on top of it
    const g = tile.group; g.updateMatrixWorld(); const v = V3(), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { v.set(x * TW / 2, y * TH / 2, 0).applyMatrix4(g.matrixWorld).project(this.cam); return [(v.x * .5 + .5) * this.w, (.5 - v.y * .5) * this.h]; });
    const xs = c.map(p => p[0]), ys = c.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, z: g.position.z };
  }
  hitPoint(tile, cx, cy) {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(cx / this.w * 2 - 1, 1 - cy / this.h * 2), this.cam);
    const inv = tile.group.matrixWorld.clone().invert(), o = ray.ray.origin.clone().applyMatrix4(inv), d = ray.ray.direction.clone().transformDirection(inv), k = -o.z / d.z;
    return [clamp(o.x + d.x * k, -TW * .45, TW * .45), clamp(o.y + d.y * k, -TH * .45, TH * .45)];
  }
}
