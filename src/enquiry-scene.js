/**
 * Enquiry backdrop: a still midnight sea with a floating card, rendered in three.js.
 * Adapted from the "Nocturne" scene. Runs only while the Enquiry section is on screen.
 */
import * as THREE from 'three';

const DES_W = 1440, DES_H = 1026;
const FOVY = 35, CAM_PITCH = 2.0768 * Math.PI / 180, CAM_H = 0.5556;
const CARD_W = 1.0, CARD_H = 1.4603, CARD_T = 0.030, CARD_R = 0.062;
const CARD_X = -0.0008, CARD_Y = 0.7140, CARD_Z = -4.3043;
const ARCH_R = 4.7627, ARCH_TUBE = 0.045, ARCH_X = -0.0957, ARCH_Y = 0.4587, ARCH_Z = -21.02;
const OMEGA = 2 * Math.PI / 1.5;
const GYRO_A = 8.812 * Math.PI / 180, GYRO_PH = 134.43 * Math.PI / 180;
const GYRO_CX = -1.991 * Math.PI / 180, GYRO_CY = 0.898 * Math.PI / 180;

const COMMON = `
precision highp float;
float hash11(float p){ p=fract(p*0.1031); p*=p+33.33; p*=p+p; return fract(p); }
float hash13(vec3 p){ p=fract(p*0.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float vnoise(vec3 x){
  vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  float n000=hash13(i+vec3(0,0,0)), n100=hash13(i+vec3(1,0,0));
  float n010=hash13(i+vec3(0,1,0)), n110=hash13(i+vec3(1,1,0));
  float n001=hash13(i+vec3(0,0,1)), n101=hash13(i+vec3(1,0,1));
  float n011=hash13(i+vec3(0,1,1)), n111=hash13(i+vec3(1,1,1));
  return mix(mix(mix(n000,n100,f.x),mix(n010,n110,f.x),f.y),
             mix(mix(n001,n101,f.x),mix(n011,n111,f.x),f.y),f.z);
}
float fbm(vec3 p){
  float a=0.5,s=0.0; mat3 m=mat3(0.00,0.80,0.60,-0.80,0.36,-0.48,-0.60,-0.48,0.64);
  for(int i=0;i<5;i++){ s+=a*vnoise(p); p=m*p*2.02; a*=0.5; }
  return s;
}
vec3 s2l(vec3 c){ return pow(c,vec3(2.2)); }
vec3 l2s(vec3 c){ return pow(max(c,0.0),vec3(1.0/2.2)); }
`;

const SKY = `
uniform vec3 uGlowCol, uNebCol, uGlowDir; uniform vec3 uSky[7];
uniform float uGlowSig, uGlowI, uNebI, uStarI, uTime;
vec3 skyColor(vec3 rd, float stars){
  float y=rd.y;
  float e=clamp(y,0.0,0.32)/0.0533333;
  float ei=floor(e); float ef=e-ei; int ek=int(ei);
  vec3 sa=uSky[6], sb=uSky[6];
  for(int q=0;q<6;q++){ if(q==ek){ sa=uSky[q]; sb=uSky[q+1]; } }
  vec3 col=mix(sa,sb,ef);
  vec3 q=rd*vec3(3.1,6.4,3.1);
  float n=fbm(q*1.25+vec3(11.3,4.1,7.7));
  float neb=smoothstep(0.470,0.700,n)*(0.20+0.80*clamp(y*3.6,0.0,1.0));
  col+=uNebCol*neb*uNebI;
  float ca=dot(normalize(rd),uGlowDir);
  float ang=acos(clamp(ca,-1.0,1.0));
  float g=exp(-pow(ang/uGlowSig,2.0))+0.0026*exp(-pow(ang/(uGlowSig*3.2),2.0));
  col+=uGlowCol*g*uGlowI;
  if(stars>0.0){
    vec3 sp=rd*340.0; vec3 ci=floor(sp);
    float h=hash13(ci);
    if(h>0.9055){
      vec3 cf=fract(sp)-0.5;
      vec3 jitter=vec3(hash11(h*13.1),hash11(h*27.7),hash11(h*41.3))-0.5;
      float d=length(cf-jitter*0.6);
      float b=smoothstep(0.21,0.0,d)*(0.30+0.70*hash11(h*7.3));
      float tw=0.75+0.25*sin(uTime*2.1+h*90.0);
      col+=vec3(0.95,0.93,1.0)*b*tw*uStarI*stars*smoothstep(-0.02,0.25,y);
    }
  }
  return col;
}
`;

