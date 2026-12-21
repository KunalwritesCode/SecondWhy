// Things floating in the air: pink petals by day, fireflies by night, and the glow between the fingertips.
import * as THREE from 'three';
import { COLORS } from './content.js';
const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();

export function petals(shared, count = 54) {
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1, 6, 6); g.index = b.index; g.setAttribute('position', b.attributes.position); g.instanceCount = count;
  const a = new Float32Array(count * 4), c = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) { const near = i % 9 === 0; a.set([rnd() * 2 - 1, rnd() * 2 - 1, near ? 1.5 + rnd() * .9 : -1.4 + rnd() * 2.3, near ? .10 + rnd() * .05 : .055 + rnd() * .045], i * 4); c.set([rnd() * 6.28, .5 + rnd(), rnd(), near ? .30 : .05 + rnd() * .05], i * 4); }
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(c, 4));
  const u = { ...shared, uBox: { value: new THREE.Vector2(2, 1.3) }, uCam: { value: new THREE.Vector3(0, 0, 1) }, uBurst: { value: 0 }, uShow: { value: 0 }, pk: { value: new THREE.Color(COLORS.petal) }, pd: { value: new THREE.Color('#E48FA6') }, wh: { value: new THREE.Color('#FFF4F4') } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aP,aS; uniform float uTime,uBurst; uniform vec2 uBox; uniform vec3 uCam; varying vec2 vU; varying float vB,vL,vT;
      mat3 rx(float a){ float s=sin(a),c=cos(a); return mat3(1.,0.,0.,0.,c,s,0.,-s,c); } mat3 rz(float a){ float s=sin(a),c=cos(a); return mat3(c,s,0.,-s,c,0.,0.,0.,1.); } mat3 ry(float a){ float s=sin(a),c=cos(a); return mat3(c,0.,-s,0.,1.,0.,s,0.,c); }
      void main(){ vU=position.xy*2.; float t=uTime*(.55+aS.y*.5)+aS.x; vec3 p=position; p.z+=.28*p.y*p.y+.22*p.x*p.x; p.x*=.78;
        mat3 R=ry(t*.7)*rx(t*.9+aS.x)*rz(aS.x+sin(t*.5)); p=R*(p*aP.w); vec3 nn=R*vec3(0.,0.,1.); vL=.62+.38*abs(nn.y*.6+nn.z*.6);
        vec2 q=aP.xy+vec2(-uTime*.018*aS.y+sin(t*.6)*.05,-uTime*.030*aS.y); q=mod(q+1.,2.)-1.;
        vec3 o=vec3(q*uBox*1.15,aP.z); vec2 dir=normalize(o.xy+vec2(.001)); o.xy+=dir*uBurst*(1.4-.5*length(q)); 
        vB=aS.w; vT=aS.z; gl_Position=projectionMatrix*viewMatrix*vec4(vec3(uCam.xy,0.)+vec3(o.xy,o.z*uCam.z)+p*uCam.z,1.); }`,
    fragmentShader: `varying vec2 vU; varying float vB,vL,vT; uniform float uShow,uDark; uniform vec3 pk,pd,wh;
      void main(){ vec2 p=vU; float w=.78*sqrt(max(0.,1.-p.y*p.y))*(.62+.38*smoothstep(-1.,.5,p.y)); w-=.12*smoothstep(.72,1.,p.y)*(1.-smoothstep(0.,.25,abs(p.x)));
        float a=smoothstep(0.,vB*1.6,w-abs(p.x)); vec3 c=mix(pd,pk,smoothstep(-1.,.1,p.y)); c=mix(c,wh,smoothstep(.1,1.,p.y)*.55+vT*.15); c*=vL*(1.-.12*smoothstep(.03,.0,abs(p.x))*(1.-vB*3.));
        gl_FragColor=vec4(c*mix(1.,.30,uDark),a*uShow*mix(.95,.55,step(.2,vB))*mix(1.,.5,uDark));
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 8; m.userData.u = u; return m;
}

export function fireflies(shared, count = 70) {
  const p = new Float32Array(count * 3), s = new Float32Array(count * 2); for (let i = 0; i < count; i++) { p.set([rnd() * 2 - 1, rnd() * 1.5 - 1, -1.2 + rnd() * 2.4], i * 3); s.set([rnd() * 6.28, rnd()], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 2));
  const u = { ...shared, uBox: { value: new THREE.Vector2(2, 1.3) }, uPx: { value: 1 }, a: { value: new THREE.Color(COLORS.gold) }, b: { value: new THREE.Color(COLORS.living) } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 aS; uniform float uTime,uPx,uPower; uniform vec2 uBox; varying float vA,vS; void main(){ vec3 p=vec3(position.xy*uBox,position.z); p.xy+=vec2(sin(uTime*.4+aS.x),cos(uTime*.33+aS.x*2.))*.12; p.xy*=1.-uPower*.35*smoothstep(1.2,.1,length(p.xy));
      vA=pow(.5+.5*sin(uTime*1.6+aS.x*5.),3.); vS=aS.y; vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=uPx*(5.+9.*aS.y)/-q.z*5.; }`,
    fragmentShader: `varying float vA,vS; uniform float uDark; uniform vec3 a,b; void main(){ float r=length(gl_PointCoord-.5)*2.; float k=exp(-r*r*5.)*.8+exp(-r*r*40.); gl_FragColor=vec4(mix(a,b,step(.55,vS))*k*vA*uDark*smoothstep(1.,.7,r),1.);
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 7; m.userData.u = u; return m;
}

export function glow() {
  const u = { uI: { value: 0 }, uC: { value: new THREE.Color('#E9FFE9') }, uG: { value: new THREE.Color(COLORS.living) }, uTime: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 v; void main(){ v=position.xy/1.3; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform float uI,uTime; uniform vec3 uC,uG; void main(){ float r=length(v); float star=exp(-abs(v.y)*80.)*exp(-abs(v.x)*4.)*.55;
      vec3 c=uC*(exp(-r*r*120.)*1.1+star)+uG*(exp(-r*r*14.)*.26+exp(-r*4.5)*.13); gl_FragColor=vec4(c*uI*smoothstep(1.,.6,r)*(1.+.05*sin(uTime*23.)),1.);
      #include <colorspace_fragment>
    }` })); m.renderOrder = 9; m.position.z = .22; m.userData.u = u; return m;
}
