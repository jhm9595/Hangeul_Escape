/* The birth of the marks, out of the very landscape the faces were found in. The human becomes the
   upright mark, the land the level one, the sky the dot: each comes apart into grains that are the
   picture's own, and the grains make the mark. Then the sun's way round is gone again, with the marks
   over the things they were: in each place the sun was stopped, the face there sounds, and the dot
   and the stroke beside it are seen to be one new mark. Shares the page's globals. */

const B_AT = { near: 0, human: 2.2, back: 5.4, land: 7.8, sky: 12.4, alone: 22, again: 23.6 };
const MOVE = 1.9, HOLD = 4.2;
const segAt = (n) => B_AT.again + 1.6 + n * (MOVE + HOLD); // when the dot sets out for the n-th place
const B_END = segAt(4) + 0.6;
const B_CUES = [[0.2, "look"], [2.4, "stand"], [5.1, "stood"], [7.8, "land"], [11.7, "landed"], [12.4, "star"], [13.2, "turn"], [20.9, "point"]];
const PIECES = { human: [1004, 672, 1046, 784] };

let b = null;
function resetBirth() { b = { t: 0, cued: -1 }; X = { T: 0, T2: 0, nf: 0, discs: 1, turn: 0, spin: 0, pole: 0, R: 99, solid: 0 }; }
let X = null; // what the picture's shader is told
resetBirth();
const bs = (a, z) => ease((b.t - a) / (z - a));

// where the marks stand in the world: the upright where the human is, the level on the ground, the dot where the sun is
const stand = () => ({ x: cx, y0: G.hz - 190 * G.k, y1: G.hz + 2 * G.k, ly: G.hz + 24 * G.k, half: G.rx * 0.92 });

// ------------------------------------------------------------------ grains
let grains = null;
const GRAIN_V = `
precision highp float;
attribute vec4 g; uniform vec2 res, C; uniform float K, T, human, size, half_, time; uniform vec4 to; uniform vec3 ink, sunC, amb;
uniform sampler2D A0, Asky, chroma, depth, platec;
varying vec4 col;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float lin(float v){ return v*v*.4; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec2 im; float a, o, on;
  if(human>.5){
    im=vec2(mix(${PIECES.human[0]}.,${PIECES.human[2]}.,g.x),mix(${PIECES.human[1]}.,${PIECES.human[3]}.,g.y));
    on=step(.4,texture2D(platec,(im-vec2(944.,640.))/vec2(160.,200.)).a); a=g.y;
    o=noise(im*.14)*.30+(1.-a)*.22;
  } else {
    im=vec2(g.x*2048.,90.+g.y*1105.); on=step(.5,texture2D(depth,im/vec2(2048.,1200.)).g); a=clamp((im.y-90.)/1110.,0.,1.);
    o=a*.58+noise(im*.045)*.13;
  }
  float tau=clamp((T-o)/.28,0.,1.), e=tau*tau*(3.-2.*tau);
  vec2 p0=(im-vec2(1024.,760.))*K+C, p1;
  if(human>.5) p1=vec2(to.x+(g.z-.5)*to.w, mix(to.y,to.z,clamp(a+(g.w-.5)*.06,0.,1.)));
  else p1=vec2(C.x+(g.x-.5)*2.*half_*(1.+.02*(g.w-.5)), to.x+(g.z-.5)*to.w);
  vec2 sw=vec2(noise(im*.02+g.zw*3.+time*.15)-.5,noise(im*.02+17.+g.wz*3.-time*.12)-.5);
  vec2 p=mix(p0,p1,e)+sw*sin(3.14159*tau)*(human>.5?70.:150.)*K;
  vec2 uv=im/vec2(2048.,1200.);
  vec3 ch=texture2D(chroma,uv).rgb/.4;
  vec3 c=pow(aces(ch*(sunC*lin(texture2D(A0,uv).r)+amb*lin(texture2D(Asky,uv).r))*1.3),vec3(1./2.2));
  c=mix(c,ink,smoothstep(.25,1.,tau));
  float al=on*smoothstep(.0,.04,tau)*(1.-.0*tau)*(1.-smoothstep(.97,1.,T));
  gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);
  gl_PointSize=size*mix(1.25,.85,e)*(human>.5?1.:mix(1.,1.25,g.w));
  if(al<.01) gl_Position=vec4(9.,9.,0.,1.);
  col=vec4(c*mix(1.,1.15,e),al);
}`;
const GRAIN_F = "precision mediump float; varying vec4 col; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(col.rgb,col.a*smoothstep(.5,.28,d)); }";
function grainStart() {
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, make(gl.VERTEX_SHADER, GRAIN_V)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, GRAIN_F));
  gl.bindAttribLocation(p, 0, "g"); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return null; }
  const grid = (nx, ny) => {
    const v = new Float32Array(nx * ny * 4);
    for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++) { v[q++] = (i + Math.random()) / nx; v[q++] = (j + Math.random()) / ny; v[q++] = Math.random(); v[q++] = Math.random(); }
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    return { buf, n: nx * ny };
  };
  const cache = {}, small = Math.min(screen.width, screen.height) < 600;
  return { p, u: (n) => (cache[n] ??= gl.getUniformLocation(p, n)), human: grid(90, 240), land: small ? grid(300, 170) : grid(560, 310) };
}
function drawGrains(which, T, view) {
  if (T <= 0 || T >= 1) return;
  grains ??= grainStart();
  if (!grains) return;
  const { p, u } = grains, set = grains[which], m = stand(), d = view.d, z = cam.z, X1 = (x) => (x * z + cam.x) * d, Y1 = (y) => (y * z + cam.y) * d, hum = which === "human";
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, set.buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  // the picture's own textures, already bound by it
  [["A0", 0], ["Asky", 8], ["chroma", 10], ["depth", 11], ["platec", 14]].forEach(([n, i]) => gl.uniform1i(u(n), i));
  gl.uniform2f(u("res"), glCanvas.width, glCanvas.height); gl.uniform2f(u("C"), X1(cx), Y1(G.hz)); gl.uniform1f(u("K"), G.k * d * z);
  gl.uniform1f(u("T"), T); gl.uniform1f(u("human"), hum ? 1 : 0); gl.uniform1f(u("time"), now % 1000); gl.uniform1f(u("half_"), m.half * z * d);
  gl.uniform1f(u("size"), (hum ? Math.max(1.5, G.k * z * 0.85) : Math.max(1.5, G.k * 3.1)) * d);
  if (hum) gl.uniform4f(u("to"), X1(m.x), Y1(m.y0), Y1(m.y1), lineW() * z * d * 0.7); else gl.uniform4f(u("to"), Y1(m.ly), 0, 0, lineW() * d * 0.7);
  gl.uniform3f(u("ink"), ...(hum ? [1, 0.56, 0.44] : [0.87, 0.65, 0.36]));
  const n = X.nf; gl.uniform3f(u("sunC"), mix(3.1, 0.2, n), mix(2.88, 0.26, n), mix(2.48, 0.42, n)); gl.uniform3f(u("amb"), mix(0.5, 0.07, n), mix(0.62, 0.1, n), mix(0.8, 0.18, n));
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.POINTS, 0, set.n);
  gl.disable(gl.BLEND);
}

