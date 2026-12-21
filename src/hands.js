// Two copies of one rigged hand: natural skin, and glossy living green.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const D = Math.PI / 180;
export const SIZE = 1.34;
// Per finger: [knuckle curl, middle curl, tip curl, spread] in degrees. thumb, index, middle, ring, little.
// arm: [roll around the arm, tilt up, turn toward camera]; wrist: [bend, sideways]
export const POSES = {
  humanRest:  { f: [[6, 8, 10, 0], [2, 20, 12, 4], [26, 34, 20, 1], [36, 42, 24, -2], [40, 44, 24, -6]], wrist: [14, -6], arm: [-38, 7, 6] },
  humanReach: { f: [[2, 6, 6, 0], [-6, 5, 3, 3], [22, 36, 22, 0], [38, 48, 28, -2], [46, 50, 28, -6]], wrist: [-2, -2], arm: [-34, 3, 4] },
  aiRest:     { f: [[4, 10, 12, 0], [0, 14, 10, 2], [16, 26, 16, 0], [26, 34, 20, -2], [30, 38, 22, -5]], wrist: [8, -4], arm: [128, 9, 6] },
  aiReach:    { f: [[0, 6, 8, 0], [-8, 4, 2, 2], [18, 34, 20, 0], [34, 46, 26, -2], [42, 48, 26, -5]], wrist: [-4, 0], arm: [140, 4, 4] },
  shakeA:     { f: [[10, 14, 20, 0], [20, 22, 14, 2], [24, 26, 16, 0], [28, 28, 18, -1], [32, 30, 18, -3]], wrist: [0, 0], arm: [8, -6, 6] },
  shakeB:     { f: [[10, 14, 20, 0], [20, 22, 14, 2], [24, 26, 16, 0], [28, 28, 18, -1], [32, 30, 18, -3]], wrist: [0, 0], arm: [-8, -6, -6] },
};

const noise = `
  float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  vec3 bump(vec3 N,vec3 P,float hh){ vec3 sx=dFdx(P),sy=dFdy(P),r1=cross(sy,N),r2=cross(N,sx); float det=dot(sx,r1); vec3 g=sign(det)*(dFdx(hh)*r1+dFdy(hh)*r2); return normalize(abs(det)*N-g); }`;