const sRGB = (hex) => { const c = new THREE.Color(hex); return new THREE.Color(Math.pow(c.r, 2.2), Math.pow(c.g, 2.2), Math.pow(c.b, 2.2)); };
const SKY_RAMP = [[0.0593, 0.0798, 0.3176], [0.0503, 0.0745, 0.2981], [0.0327, 0.0497, 0.2421], [0.0214, 0.0350, 0.1893], [0.0131, 0.0253, 0.1481], [0.0062, 0.0142, 0.1074], [0.0026, 0.0085, 0.0798]];

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function initEnquiryScene(canvas, host) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOVY, 1, 0.05, 4000);
  camera.position.set(0, CAM_H, 0);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(CAM_PITCH, 0, 0);

  let DPR = 1, reflRT = null, QUALITY = 1;

  const skyUniforms = {
    uSky: { value: SKY_RAMP.map((c) => new THREE.Color(c[0], c[1], c[2])) },
    uGlowCol: { value: sRGB('#a6d2ff') },
    uNebCol: { value: new THREE.Color(0.44, 0.56, 1.0) },
    uGlowDir: { value: new THREE.Vector3(0, -0.004, -1).normalize() },
    uGlowSig: { value: 0.136 }, uGlowI: { value: 2.2 }, uNebI: { value: 0.08 }, uStarI: { value: 0.7 }, uTime: { value: 0 },
  };

  // sky
  const camU = { uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector3() }, uTanHalf: { value: 0 }, uAspect: { value: 1 } };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({}, skyUniforms, camU), depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.0,1.0); }',
    fragmentShader: COMMON + SKY + `
varying vec2 vUv;
uniform vec3 uRight,uUp,uFwd; uniform float uTanHalf,uAspect;
void main(){
  vec2 p=vUv*2.0-1.0;
  vec3 rd=normalize(uFwd + uRight*(p.x*uTanHalf*uAspect) + uUp*(p.y*uTanHalf));
  gl_FragColor=vec4(l2s(skyColor(rd,1.0)),1.0);
}`,
  });
  const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMat);
  skyMesh.frustumCulled = false; skyMesh.renderOrder = -10;
  scene.add(skyMesh);

  // card
  const cardGeo = new THREE.ExtrudeGeometry(roundedRectShape(CARD_W, CARD_H, CARD_R), { depth: CARD_T, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 22 });
  cardGeo.translate(0, 0, -CARD_T / 2);
  cardGeo.computeVertexNormals();
  {
    const pos = cardGeo.attributes.position, uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) { uvs[i * 2] = (pos.getX(i) + CARD_W / 2) / CARD_W; uvs[i * 2 + 1] = 1 - (pos.getY(i) + CARD_H / 2) / CARD_H; }
    cardGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }

  const cardMarkTexture = () => {
    const W = 512, H = Math.round(512 * CARD_H / CARD_W);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.strokeStyle = '#fff'; g.lineWidth = W * 0.0494; g.lineCap = 'butt';
    [[0.6220, 0.3973], [0.5491, 0.5011]].forEach((p) => { g.beginPath(); g.arc(W * p[0], H * p[1], W * 0.1493, Math.PI * 0.5, Math.PI); g.stroke(); });
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; return t;
  };
  const cardArtTexture = () => {
    const W = 1024, H = Math.round(1024 * CARD_H / CARD_W);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const cx0 = W * 0.766, cy0 = H * 0.0795, cw = W * 0.118, ch = H * 0.1082, rr = cw * 0.135;
    g.fillStyle = 'rgba(238,236,244,0.98)';
    g.beginPath();
    g.moveTo(cx0 + rr, cy0); g.lineTo(cx0 + cw - rr, cy0); g.quadraticCurveTo(cx0 + cw, cy0, cx0 + cw, cy0 + rr);
    g.lineTo(cx0 + cw, cy0 + ch - rr); g.quadraticCurveTo(cx0 + cw, cy0 + ch, cx0 + cw - rr, cy0 + ch);
    g.lineTo(cx0 + rr, cy0 + ch); g.quadraticCurveTo(cx0, cy0 + ch, cx0, cy0 + ch - rr);
    g.lineTo(cx0, cy0 + rr); g.quadraticCurveTo(cx0, cy0, cx0 + rr, cy0); g.closePath(); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    [0.145, 0.381, 0.619, 0.855].forEach((v) => {
      g.fillRect(cx0 + cw * (v - 0.015), cy0, cw * 0.03, ch * 0.297);
      g.fillRect(cx0 + cw * (v - 0.015), cy0 + ch * 0.684, cw * 0.03, ch * 0.316);
    });
    g.fillRect(cx0, cy0 + ch * 0.278, cw, ch * 0.040); g.fillRect(cx0, cy0 + ch * 0.671, cw, ch * 0.027);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(255,255,255,0.99)';
    const fs = H * 0.050;
    g.font = `500 ${fs}px Fraunces, Georgia, serif`;
    g.textBaseline = 'alphabetic';
    g.fillText('Kavya Atelier', W * 0.12, H * 0.9466);
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; return t;
  };

  const PASS = { uEncode: { value: 1 }, uReflFade: { value: 15.0 }, uArchFade: { value: 1.5 } };
  const cardUniforms = Object.assign({
    uArt: { value: null }, uMark: { value: null },
    uCurv: { value: new THREE.Vector2(1.015, 0.245) }, uLw: { value: 0.075 }, uLl: { value: 1.60 }, uLoff: { value: 0.1116 },
    uPd: { value: new THREE.Vector3(-0.4457, 0.8951, 0) }, uLaxis: { value: new THREE.Vector3(0.8951, 0.4457, 0) },
    uSpecCol: { value: new THREE.Vector3(0.70, 0.86, 1.00) }, uBandI: { value: 0.215 }, uCam: { value: new THREE.Vector3() },
    uEncode: PASS.uEncode, uReflFade: PASS.uReflFade,
  }, skyUniforms);

  const cardMat = new THREE.ShaderMaterial({
    uniforms: cardUniforms, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vT; varying vec3 vB;
void main(){ vUv=uv; mat3 m=mat3(modelMatrix);
  vN=normalize(m*normal); vT=normalize(m*vec3(1.0,0.0,0.0)); vB=normalize(m*vec3(0.0,1.0,0.0));
  vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: COMMON + SKY + `
varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vT; varying vec3 vB;
uniform float uReflFade;
uniform sampler2D uArt,uMark; uniform float uBandI,uEncode;
uniform vec3 uCam,uLaxis,uPd,uSpecCol; uniform vec2 uCurv; uniform float uLw,uLl,uLoff;
vec3 cardBase(vec2 uv){
  float u=clamp(uv.x,0.03,0.97), v=clamp(uv.y,0.02,0.98);
  float U2=u*u,U3=U2*u,U4=U3*u,U5=U4*u;
  float V2=v*v,V3=V2*v,V4=V3*v,V5=V4*v;
  float r=+0.130046-1.902770*v+9.104567*V2-18.981270*V3+19.107280*V4-7.331406*V5-0.296894*u+3.157422*u*v-8.564896*u*V2+11.468227*u*V3-5.586505*u*V4+1.612817*U2-4.463720*U2*v+3.932750*U2*V2-0.471929*U2*V3-2.368938*U3+4.350466*U3*v-2.251935*U3*V2+1.230187*U4-1.203454*U4*v-0.160995*U5;
  float g=+0.105626-1.672649*v+9.203426*V2-21.063687*V3+21.788257*V4-8.297541*V5-0.313634*u+3.297877*u*v-11.158597*u*V2+16.146581*u*V3-8.109575*u*V4+1.229731*U2-3.564870*U2*v+3.650588*U2*V2+0.135369*U2*V3-2.066140*U3+2.916709*U3*v-2.302265*U3*V2+1.591828*U4-0.514380*U4*v-0.511339*U5;
  float b=+0.181705-2.583078*v+12.773667*V2-28.929175*V3+32.557368*V4-13.797728*V5-0.455706*u+1.348018*u*v+2.662210*u*V2-2.091564*u*V3-0.868155*u*V4+3.226593*U2-6.385232*U2*v-3.199963*U2*V2+5.280860*U2*V3-2.188520*U3+9.604219*U3*v-4.182629*U3*V2-1.492419*U4-2.254428*U4*v+1.270163*U5;
  vec3 c=s2l(clamp(vec3(r,g,b),0.0,1.0));
  return vec3(c.r*0.30+c.b*0.02, c.g*0.75+c.b*0.10, c.b*1.02+c.r*0.05);
}
void main(){
  vec2 uv=vUv;
  vec3 col=cardBase(uv);
  vec3 V=normalize(uCam-vW);
  vec2 p=vec2(uv.x-0.5,(0.5-uv.y)*1.4603);
  vec3 Nb=normalize(vN - (vT*(p.x*uCurv.x) + vB*(p.y*uCurv.y)));
  vec3 Rr=reflect(-V,Nb);
  float dp=dot(Rr,uPd)-uLoff;
  float dax=dot(Rr,uLaxis);
  float band=exp(-pow(dp/uLw,2.0))*exp(-pow(dax/uLl,2.0));
  col+=uSpecCol*band*uBandI;
  float fr=pow(1.0-clamp(dot(normalize(vN),V),0.0,1.0),3.0);
  col+=vec3(0.34,0.52,0.78)*fr*0.05;
  float mk=texture2D(uMark,uv).a;
  col*=mix(vec3(1.0),vec3(1.78,1.78,1.52),mk);
  vec4 art=texture2D(uArt,uv);
  col=mix(col,s2l(art.rgb),art.a);
  if(uEncode<0.5){ float fd=exp(-max(vW.y,0.0)*uReflFade); gl_FragColor=vec4(col*fd,fd); return; }
  gl_FragColor=vec4(l2s(col),1.0);
}`,
  });
  const card = new THREE.Mesh(cardGeo, cardMat);
  card.position.set(CARD_X, CARD_Y, CARD_Z);
  scene.add(card);

  // arch
  const archMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uCam: { value: new THREE.Vector3() }, uBody: { value: sRGB('#22375f') }, uSpec: { value: 1.0 }, uWaterCol: { value: new THREE.Color(0.005, 0.012, 0.050) }, uArchSig: { value: 14.0 }, uArchI: { value: 1.9 }, uEncode: PASS.uEncode, uReflFade: PASS.uArchFade }, skyUniforms),
    side: THREE.DoubleSide,
    vertexShader: `varying vec3 vN; varying vec3 vW;
void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: COMMON + SKY + `
varying vec3 vN; varying vec3 vW; uniform vec3 uCam,uBody,uWaterCol; uniform float uSpec,uEncode,uReflFade,uArchSig,uArchI;
void main(){
  vec3 N=normalize(vN); vec3 V=normalize(uCam-vW);
  vec3 R=reflect(-V,N);
  vec3 env=skyColor(vec3(R.x,max(R.y,0.0),R.z),0.0);
  env=mix(env,uWaterCol,clamp(-R.y*5.0,0.0,1.0));
  float fr=0.03+0.97*pow(1.0-clamp(dot(N,V),0.0,1.0),3.0);
  vec3 col=uBody*0.92+env*fr*uSpec;
  float lobe=pow(clamp(-N.y,0.0,1.0),uArchSig);
  col+=vec3(0.82,0.92,1.00)*lobe*uArchI;
  if(uEncode<0.5){ float fd=exp(-max(vW.y,0.0)*uReflFade); gl_FragColor=vec4(col*fd,fd); return; }
  gl_FragColor=vec4(l2s(col),1.0);
}`,
  });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(ARCH_R, ARCH_TUBE, 40, 1600), archMat);
  arch.position.set(ARCH_X, ARCH_Y, ARCH_Z);
  scene.add(arch);

  // water
  const waterUniforms = Object.assign({
    uRefl: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uCam: { value: new THREE.Vector3() },
    uCenter: { value: new THREE.Vector3(CARD_X, 0, CARD_Z) }, uDeep: { value: new THREE.Color(0.0035, 0.0085, 0.0520) },
    uDistort: { value: 0.60 }, uDecay: { value: 0.35 }, uSmear: { value: 0.006 }, uFpow: { value: 20.0 }, uF0: { value: 0.140 },
    uK: { value: 5.0 }, uSwell: { value: 0.06 }, uSunI: { value: 3.5 }, uSunSig: { value: 0.09 }, uSunCol: { value: new THREE.Vector3(0.62, 0.82, 1.00) },
    uAmp: { value: 0.20 }, uFade: { value: 0.010 },
  }, skyUniforms);
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: (COMMON + SKY + `
varying vec3 vW;
uniform sampler2D uRefl; uniform vec2 uRes; uniform vec3 uCam,uCenter,uDeep;
uniform float uDistort,uAmp,uFade,uDecay,uFpow,uF0,uSunI,uSunSig,uK,uSwell,uSmear;
uniform vec3 uSunCol;
void main(){
  vec3 P=vW;
  vec3 toCam=uCam-P; float dist=length(toCam); vec3 V=toCam/dist;
  vec2 d2=P.xz-uCenter.xz; float r=length(d2);
  vec2 dir = r>1e-4 ? d2/r : vec2(1.0,0.0);
  float ang=atan(d2.y,d2.x);
  float wob=0.30*sin(ang*2.0+0.7)+0.20*sin(ang*3.0-1.9)+0.11*sin(ang*5.0+2.4);
  r=r*(1.0+wob*0.11)+wob*0.16;
  float fade=1.0/(1.0+dist*dist*uFade);
  float t=uTime;
  vec2 grad=vec2(0.0);
  float A=0.050*uAmp;
  float k=uK;
  float dec=1.0/(1.0+r*r*uDecay*uDecay);
  grad+=dir*(A*dec*k*cos(k*r-OMEGA_*t));
  grad+=dir*(A*0.24*dec*(k*2.3)*cos(k*2.3*r-OMEGA_*t*2.0+1.7));
  grad+=dir*(A*0.055*dec*(k*4.6)*cos(k*4.6*r-OMEGA_*t*3.0+4.1));
  float cap=exp(-max(dist-1.8,0.0)*1.9);
  grad+=dir*(A*0.05*dec*cap*(k*13.0)*cos(k*13.0*r-OMEGA_*t*5.0+1.3));
  vec3 q=vec3(P.x*0.42,t*0.30,P.z*0.42);
  float n1=fbm(q), n2=fbm(q+vec3(3.7,0.0,1.9));
  grad+=vec2(n1-0.5,n2-0.5)*uSwell*(0.35+0.65*dec);
  grad*=fade;
  vec3 N=normalize(vec3(-grad.x,1.0,-grad.y));
  vec3 R=reflect(-V,N); R.y=abs(R.y);
  vec3 skyR=skyColor(R,0.35);
  vec2 uv=gl_FragCoord.xy/uRes;
  vec2 off=vec2(N.x,N.z)*uDistort/(1.0+dist*0.22);
  float sm=uSmear*(0.25+length(off)*6.0);
  vec4 objR=vec4(0.0);
  for(int q=-2;q<=2;q++){
    float o=float(q)*sm;
    objR+=texture2D(uRefl,clamp(uv+off+vec2(o*0.5,o),vec2(0.002),vec2(0.998)));
    objR+=texture2D(uRefl,clamp(uv+off+vec2(o*1.7,-o*0.4),vec2(0.002),vec2(0.998)));
  }
  objR*=0.1;
  vec3 refl=mix(skyR,objR.rgb,objR.a);
  float ct=clamp(dot(V,N),0.0,1.0);
  float F=uF0+(1.0-uF0)*pow(1.0-ct,uFpow);
  vec3 col=mix(uDeep,refl,F);
  float sang=acos(clamp(dot(R,uGlowDir),-1.0,1.0));
  col+=uSunCol*(exp(-pow(sang/uSunSig,2.0))*uSunI*(0.25+0.75*F));
  gl_FragColor=vec4(l2s(col),1.0);
}`).replace(/OMEGA_/g, OMEGA.toFixed(6)),
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000, 1, 1), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0, -1200); water.frustumCulled = false;
  scene.add(water);

  const reflCam = new THREE.PerspectiveCamera(FOVY, 1, 0.05, 4000);
  reflCam.matrixAutoUpdate = false;
  const MIRROR = new THREE.Matrix4().makeScale(1, -1, 1);

  function resize() {
    const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
    DPR = Math.min(devicePixelRatio || 1, (w * h > 2200000) ? 1.6 : 2) * QUALITY;
    renderer.setPixelRatio(DPR); renderer.setSize(w, h, false);
    const aspect = w / h, designA = DES_W / DES_H;
    camera.aspect = aspect;
    const adapted = aspect < designA ? 2 * Math.atan(Math.tan(FOVY * Math.PI / 360) * designA / aspect) * 180 / Math.PI : FOVY;
    camera.fov = Math.min(adapted, 52);
    camera.updateProjectionMatrix();
    reflCam.aspect = camera.aspect; reflCam.fov = camera.fov; reflCam.updateProjectionMatrix();
    const rs = Math.min(0.34, 620 / Math.max(w * DPR, 1));
    if (reflRT) reflRT.dispose();
    reflRT = new THREE.WebGLRenderTarget(Math.max(2, Math.round(w * DPR * rs)), Math.max(2, Math.round(h * DPR * rs)), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: THREE.HalfFloatType });
    waterUniforms.uRefl.value = reflRT.texture;
    waterUniforms.uRes.value.set(w * DPR, h * DPR);
    camU.uTanHalf.value = Math.tan(camera.fov * Math.PI / 360);
    camU.uAspect.value = camera.aspect;
  }
  new ResizeObserver(resize).observe(host);

  cardUniforms.uArt.value = cardArtTexture();
  cardUniforms.uMark.value = cardMarkTexture();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { cardUniforms.uArt.value = cardArtTexture(); });

  const clock = new THREE.Clock();
  let T = 0, slow = 0, running = false, raf = 0;
  const FIXED_T = reduced ? 0.62 : null;

  function frame() {
    raf = 0;
    if (!running) return;
    const dt = clock.getDelta();
    const t = FIXED_T !== null ? FIXED_T : (T += Math.min(dt, 0.05));
    if (FIXED_T === null && dt > 0.026) { slow++; } else if (slow > 0) slow--;   // two seconds of slow frames: drop one resolution notch
    if (slow > 90 && QUALITY > 0.55) { QUALITY = Math.max(0.55, QUALITY - 0.25); slow = 0; resize(); }
    skyUniforms.uTime.value = t;

    const th = GYRO_PH - OMEGA * t;
    card.rotation.x = -(GYRO_CX + GYRO_A * Math.cos(th));
    card.rotation.y = -(GYRO_CY + GYRO_A * Math.sin(th));
    card.position.y = CARD_Y + 0.0059 * Math.sin(OMEGA * t + 2.44);
    card.position.x = CARD_X + 0.0035 * Math.sin(OMEGA * t + 0.51);

    camera.updateMatrixWorld();
    cardUniforms.uCam.value.setFromMatrixPosition(camera.matrixWorld);
    archMat.uniforms.uCam.value.copy(cardUniforms.uCam.value);
    waterUniforms.uCam.value.copy(cardUniforms.uCam.value);

    reflCam.matrixWorld.multiplyMatrices(MIRROR, camera.matrixWorld);
    reflCam.matrixWorldInverse.copy(reflCam.matrixWorld).invert();
    reflCam.projectionMatrix.copy(camera.projectionMatrix);
    reflCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    skyMesh.visible = false; water.visible = false; PASS.uEncode.value = 0;
    renderer.setRenderTarget(reflRT); renderer.setClearColor(0x000000, 0); renderer.clear(true, true, false);
    renderer.render(scene, reflCam);
    skyMesh.visible = true; water.visible = true; PASS.uEncode.value = 1;

    const m = camera.matrixWorld.elements;
    camU.uRight.value.set(m[0], m[1], m[2]); camU.uUp.value.set(m[4], m[5], m[6]); camU.uFwd.value.set(-m[8], -m[9], -m[10]);
    camU.uTanHalf.value = Math.tan(camera.fov * Math.PI / 360); camU.uAspect.value = camera.aspect;
    renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 1);
    renderer.render(scene, camera);

    if (running && FIXED_T === null) raf = requestAnimationFrame(frame);
  }

  resize();
  return {
    start() { if (running) return; running = true; clock.getDelta(); raf = requestAnimationFrame(frame); },
    stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
  };
}
