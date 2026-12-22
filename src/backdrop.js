// The world: a misty valley over a still lake. It falls to forest night while the visitor
// holds, and dawn breaks when the hands touch. Painted by a shader, no image files.
import * as THREE from 'three';
import { COLORS } from './content.js';

const C = k => ({ value: new THREE.Color(COLORS[k] || k) });
const NOISE = `
  float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s/.94; }`;

const WORLD = `
  varying vec2 vP; uniform float uAsp,uTime,uDark,uGlow,uMist,uDawn,uSun,uDusk,uDisc; uniform vec2 uLook;
  uniform vec3 white,mint,sage,living,leaf,pine,night,gold;
  ${NOISE}
  float trees(float x,float f,float seed){
    float m=0.; for(int k=0;k<3;k++){ float c=x*f+float(k)*.37+seed, id=floor(c)+float(k)*31.+seed, u=abs(fract(c)-.5);
      float H=.35+.65*h(vec2(id,1.7)), w=.16+.12*h(vec2(id,9.1)); float t=max(0.,1.-u/w); t=t*(.82+.18*abs(sin(t*19.+id))); m=max(m,H*t); } return m; }
  vec3 land(vec2 p,float T){
    float D=uDark, y=p.y;
    vec3 fog=mix(mix(mint,white,.55),pine*.55,D);
    vec3 top=mix(mix(sage,vec3(.42,.62,.60),.35),night*.35,D), hor=mix(mix(mint,white,.7),pine*.62,D);
    vec3 c=mix(hor,top,smoothstep(-.1,1.15,y));
    vec2 q=vec2(p.x*.8+T*.012,y*2.1); float cl=fbm(q+fbm(q*1.7-T*.01)*.9);
    c=mix(c,mix(white,pine*.50,D),smoothstep(.42,.80,cl)*mix(.85,.45,D)*smoothstep(-.1,.45,y));
    if(uDisc>0.){ // the Focus room's clock
      vec3 low=mix(vec3(1.,.56,.27),vec3(.76,.36,.42),smoothstep(-.05,.70,y)); c=mix(c,low,uDusk*.86*(1.-smoothstep(.3,1.4,y)*.45)*(1.-D)); fog=mix(fog,vec3(.98,.66,.52),uDusk*.66*(1.-D));
      float sd=length(p-vec2(0.,uSun)); vec3 sc=mix(vec3(1.,.93,.62),vec3(1.,.78,.36),uDusk); c=mix(c,c*vec3(.90,.95,.93),uDisc*(1.-uDusk)*exp(-sd*sd*3.)*(1.-D)); c+=sc*exp(-sd*sd*9.)*uDisc*mix(.02,.16,uDusk)*(1.-D); c=mix(c,sc,uDisc*smoothstep(.142,.136,sd)*(1.-D*.6)); }
    float r=length((p-vec2(0.,.03))*vec2(.62,1.));
    c+=mix(vec3(1.,.96,.82)*.22,living*(.05+.26*uGlow),D)*exp(-r*r*mix(2.4,4.5,D));
    for(int i=0;i<5;i++){
      float k=float(i)/4., px=p.x+uLook.x*.05*k+float(i)*5.3;
      float base=mix(.20,-.40,pow(k,.85)), amp=mix(.42,.16,k), f=mix(.9,1.5,k);
      float rd=base+(fbm(vec2(px*f,float(i)*3.7))-.5)*amp;
      rd+=k*k*.10*smoothstep(.25,1.6,abs(p.x));                       // valley opens in the middle
      rd+=trees(px+.02*n(vec2(px*7.,k)),mix(30.,11.,k),float(i)*7.)*mix(.030,.20,k*k)*(.25+1.1*smoothstep(.25,.75,n(vec2(px*1.7,float(i)*9.))));
      vec3 far=mix(sage,mint,.35), near=mix(leaf,pine,.45)*1.05;
      vec3 day=mix(far*.94,near,pow(k,1.7)*.86), nt=mix(pine*.62,night*.30,pow(k,.7));
      day=mix(day,day*vec3(1.05,.70,.68)+vec3(.13,.030,.028)*(1.-k*.8),uDusk*.85); vec3 lc=mix(day,nt,D);
      float dep=base-y+.10; lc=mix(lc,fog,smoothstep(-.04,mix(.24,.30,k),dep)*mix(.97,.74,k));   // mist pools in the folds
      lc+=mix(vec3(1.,.95,.8)*.05,living*.16*uGlow,D)*exp(-r*r*5.);
      float aa=mix(.010,.005,k); c=mix(c,lc,smoothstep(rd+aa,rd-aa,y));
      float m=fbm(vec2(px*1.25-T*.022*(1.+k),y*3.2+float(i)*4.)); float by=(y-base+.02)/.15;
      c=mix(c,fog,smoothstep(.36,.80,m)*exp(-by*by)*mix(.75,.5,D));
    }
    return c;
  }
  void main(){
    vec2 s=vec2(vP.x*uAsp,vP.y); float T=uTime, D=uDark, wl=-.47; vec2 p=s; float wet=0.,d=0.;
    if(s.y<wl){ d=wl-s.y; wet=1.; float rp=(n(vec2(s.x*1.6,s.y*70.+T*.5))-.5)*.030*smoothstep(0.,.25,d)+(n(vec2(s.x*4.,s.y*170.-T*.8))-.5)*.012; p=vec2(s.x+rp,wl+d*.86+rp*.5); }
    vec3 c=land(p,T);
    if(wet>.5){ vec3 w=mix(mix(mix(mint,sage,.55),vec3(.86,.46,.38),uDusk*.7),night*.45,D); c=mix(c,w,mix(.50,.42,D)+.36*smoothstep(.02,.45,d));
      float g=smoothstep(.70,.95,n(vec2(s.x*2.2-T*.05,s.y*85.+T*.3)))*smoothstep(0.,.1,d); c+=mix(vec3(.10),living*.25*uGlow*exp(-s.x*s.x*3.),D)*g;
      c=mix(c,mix(white,pine*.5,D),exp(-d*26.)*.7); }
    // light falling from the top right
    vec2 o=vec2(uAsp*.85,1.55), v=s-o; float a=atan(v.x,-v.y); float ray=n(vec2(a*13.+T*.03,2.))*.65+n(vec2(a*31.-T*.05,7.))*.35;
    c+=vec3(1.,.985,.93)*smoothstep(.38,.92,ray)*smoothstep(3.1,.3,length(v))*(.30+.25*uDawn)*(1.-D)*(1.-uDusk*.8);
    c=mix(c,mix(white,pine*.45,D),clamp(uMist*(.90+.10*fbm(s*1.2+T*.02))+ (1.-D)*.10*smoothstep(.8,1.25,abs(vP.x)),0.,1.));
    float vg=dot(vP*vec2(.75,.8),vP*vec2(.75,.8)); c*=1.-.42*D*vg;
    gl_FragColor=vec4(max(c,0.),1.);
  }`;