// ------------------------------------------------------------------ time
function stepBirth(dt) {
  b.t += dt;
  for (const [at, name] of B_CUES) if (at > b.cued && at <= b.t) score?.play(name);
  b.cued = b.t;
  const t = b.t;
  S.stage = [3, 3, 3, 3];
  S.focus = [cx, G.hz - 30 * G.k]; S.far = 1.35;
  S.zoom = t < B_AT.back ? ease(t / 2.4) : 1 - ease((t - B_AT.back) / 2.2);
  if (t < B_AT.again) {
    S.angle = 0;
    X.T2 = clamp((t - B_AT.human) / 2.9);
    X.T = clamp((t - B_AT.land) / 4);
    X.nf = bs(B_AT.back + 0.4, B_AT.land + 0.4); X.discs = 1 - X.nf;
    const s = t - B_AT.sky; // the sky, as one unbroken motion: the stars never stop turning, and turn faster as it gathers
    X.pole = ease(s / 1.5); X.turn = ease((s - 0.8) / 4.2); X.spin = s > 0 && !calm ? 0.05 * s * s : 0;
    const k = ease((s - 3.2) / 6), big = (2 * Math.hypot(W, H)) / U;
    X.R = s < 3.2 ? 99 : big * Math.pow(dotR() / U / big, k); X.scale = s < 3.2 ? 1 : X.R / big;
    X.solid = s < 3.2 ? 0 : 1 - ease((X.R * U - dotR()) / (U * 0.07));
  } else { // the way round, once more
    X.T = X.T2 = X.nf = 0; X.discs = 1; X.pole = X.turn = X.solid = 0; X.R = 99; X.scale = 1;
    S.zoom = 0;
    let n = 0; while (n < 3 && t >= segAt(n + 1)) n++;
    const s = t - segAt(n), from = n ? PLACES[n - 1].at : 0;
    S.angle = n === 0 ? 0 : from + (PLACES[n].at - from) * ease(s / MOVE);
    b.n = t < segAt(0) ? -1 : n; b.hold = s - (n === 0 ? MOVE * 0.4 : MOVE);
    const voice = b.n < 0 ? 0 : ease(b.hold / 0.7) * (1 - ease((b.hold - HOLD + 1.0) / 0.9));
    score?.hold(b.n >= 0 ? PLACES[b.n].i : -1, voice * 0.9);
    b.voice = voice;
  }
  if (t >= B_END) { mode = "marks"; score?.hold(-1, 0); score?.play("whole"); b.done = true; }
}

