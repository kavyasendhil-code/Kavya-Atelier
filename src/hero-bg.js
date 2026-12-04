// Hero backdrop: the studio's own backdrop image (teal ground, topographic lines), with a light,
// slow flow so the lines drift, and a soft push away from the cursor. No glow, no extra colour.
// Raw WebGL, no dependency. The <img> underneath stays as the fallback (no WebGL / reduced motion).

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2  uRes;
uniform vec2  uImg;
uniform float uTime;
uniform vec2  uMouse;   // 0..1, y up
uniform float uPush;    // pointer speed 0..1
uniform float uLens;    // 0..1 pointer presence

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec2 mir(vec2 u){ return 1.0 - abs(1.0 - mod(u, 2.0)); }   // mirror-wrap, never samples off the edge

void main(){
  // cover fit with a little zoom, so the warp never reveals the edge
  float sr = uRes.x / uRes.y, ir = uImg.x / uImg.y;
  vec2 uv = vUv - 0.5;
  uv *= (sr > ir) ? vec2(1.0, ir / sr) : vec2(sr / ir, 1.0);
  uv = uv / 1.12 + 0.5;

  // light, slow flow
  float t = uTime * 0.07;
  vec2 p = vUv * vec2(sr, 1.0) * 1.6;
  vec2 flow = vec2(vnoise(p + vec2(t, 0.0)) - 0.5, vnoise(p + vec2(0.0, -t) + 7.3) - 0.5);
  uv += flow * 0.016;

  // soft push away from the pointer
  vec2 mu = uMouse;
  vec2 d = (vUv - mu) * vec2(sr, 1.0);
  float r = length(d);
  float near = exp(-r * r * 9.0) * uLens;
  uv += normalize(d + 1e-4) * near * (0.008 + 0.02 * uPush);

  gl_FragColor = vec4(texture2D(uTex, mir(uv)).rgb, 1.0);
}`;

export function initHeroBg(container, imgEl, heroEl) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return false;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(sh)); return null; }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return false;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return false; }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const U = (n) => gl.getUniformLocation(prog, n);
  const uRes = U('uRes'), uImg = U('uImg'), uTime = U('uTime'), uMouse = U('uMouse'), uPush = U('uPush'), uLens = U('uLens');

  const state = { mx: 0.5, my: 0.5, tx: 0.5, ty: 0.5, push: 0, lens: 0, lensT: 0, running: false, visible: true, raf: 0, last: 0, t: 0, ready: false };

  const tex = gl.createTexture();
  function upload(img) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform2f(uImg, img.naturalWidth, img.naturalHeight);
    state.ready = true;
    container.appendChild(canvas);
    container.classList.add('gl-ready');   // hides the fallback <img>
    resize();
    start();
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(2, Math.round(container.clientWidth * dpr));
    const h = Math.max(2, Math.round(container.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
  }

  function frame(now) {
    state.raf = 0;
    if (!state.running) return;
    const dt = Math.min((now - state.last) / 1000 || 0.016, 0.05);
    state.last = now; state.t += dt;
    const ox = state.mx, oy = state.my;
    const k = 1 - Math.pow(0.001, dt);
    state.mx += (state.tx - state.mx) * k * 0.35;
    state.my += (state.ty - state.my) * k * 0.35;
    const speed = Math.hypot(state.mx - ox, state.my - oy) / Math.max(dt, 0.001);
    state.push += (Math.min(speed * 1.2, 1) - state.push) * Math.min(dt * 5, 1);
    state.lens += (state.lensT - state.lens) * Math.min(dt * 6, 1);
    gl.uniform1f(uTime, state.t);
    gl.uniform2f(uMouse, state.mx, state.my);
    gl.uniform1f(uPush, state.push);
    gl.uniform1f(uLens, state.lens);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    state.raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!state.ready || state.running || !state.visible || document.hidden) return; state.running = true; state.last = performance.now(); state.raf = requestAnimationFrame(frame); };
  const stop = () => { state.running = false; if (state.raf) cancelAnimationFrame(state.raf); state.raf = 0; };

  window.addEventListener('pointermove', (e) => {
    const r = container.getBoundingClientRect();
    state.tx = (e.clientX - r.left) / r.width;
    state.ty = 1 - (e.clientY - r.top) / r.height;
    state.lensT = 1;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { state.lensT = 0; });
  window.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') state.lensT = 0; });
  window.addEventListener('pointercancel', () => { state.lensT = 0; });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  new IntersectionObserver(([en]) => { state.visible = en.isIntersecting; state.visible ? start() : stop(); }).observe(heroEl);

  const img = new Image();
  img.onload = () => upload(img);
  img.src = imgEl.src;
  return true;
}