const FRONT = `
  varying vec2 vP; uniform sampler2D uWorld,tA,tB; uniform float uAsp,uWhite,uDark,uTime; uniform vec4 rA,rB; uniform vec3 sA,sB; // s: reveal, out, night
  uniform vec3 white,mint,leaf,pine,slate,living;
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  void word(inout vec3 c,sampler2D t,vec4 r,vec3 st,vec2 s){
    if(st.x<=0.||st.y>=1.) return; vec2 uv=(s-r.xy)/r.zw+.5; if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) return;
    float on=smoothstep(0.,1.,clamp(st.x*1.9-uv.x*.9,0.,1.)), blur=(1.-on)*6.+st.y*5.;   // letters sharpen out of the light
    float k=texture2D(t,uv,blur).r*on*(1.-st.y), halo=texture2D(t,uv,5.2).r*on*(1.-st.y); vec2 ed=smoothstep(vec2(0.),vec2(.10,.26),uv)*smoothstep(vec2(1.),vec2(.90,.74),uv); halo*=ed.x*ed.y;
    vec3 day=mix(slate*.92,pine,smoothstep(.12,.85,uv.y)); day=mix(day,leaf,.18);
    c+=living*halo*.35*st.z; c=mix(c,mix(white,c,.35),halo*.35*(1.-st.z)); c=mix(c,mix(day,mint,st.z),k); }
  void main(){
    vec2 s=vec2(vP.x*uAsp,vP.y); vec3 c=texture2D(uWorld,vP*.5+.5).rgb;
    word(c,tA,rA,sA,s); word(c,tB,rB,sB,s);
    if(uWhite>0.){ float r=length(s*vec2(.8,1.)); c=mix(c,white,smoothstep(uWhite*3.2,uWhite*3.2-1.3,r)*smoothstep(0.,.12,uWhite)); }
    c+=(h(gl_FragCoord.xy+fract(uTime)*61.)-.5)*mix(.010,.004,uDark);
    gl_FragColor=vec4(max(c,0.),1.);
    #include <colorspace_fragment>
  }`;