// ------------------------------------------------------------------ over the picture
const glyphAt = (n, x, y, g) => { // a made mark: its stroke and its dot, n as in PLACES
  const { on, d } = MARKS[PLACES[n].i], px = d[0] * g * 0.3, py = d[1] * g * 0.3;
  return { on, line: on === 1 ? [[x - g, y - py], [x + g, y - py]] : [[x - px, y - g], [x - px, y + g]], dot: [x + px * 1.6, y + py * 1.6] };
};
const tray = (n) => { const sp = Math.min(W * 0.21, U * 0.17); return [cx + (n - 1.5) * sp, H * 0.935, sp * 0.24]; };
function drawBirth() {
  const t = b.t, m = stand();
  ctx.clearRect(0, 0, W, H);
  drawScene();
  const C = ([x, y]) => [x * cam.z + cam.x, y * cam.z + cam.y];
  if (t < B_AT.again) {
    const up = bs(4.3, 5.3), lv = bs(11.0, 11.9), dot = X.solid;
    if (up > 0) stroke([C([m.x, m.y0]), C([m.x, m.y1])], MAN, lineW() * mix(1, cam.z, 0.5), up);
    if (lv > 0) stroke([[cx - m.half, m.ly], [cx + m.half, m.ly]], EARTH, lineW(), lv);
    if (dot > 0) disc(...spot(0), dotR(), SKY, dot);
    return;
  }
  // the world comes back, dim, and bright in the places; the marks stand over the things they were
  const inn = bs(B_AT.again, B_AT.again + 1.6), hold = b.n >= 0 ? ease(b.hold / 0.8) * (1 - ease((b.hold - HOLD + 0.5) / 0.6)) : 0, end = bs(B_END - 1.2, B_END);
  veil(1 - inn * (0.34 + 0.5 * hold) * (1 - end));
  const on = b.n >= 0 ? MARKS[PLACES[b.n].i].on : 0, other = 1 - 0.86 * hold, a = 1 - end;
  stroke([[cx - m.half, m.ly], [cx + m.half, m.ly]], EARTH, lineW() * (on === 1 ? 1 + 0.25 * hold : 1), a * (on === 1 ? 1 : other));
  stroke([[m.x, m.y0], [m.x, m.y1]], MAN, lineW() * (on === 2 ? 1 + 0.25 * hold : 1), a * (on === 2 ? 1 : other));
  const [dx, dy] = spot(S.angle), dr = Math.max(dotR(), G.sunR * 0.82);
  disc(dx, dy, mix(dotR(), dr, inn) * (1 + 0.12 * hold), SKY, a);
  if (hold > 0.02) { // the stone that sounds here
    const [fx, fy] = faceAt(b.n), q = MOUTH[b.n], mx = fx + q[0] * G.k, my = fy + q[1] * G.k;
    ctx.strokeStyle = SKY; ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) { const v = (now * 0.7 + i / 3) % 1; ctx.globalAlpha = 0.55 * b.voice * Math.sin(Math.PI * v); ctx.beginPath(); ctx.arc(mx, my, (12 + 70 * v) * G.k, 0, 7); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  // and a copy of the mark it makes is kept
  for (let n = 0; n <= b.n; n++) {
    const s = n < b.n ? 9 : b.hold, fly = ease((s - 1.3) / 1.5), [sx, sy] = spot(PLACES[n].at), [tx, ty, g] = tray(n), to = glyphAt(n, tx, ty, g);
    if (s < 1.0) continue;
    const from = to.on === 1 ? [[cx - m.half, m.ly], [cx + m.half, m.ly]] : [[m.x, m.y0], [m.x, m.y1]], at = (p, q) => [mix(p[0], q[0], fly), mix(p[1], q[1], fly)];
    const al = ease((s - 1.0) / 0.3);
    stroke([at(from[0], to.line[0]), at(from[1], to.line[1])], to.on === 1 ? EARTH : MAN, lineW() * mix(1, 0.62, fly), al);
    disc(...at([sx, sy], to.dot), mix(dr, dotR() * 0.72, fly), SKY, al);
  }
}
function skipBirth() { // a touch moves on to the next part
  const stops = [B_AT.back, B_AT.land, B_AT.sky, B_AT.alone, B_AT.again, segAt(1), segAt(2), segAt(3), B_END];
  const next = stops.find((x) => x > b.t + 0.3);
  if (next === undefined) return;
  score?.hush(); b.t = b.cued = next - 0.01;
}