// Shared by both hands: rest position, detail masks, and arms that melt into the mist at the screen edge.
function detail(mat, shared, { color, rough, normal, light, pars = '' }) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; varying vec3 vR,vM; varying vec4 vC;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvR=position; vM=color.rgb; vC=gl_Position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vR,vM; varying vec4 vC; uniform sampler2D uWorld; uniform float uTime,uPower,uDark,uFade; ${noise} ${pars}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat cur=vM.r*2.-1., wr=vM.g, nail=vM.b;\n' + color)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal)
      .replace('#include <opaque_fragment>', `float ndv=saturate(dot(normal,normalize(vViewPosition)));\n${light}\n#include <opaque_fragment>`)
      .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
        vec2 scr=vC.xy/vC.w; gl_FragColor.rgb=mix(gl_FragColor.rgb,texture2D(uWorld,scr*.5+.5).rgb,1.-pow(1.-smoothstep(uFade-.06,1.02,abs(scr.x)),1.7));`);
  };
  return mat;
}

function skin(shared) {
  return detail(new THREE.MeshPhysicalMaterial({ color: '#B08873', roughness: .46, sheen: .25, sheenRoughness: .45, sheenColor: new THREE.Color('#FFC2A0'), specularIntensity: .55, envMapIntensity: .7 }), shared, {
    color: `float mo=n3(vR*20.)*.55+n3(vR*58.)*.45;
      diffuseColor.rgb*=mix(vec3(.90,.88,.88),vec3(1.09,1.02,.98),mo);
      float tipR=smoothstep(.70,1.0,vR.x);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.72,.68),clamp(sqrt(wr)*.50+tipR*.34,0.,.65));
      float line=sin(vR.x*330.+n3(vR*60.)*4.5)*.5+.5;
      diffuseColor.rgb*=1.-wr*smoothstep(.55,.95,line)*.34;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.42,.38),smoothstep(.12,.95,-cur)*.75);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.44,.37),nail*.7);`,
    rough: `roughnessFactor=mix(roughnessFactor+(mo-.5)*.16,.20,nail);`,
    normal: `float hh=(n3(vR*vec3(150.,190.,190.))+n3(vR*vec3(320.,360.,360.))*.5)*.00075*(1.-nail)-wr*smoothstep(.5,1.,line)*.0030+n3(vR*vec3(9.,26.,26.))*.005;
      normal=bump(normal,-vViewPosition,hh);`,
    light: `outgoingLight+=vec3(.36,.10,.05)*pow(1.-ndv,2.4)*(.34*(1.-uDark)+.55*uPower*uDark);`,
  });
}
function green(shared) {
  return detail(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .20, clearcoat: 1, clearcoatRoughness: .07, sheen: .4, sheenRoughness: .35, sheenColor: new THREE.Color('#D8FFE6'), envMapIntensity: 1.0 }), shared, {
    pars: 'uniform vec3 gPale,gLive,gLeaf;',
    color: `float al=smoothstep(-1.15,.42,vR.x), tip=smoothstep(.45,1.02,vR.x);
      vec3 g=mix(gPale,gLive,al); g=mix(g,mix(gLive,gLeaf,.42),tip*.75);
      g=mix(g,gLeaf,smoothstep(.10,.95,-cur)*.60); g=mix(g,gPale,smoothstep(.15,1.,cur)*.30);
      diffuseColor.rgb=g;`,
    rough: '',
    normal: 'normal=bump(normal,-vViewPosition,n3(vR*vec3(6.,16.,16.))*.004);',
    light: `outgoingLight+=mix(gLive*.30,gPale*.55,.6)*pow(1.-ndv,2.6)*(1.-uDark*.7);
      float band=pow(.5+.5*sin(vR.x*9.-uTime*4.2),6.), up=smoothstep(vR.x-.35,vR.x+.15,-1.3+uPower*2.7);
      outgoingLight+=gLive*(.10+.34*band)*up*uDark*(.35+.65*uPower)+gPale*tip*uPower*uDark*.28;`,
  });
}

class Hand {
  constructor(root, side) {
    this.side = side; this.group = new THREE.Group(); this.arm = new THREE.Group();
    this.arm.add(root); this.arm.scale.setScalar(SIZE); this.group.add(this.arm); this.bones = {}; this.rest = {};
    root.traverse(o => { if (o.isBone) { this.bones[o.name] = o; this.rest[o.name] = o.quaternion.clone(); } if (o.isSkinnedMesh) { this.mesh = o; o.frustumCulled = false; } });
    const b = this.bones, L = b.finger2_3.position.length();
    this.tip = new THREE.Object3D(); this.tip.position.y = L * .98; b.finger2_3.add(this.tip);
    this.palm = new THREE.Object3D(); this.palm.position.set(0, .30, .06); b.wrist.add(this.palm);
    this.q = {}; for (const k in b) this.q[k] = new THREE.Quaternion();
    this.aq = new THREE.Quaternion(); this.e = new THREE.Euler(); this.t = new THREE.Quaternion();
  }
  #target(pose, name, out) {
    const e = this.e; e.set(0, 0, 0);
    if (name === 'wrist') e.set(pose.wrist[0] * D, 0, pose.wrist[1] * D);
    else { const m = /finger(\d)_(\d)/.exec(name); if (m) { const f = pose.f[m[1] - 1]; e.set(f[m[2] - 1] * D, 0, m[2] === '1' ? f[3] * D : 0); } }
    return out.copy(this.rest[name]).multiply(this.t.setFromEuler(e));
  }
  #arm(pose, out) {
    const [r, up, turn] = pose.arm, s = this.side;
    const e = new THREE.Euler(r * D, (s > 0 ? Math.PI : 0) - turn * D * s, up * D, 'YZX');
    return out.setFromEuler(e);
  }
  // Blend any number of [pose, weight] pairs.
  pose(list) {
    const a = new THREE.Quaternion();
    for (const n in this.bones) {
      if (n !== 'wrist' && !n.startsWith('finger')) continue;
      let w = 0; for (const [p, k] of list) { if (k <= 0) continue; this.#target(p, n, a); w += k; if (w === k) this.q[n].copy(a); else this.q[n].slerp(a, k / w); }
      this.bones[n].quaternion.copy(this.q[n]);
    }
    let w = 0; for (const [p, k] of list) { if (k <= 0) continue; this.#arm(p, a); w += k; if (w === k) this.aq.copy(a); else this.aq.slerp(a, k / w); }
    this.arm.quaternion.copy(this.aq);
  }
  // Put the fingertip (or, for a handshake, the palm) on a point.
  place(target, palmTarget, k) {
    this.arm.position.set(0, 0, 0); this.group.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(this.group.matrixWorld).invert();
    const t = this.tip.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv), p = this.palm.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
    const a = target.clone().sub(t), b = palmTarget.clone().sub(p);
    this.arm.position.copy(a.lerp(b, k));
  }
}

// The model is stored as base64 text so it loads on any host. SIZE_B drives the loading bar.
const SIZE_B = 1833616;
async function fetchHand(url, onProgress) {
  const res = await fetch(url); if (!res.ok) throw new Error('hand model: ' + res.status);
  const rd = res.body.getReader(), dec = new TextDecoder(); let txt = '';
  for (;;) { const { done, value } = await rd.read(); if (done) break; txt += dec.decode(value, { stream: true }); onProgress?.(Math.min(1, txt.length / SIZE_B)); }
  const bin = atob(txt), out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out.buffer;
}

export async function loadHands(url, shared, onProgress) {
  const gltf = await new GLTFLoader().parseAsync(await fetchHand(url, onProgress), '');
  const src = gltf.scene, twin = clone(src);
  const human = new Hand(src, -1), ai = new Hand(twin, 1), col = k => ({ value: new THREE.Color(k) });
  Object.assign(shared, { gPale: col('#E9FBEF'), gLive: col('#86DE8E'), gLeaf: col('#2F9462') });
  human.mesh.material = skin(shared); ai.mesh.material = green(shared);
  return { human, ai };
}