export class Backdrop {
  constructor(renderer) {
    this.r = renderer; const pal = Object.fromEntries(['white', 'mint', 'sage', 'living', 'leaf', 'pine', 'night', 'gold', 'slate'].map(k => [k, C(k)]));
    this.u = { uAsp: { value: 1 }, uTime: { value: 0 }, uDark: { value: 0 }, uGlow: { value: 0 }, uMist: { value: 1 }, uDawn: { value: 0 }, uSun: { value: .6 }, uDusk: { value: 0 }, uDisc: { value: 0 }, uLook: { value: new THREE.Vector2() }, ...pal };
    const vs = 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=vec4(position.xy,1.,1.); }';
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.cam = new THREE.Camera(); this.sc = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: vs, fragmentShader: WORLD, depthTest: false, depthWrite: false })); q.frustumCulled = false; this.sc.add(q);
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
    this.f = { ...this.u, uWorld: { value: this.rt.texture }, uWhite: { value: 0 }, tA: { value: blank }, tB: { value: blank }, rA: { value: new THREE.Vector4(0, 0, 1, 1) }, rB: { value: new THREE.Vector4(0, 0, 1, 1) }, sA: { value: new THREE.Vector3(0, 0, 0) }, sB: { value: new THREE.Vector3(0, 0, 0) } };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.f, vertexShader: vs, fragmentShader: FRONT, depthTest: false, depthWrite: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -10;
    this.words = {};
  }
  resize(w, hh, dpr) { this.u.uAsp.value = w / hh; const k = Math.min(1, 1000 / Math.max(w, hh) / dpr) * .9 * dpr; this.rt.setSize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(hh * k))); for (const s in this.words) this.word(s, ...this.words[s]); }
  render() { this.r.setRenderTarget(this.rt); this.r.render(this.sc, this.cam); this.r.setRenderTarget(null); }
  // Set a title in slot 'A' or 'B'. y and size are shares of half the screen height.
  word(slot, text, y, size) {
    this.words[slot] = [text, y, size]; const S = 240, lines = text.split('|').map(l => l.split('*').map((t, i) => ({ t, script: i % 2 === 1 })).filter(p => p.t));
    const c = document.createElement('canvas'), x = c.getContext('2d'), font = p => p.script ? `${S * 1.34}px "Pinyon Script"` : `${S}px "Instrument Serif"`, pad = S * .75, lh = S * .92;
    const W = lines.map(l => l.reduce((w, p, i) => { x.font = font(p); p.w = x.measureText(p.t).width - (p.script ? S * .05 : 0) - S * .012 * p.t.length; return w + p.w; }, 0)), mw = Math.max(...W);
    c.width = Math.ceil(mw + pad * 2); c.height = Math.ceil(lh * lines.length + pad * 1.5); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    lines.forEach((l, i) => { let at = (c.width - W[i]) / 2; for (const p of l) { x.font = font(p); try { x.letterSpacing = p.script ? '0px' : `${-S * .012}px`; } catch { } x.fillText(p.t, at, pad * .75 + lh * i + S * .74); at += p.w; } });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; const k = 't' + slot; this.f[k].value.dispose(); this.f[k].value = t;
    const asp = this.u.uAsp.value; let hh = size * c.height / S, ww = hh * c.width / c.height; const most = asp * 2 * .94 * c.width / (mw + S * .2); if (ww > most) { hh *= most / ww; ww = most; }
    this.f['r' + slot].value.set(0, y, ww, hh);
  }
}
