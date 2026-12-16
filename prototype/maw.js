// Inside the tiger's mouth: what comes after the room of shadows.
// Breath comes up from the gullet. It has two ways out: over the roof and through the nose, or through the mouth.
// A flap at the back shuts the way to the nose; the lips are shut; the tongue, sent up by an arrow, shuts the front.
// Breath that finds the nose hums. Breath that finds no way gathers, and bursts what holds it: softly, or hard.
// Lips: hum, burst, hard burst. Tongue-tip: hum, burst, hard burst; and curled, it lets the breath by and trembles.
// Drawn dot by dot into the same small picture as the room (384 x 216), with the same colours.
const W = 384, H = 216, cv = document.getElementById("c"), ctx = cv.getContext("2d"), img = ctx.createImageData(W, H), out = new Uint32Array(img.data.buffer);
const C = (h) => { const n = parseInt(h.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const rgb = (r, g, b) => (0xff000000 | (Math.min(255, b) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)) >>> 0;
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const h2 = (x, y) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// ------------------------------------------------------------------ dots
let dst = out;
const dot = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) dst[y * W + x] = c; };
const rect = (x, y, w, h, c) => { for (let j = Math.max(0, y | 0); j < Math.min(H, (y + h) | 0); j++) for (let i = Math.max(0, x | 0); i < Math.min(W, (x + w) | 0); i++) dst[j * W + i] = c; };
const disc = (cx, cy, r, c) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) dot(x, y, c); };
const tint = (i, col, a) => { const c = out[i]; out[i] = (0xff000000 | mix((c >> 16) & 255, (col >> 16) & 255, a) << 16 | mix((c >> 8) & 255, (col >> 8) & 255, a) << 8 | mix(c & 255, col & 255, a)) >>> 0; };

const P = { wall: ["#3a2640", "#432c48", "#4b3350", "#3f2944"].map(C), mortar: C("#21152a"), flesh: C("#170e1c"), nose: C("#0d0812"), rim: C("#8a5a70"), floor: C("#4a2f48"), floorTop: C("#8a5a70"), floorDark: C("#2a1a30"), cut: C("#2a1a33"), cutRim: C("#5a3c5e"),
  outside: C("#d0803c"), outside2: C("#ffb04a"), tooth: C("#e8e4d4"), tooth2: C("#b9b5a6"), tongue: C("#c8434a"), tongue2: C("#e8747a"), tongue3: C("#8a2a3a"),
  stone: C("#9aa6ae"), stoneMid: C("#73808c"), stoneDark: C("#4b5564"), stoneLine: C("#2b3242"),
  gold: C("#e8c070"), gold2: C("#a8803a"), iron: C("#7c8794"), ironEdge: C("#525c6b"), ironDark: C("#2b3242"),
  wood: C("#6b4a34"), wood2: C("#8a6444"), woodDark: C("#3d2a22"), fog: C("#d8c0d0"),
  hat: C("#7a5230"), hat2: C("#57391f"), skin: C("#f0c090"), shirt: C("#6f8f5a"), shirt2: C("#4f6b44"), pants: C("#6b5a44"), boot: C("#3a2a20"), pack: C("#9a6a3a"),
  cyan: C("#7ff4ff"), cyan2: C("#2fc4d8"), flame: C("#ffd45a"), flame2: C("#ff8a30"), black: C("#07060c"), white: C("#fff4dc") };

// ------------------------------------------------------------------ the mouth, drawn once
const FLOOR = 176, PITX = [286, 322], LIPY = 140, CHAIN = { x: 216, y: 128 }, BOW = 150, MINX = 84, MAXX = 246, NOSE = [34, 46], SHAFT = [252, 266], HINGE = [252, 96], WHEEL = [130, 40];
const pal = (x) => 104 - 40 * Math.sin((Math.PI * clamp(x - 40, 0, 230)) / 230) ** 0.8; // the roof: low behind the teeth, high in the middle, low again at the back
const RIDGE = [66, Math.round(pal(66)) + 4], BACK = [92, Math.round(pal(92)) + 4]; // where the tongue-tip may be sent: the ridge behind the teeth, and a little behind that
const bg = new Uint32Array(W * H);
{
  dst = bg;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const top = pal(x); let c = P.flesh;
    if (y >= FLOOR) { const d = y - FLOOR, n = h2(x, y); c = x >= PITX[0] && x < PITX[1] ? P.black : d < 1 ? P.floorTop : d < 3 ? P.floor : d < 12 + n * 6 ? P.floorDark : P.flesh; }
    else if ((y >= NOSE[0] && y < NOSE[1] && x < SHAFT[1]) || (x >= SHAFT[0] && x < SHAFT[1] && y >= NOSE[0] && y <= top + 1)) c = (x + y * 3) % 23 === 0 ? P.flesh : P.nose; // the way through the nose
    else if (x < 12 || x >= 334) c = P.flesh;
    else if (y < top) c = y > top - 1.6 ? P.rim : y > top - 4 - 2 * Math.max(0, Math.sin(x * 0.39)) ? P.floor : P.flesh;
    else if (x < 32) c = (x + y) % 7 === 0 ? P.outside2 : P.outside; // the room outside, behind the lips
    else { const row = Math.floor(y / 11), off = (row % 2) * 9; c = y % 11 === 0 || (x + off) % 18 === 0 ? P.mortar : P.wall[Math.floor(h2(Math.floor((x + off) / 18), row) * 4)]; if (c !== P.mortar && h2(x, y) < 0.04) c = P.wall[3]; }
    dot(x, y, c);
  }
  for (let x = 0; x < SHAFT[1]; x++) { dot(x, NOSE[0] - 1, P.floor); if (x < SHAFT[0]) dot(x, NOSE[1], P.floor); } for (let y = NOSE[0]; y < 96; y++) { dot(SHAFT[1], y, P.floor); if (y >= NOSE[1]) dot(SHAFT[0] - 1, y, P.floor); }
  for (let y = 0; y < FLOOR; y++) if (bg[y * W + 333] !== P.flesh) dot(333, y, P.rim);
  rect(PITX[0] - 1, FLOOR, 1, 9, P.floorTop); rect(PITX[1], FLOOR, 1, 9, P.floorTop);
  for (const [cx, dir] of [[38, 1], [46, 1], [40, -1], [48, -1]]) for (let j = 0; j < 22; j++) { const w = 3.6 * (1 - (j / 22) ** 1.4), y = dir > 0 ? Math.floor(pal(cx)) + j : FLOOR - 1 - j; rect(Math.round(cx - w), y, Math.max(1, Math.round(w * 2)), 1, P.tooth); if (w > 1.2) dot(Math.round(cx + w) - 1, y, P.tooth2); } // teeth
  for (const [x, y] of [RIDGE, BACK]) { disc(x, y, 3.8, P.ironDark); disc(x, y, 2.5, P.gold2); dot(x - 1, y - 1, P.gold); } // two bosses in the roof
  for (let y = Math.floor(pal(CHAIN.x)); y < 90; y++) dot(CHAIN.x, y, (y & 3) < 2 ? P.ironEdge : P.ironDark);
  dst = out;
}
const AMB = new Float32Array(W * H), LW = new Float32Array(W * H), LT = new Float32Array(W * H); // light: some of its own, some from the gullet, some through the lips
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const b = ((x & 1) * 2 + (y & 1) * 3) % 4 / 4, i = y * W + x, q = (v) => Math.floor(clamp(v, 0, 1) * 9 + b * 0.9) / 9; AMB[i] = 0.46 + 0.2 * q(1.2 - Math.hypot((x - 170) / 210, (y - 120) / 120)); LW[i] = q(1 / (1 + (Math.hypot(x - 304, y - 180) / 44) ** 2)); LT[i] = x < 32 ? 0.8 : q(clamp(1 - (x - 30) / 170, 0, 1) ** 2 * 0.6); }

// ------------------------------------------------------------------ breath, flap, lips, tongue
const man = { x: 100, y: 96, dir: 1, to: null, act: null, step: 0, state: "fall", busy: 0, aim: 0, bow: false, atChain: false, blown: false };
let clock = 0, intro = 0, level = 0, pull = 0, wind = 0, heldChain = null, velum = 0, shut = false, press = 0, burst = 0, burstS = 0, burstKind = "", noseT = 0, flowT = 0, lip = 0, spin = 0, mode = "none", gape = 0, fin = 0, done = false, flash = 0, fade = 0, leaving = 0, stopped = false, keyDir = 0, heldGround = false, stuck = null;
const flights = [], fallen = [], motes = [];
const line = (q, n = 56) => { const d = [0]; for (let k = 0; k + 1 < q.length; k++) d.push(d[k] + Math.hypot(q[k + 1][0] - q[k][0], q[k + 1][1] - q[k][1])); const o = []; for (let j = 0; j < n; j++) { const s = (d[d.length - 1] * j) / (n - 1); let k = 0; while (k + 2 < q.length && d[k + 1] < s) k++; const t = (s - d[k]) / (d[k + 1] - d[k] || 1); o.push([mix(q[k][0], q[k + 1][0], t), mix(q[k][1], q[k + 1][1], t)]); } return o; };
const along = (q, u) => { const p = line(q, 24), s = clamp(u, 0, 1) * 23, k = Math.min(22, Math.floor(s)); return [mix(p[k][0], p[k + 1][0], s - k), mix(p[k][1], p[k + 1][1], s - k)]; };
const YF = 171, ROOT = 206, SHAPE = { // the tongue: lying; its tip on the ridge; curled back to the roof
  rest: line([[ROOT, YF], [74, YF]]), seal: line([[ROOT, YF], [RIDGE[0], YF], [RIDGE[0], RIDGE[1] + 5]]), curl: line([[ROOT, YF], [70, YF], [70, 124], [BACK[0], 124], [BACK[0], BACK[1] + 5]]) };
const tongue = { from: "rest", to: "rest", t: 1 };
const ease = (t) => t * t * (3 - 2 * t);
function tonguePts() { const a = SHAPE[tongue.from], b = SHAPE[tongue.to], e = ease(tongue.t), drop = burst > 0 && burstKind === "tip" ? 0.5 * Math.sin((Math.PI * (0.6 - burst)) / 0.6) : 0, shake = mode === "flow" && tongue.t >= 1; return a.map((p, k) => { let x = mix(p[0], b[k][0], e), y = mix(p[1], b[k][1], e); if (drop) { x = mix(x, SHAPE.rest[k][0], drop); y = mix(y, SHAPE.rest[k][1], drop); } if (shake && k > 40) x += 2.2 * Math.sin(clock * 46) * ((k - 40) / 15); return [x, y]; }); }
function send(to) { if (tongue.to === to) return; tongue.from = tongue.t >= 1 ? tongue.to : tongue.from; tongue.to = to; tongue.t = 0; if (to === "rest" && stuck) { fallen.push({ x: stuck[0], y: stuck[1], v: 0 }); stuck = null; } tick(to === "rest" ? 150 : 320, 0.12, 0.05, "sawtooth"); }
const set = () => tongue.t >= 1, steady = () => level > 0 && Math.abs(wind - level / 2) < 0.04;
const bar = (x0, y0, x1, y1) => (y0 === y1 ? ["bar", Math.min(x0, x1) - 3, y0 - 3, Math.abs(x1 - x0) + 6, 6] : ["bar", x0 - 3, Math.min(y0, y1) - 3, 6, Math.abs(y1 - y0) + 6]);
const RING = [13, LIPY - 9, 18], ringBars = (up, wide) => { const [x, y, s] = RING; return [["bar", x - wide, y, s + 2 * wide, 2], ["bar", x - wide, y + s - 2, s + 2 * wide, 2], ["bar", x, y - up, 2, s + up], ["bar", x + s - 2, y - up, 2, s + up]]; };
const TY = RIDGE[1] + 5, TIP = [bar(ROOT, YF, RIDGE[0], YF), bar(RIDGE[0], YF, RIDGE[0], TY)], ROOF = bar(RIDGE[0], TY, ROOT, TY), JET = bar(RIDGE[0], 132, ROOT - 16, 132);
const seg = (...lines) => (x, y, c) => { for (const q of lines) for (let k = 0; k + 1 < q.length; k++) { const [a, b] = [q[k], q[k + 1]], n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) || 1; for (let j = 0; j <= n; j++) rect(x + Math.round(mix(a[0], b[0], j / n)), y + Math.round(mix(a[1], b[1], j / n)), 2, 2, c); } };
const MARKS = [ // each: its sound, when the mouth makes it, what of the mouth shows it, and how it is cut in the wall
  { name: "m", is: () => (mode === "nose" && tongue.to === "rest" && set() && noseT > 0.6 ? ringBars(0, 0) : null), glyph: seg([[3, 3], [10, 3], [10, 9], [3, 9], [3, 3]]), gx: 122, gy: 90 },
  { name: "b", is: () => (burst > 0 && burstKind === "lips" && burstS === 1 ? ringBars(8, 0) : null), glyph: seg([[3, 2], [3, 10], [10, 10], [10, 2]], [[3, 6], [10, 6]]), gx: 142, gy: 90 },
  { name: "p", is: () => (burst > 0 && burstKind === "lips" && burstS === 2 ? ringBars(0, 8) : null), glyph: seg([[2, 3], [11, 3]], [[2, 10], [11, 10]], [[5, 3], [5, 10]], [[8, 3], [8, 10]]), gx: 162, gy: 90 },
  { name: "n", is: () => (mode === "nose" && tongue.to === "seal" && set() && noseT > 0.6 ? TIP : null), glyph: seg([[3, 2], [3, 9], [11, 9]]), gx: 122, gy: 112 },
  { name: "d", is: () => (burst > 0 && burstKind === "tip" && burstS === 1 ? [...TIP, ROOF] : null), glyph: seg([[11, 3], [3, 3], [3, 10], [11, 10]]), gx: 142, gy: 112 },
  { name: "t", is: () => (burst > 0 && burstKind === "tip" && burstS === 2 ? [...TIP, ROOF, JET] : null), glyph: seg([[11, 2], [3, 2], [3, 10], [11, 10]], [[3, 6], [10, 6]]), gx: 162, gy: 112 },
  { name: "r", is: () => (mode === "flow" && flowT > 0.6 ? [bar(ROOT, YF, 70, YF), bar(70, YF, 70, 124), bar(70, 124, BACK[0], 124), bar(BACK[0], 124, BACK[0], BACK[1] + 5), bar(BACK[0], BACK[1] + 2, 70, BACK[1] + 2)] : null), glyph: seg([[2, 2], [10, 2], [10, 6], [2, 6], [2, 10], [11, 10]]), gx: 182, gy: 112 },
].map((m) => ({ ...m, lit: false, was: false, sound: new Audio("maw/say/" + m.name + ".m4a") }));
const OLD = [seg([[2, 8], [5, 3], [8, 8], [11, 3]]), seg([[7, 2], [11, 10], [2, 10], [7, 2]]), seg([[3, 3], [9, 9]], [[9, 3], [3, 9]]), seg([[6, 2], [10, 6], [6, 10], [2, 6], [6, 2]])];
{ // cut faintly in the wall, in two rows: what the lips make, and what the tongue-tip makes
  const stone = new Set(P.wall), cells = MARKS.map((m) => [m.gx, m.gy, m.glyph]); [[236, 120], [108, 146], [184, 72], [270, 140]].forEach((q, k) => cells.push([q[0], q[1], OLD[k]]));
  for (const [gx, gy, draw] of cells) { const was = bg.slice(); dst = bg; draw(gx, gy, P.cut); for (let y = gy - 1; y < gy + 15; y++) for (let x = gx - 1; x < gx + 16; x++) { const q = y * W + x; if (bg[q] !== P.cut || was[q] === P.cut) continue; if (!stone.has(was[q]) || rnd() < 0.14) { bg[q] = was[q]; continue; } if (stone.has(was[q + W]) && bg[q + W] !== P.cut && rnd() < 0.5) bg[q + W] = P.cutRim; } }
  dst = out;
}
const SOCK = MARKS.map((m, k) => [112 + k * 16, 187]);

// ------------------------------------------------------------------ the one who walks
function go(x, act) { if (man.state === "fall" || man.blown || man.busy > 0) return; man.to = clamp(x, MINX, MAXX); man.act = act || null; man.atChain = false; }
function walk(dt) {
  man.step += dt; if (man.aim > 0) man.aim -= dt;
  if (man.state === "fall") { intro += dt; const t = Math.min(1, intro / 0.7); man.x = 100 + 26 * t; man.y = 100 + (FLOOR - 100) * t * t; if (t >= 1) { man.state = "idle"; man.y = FLOOR; flash = 0.3; tick(70, 0.3, 0.1, "sawtooth"); } return; }
  if (man.blown) { man.x -= (140 + 520 * (fin - 1.9)) * dt; man.y -= 30 * dt; return; }
  if (man.busy > 0) { man.busy -= dt; return; }
  if (keyDir) { man.to = null; man.act = null; man.atChain = false; man.dir = keyDir; man.x = clamp(man.x + keyDir * 72 * dt, MINX, MAXX); man.state = "run"; return; }
  if (man.to === null) { man.state = man.atChain && (heldChain || pull > level / 2 + 0.02) ? "pull" : "idle"; return; }
  const dx = man.to - man.x, v = 72 * dt; if (Math.abs(dx) > 0.3) man.dir = Math.sign(dx); man.state = "run";
  if (Math.abs(dx) <= v) { man.x = man.to; man.to = null; man.state = "idle"; const a = man.act; man.act = null; if (a) a(); } else man.x += Math.sign(dx) * v;
}
function drawMan() {
  if (man.x < -12) return;
  const x = Math.round(man.x), d = man.dir, f = Math.floor(man.step * 9) % 2, y = Math.round(man.y), r = (dx, dy, w, h, c) => rect(d > 0 ? x + dx : x - dx - w + 1, y + dy, w, h, c);
  if (man.state === "fall" || man.blown) { const u = man.blown && Math.floor(man.step * 6) % 2 ? -3 : 0; r(-9, -3 + u, 2, 3, P.boot); r(-7, -4 + u, 5, 3, P.pants); r(-2, -4, 6, 3, P.shirt); r(-2, -1, 5, 2, P.pack); r(4, -4 - u, 3, 3, P.skin); r(7, -5 - u, 2, 4, P.hat); r(5, -5 - u, 2, 1, P.hat2); return; }
  const run = man.state === "run", l = run ? f : 0, aim = man.aim > 0, pl = man.state === "pull";
  r(-2, -5 + l, 2, 5 - l, P.pants); r(1, -5 + (1 - l) * (run ? 1 : 0), 2, 5 - (1 - l) * (run ? 1 : 0), P.pants); r(-2, -1, 2, 1, P.boot); r(1, -1, 2, 1, P.boot);
  r(-3, -11, 6, 6, P.shirt); r(-3, -7, 6, 1, P.shirt2); r(-5, -11, 2, 5, P.pack); if (man.bow) { r(-6, -15, 1, 6, P.wood2); r(-7, -16, 1, 2, P.white); } // the quiver on his back
  r(-2, -14, 5, 3, P.skin); r(2, -13, 1, 1, P.black); r(-4, -15, 9, 1, P.hat2); r(-2, -17, 5, 2, P.hat); r(-2, -16, 5, 1, P.hat2);
  if (pl) { r(3, -15, 1, 5, P.skin); r(4, -16, 2, 1, P.skin); }
  else if (aim) { r(3, -11, 4, 1, P.skin); r(7, -16, 1, 11, P.wood2); r(8, -14, 1, 7, P.wood2); r(6, -16, 1, 1, P.wood); r(6, -6, 1, 1, P.wood); r(4, -15, 1, 9, P.white); }
  else { r(3, -10 + (run ? f : 0), 1, 4, P.skin); if (man.bow) { r(4, -13, 1, 9, P.wood2); r(5, -11, 1, 5, P.wood2); } }
}

let audio = null; const wake = () => { if (!audio) try { audio = new AudioContext(); hum(); } catch {} };
function hum() { // a low sound under everything, very quiet: the breath of the thing
  const all = audio.createGain(); all.gain.value = 0; all.connect(audio.destination); all.gain.setTargetAtTime(0.026, audio.currentTime, 3);
  for (const [f, v] of [[49, 0.6], [73.4, 0.4], [98, 0.25]]) { const o = audio.createOscillator(), g = audio.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.value = v; o.connect(g).connect(all); o.start(); }
  const l = audio.createOscillator(), lg = audio.createGain(); l.frequency.value = 0.16; lg.gain.value = 0.014; l.connect(lg).connect(all.gain); l.start();
}
function tick(f = 620, len = 0.03, vol = 0.05, type = "square") { if (!audio) return; const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.0005, audio.currentTime + len); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + len); }

// ------------------------------------------------------------------ arrows
function shoot(x, y) {
  if (!man.bow || man.busy > 0 || man.state === "fall" || done) return false;
  for (const s of [RIDGE, BACK]) if (Math.hypot(x - s[0], y - s[1]) < 12) [x, y] = s;
  man.to = null; man.act = null; man.atChain = false; man.dir = x >= man.x ? 1 : -1; man.aim = 0.4; man.state = "idle";
  flights.push({ x: man.x + man.dir * 6, y: man.y - 11, tx: x, ty: y }); tick(900, 0.05, 0.04, "triangle"); return true;
}
const onFlap = (x, y) => x > HINGE[0] - 9 && x < SHAFT[1] + 8 && y > HINGE[1] - 10 && y < HINGE[1] + 26;
function land(a) { // where an arrow strikes decides what it does
  const hit = (s) => Math.hypot(a.tx - s[0], a.ty - s[1]) < 5;
  if (hit(RIDGE) || hit(BACK)) { if (stuck) fallen.push({ x: stuck[0], y: stuck[1], v: 0 }); stuck = hit(RIDGE) ? RIDGE : BACK; tick(240, 0.05, 0.07, "square"); send(stuck === RIDGE ? "seal" : "curl"); return; } // the tongue goes after it
  if (onFlap(a.tx, a.ty)) { shut = !shut; tick(shut ? 200 : 260, 0.1, 0.07, "square"); fallen.push({ x: a.tx, y: a.ty, v: 0 }); return; } // the flap is knocked up, or knocked down
  tick(180, 0.04, 0.04, "square"); fallen.push({ x: a.tx, y: a.ty, v: 0, wait: 0.7 });
}
function drawTongue() {
  const path = tonguePts();
  for (let j = 0; j <= 12; j++) disc(ROOT + j, YF + j * 0.6, 4.4, P.tongue3); // its root, going down into the floor
  for (const [x, y] of path) disc(x, y, 4.2, P.tongue3); for (const [x, y] of path) disc(x - 0.4, y - 0.8, 3.4, P.tongue); for (let k = 0; k < path.length; k += 2) disc(path[k][0] - 0.8, path[k][1] - 1.6, 1.3, P.tongue2);
}
function arrow(x, y, flying, vx, vy) {
  if (flying) { const n = Math.hypot(vx, vy) || 1; for (let j = 0; j < 8; j++) dot(Math.round(x - (vx / n) * j), Math.round(y - (vy / n) * j), j === 0 ? P.iron : j > 5 ? P.white : P.wood2); return; }
  for (let j = 0; j < 6; j++) dot(x + j, y + Math.round(j * 0.9), j > 3 ? P.white : P.wood2); dot(x, y, P.iron); dot(x + 5, y + 3, P.white);
}
const WAY = { up: [[304, 206], [304, 150]], nose: [[304, 150], [284, 118], [259, 102], [259, 42], [200, 40], [100, 40], [0, 40]], mouth: [[304, 150], [250, 140], [150, 128], [96, 108], [60, 126], [20, 140], [0, 140]] };

// ------------------------------------------------------------------ one moment
function frame(dt) {
  if (stopped) return; clock += dt;
  walk(dt);
  if (!heldChain || !man.atChain) pull += clamp(level / 2 - pull, -3 * dt, 3 * dt);
  { const to = done && fin > 0.6 ? 1.4 : level / 2; wind += clamp(to - wind, -0.9 * dt, 0.9 * dt); if (wind > 0.05 && Math.floor(clock * (3 + wind * 9)) !== Math.floor((clock - dt) * (3 + wind * 9))) tick(90 + 60 * wind + Math.random() * 40, 0.09, 0.01 + 0.014 * wind, "sawtooth"); }
  velum += clamp((shut ? 1 : 0) - velum, -5 * dt, 5 * dt); if (tongue.t < 1) tongue.t = Math.min(1, tongue.t + dt * 2.6);
  for (let k = flights.length - 1; k >= 0; k--) { const a = flights[k], dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy), v = 460 * dt; a.vx = dx; a.vy = dy; if (d <= v) { flights.splice(k, 1); land(a); } else { a.x += (dx / d) * v; a.y += (dy / d) * v; } }
  for (let k = fallen.length - 1; k >= 0; k--) { const a = fallen[k]; if (a.wait > 0) { a.wait -= dt; continue; } a.v += 500 * dt; a.y += a.v * dt; if (a.y > FLOOR - 1) fallen.splice(k, 1); }
  // where the breath can go
  mode = done || !steady() || !set() ? "none" : velum < 0.05 ? "nose" : velum < 0.95 ? "none" : tongue.to === "rest" ? "lips" : tongue.to === "seal" ? "tip" : "flow";
  noseT = mode === "nose" ? noseT + dt : 0; flowT = mode === "flow" ? flowT + dt : 0;
  if (burst > 0) burst -= dt;
  else if (mode === "lips" || mode === "tip") { press += dt * (0.5 + 0.2 * level); if (press >= 1) { press = 0; burst = 0.6; burstS = level; burstKind = mode; flash = 0.25 * level; tick(level === 2 ? 90 : 140, level === 2 ? 0.35 : 0.16, 0.06 * level, "sawtooth"); tick(1800, 0.03, 0.02 * level, "square"); } }
  else press = Math.max(0, press - dt * 1.5);
  spin += (mode === "nose" ? 16 : 0) * wind * dt; if (mode === "nose" && Math.floor(clock * 14) !== Math.floor((clock - dt) * 14)) tick(196, 0.08, 0.012, "sine");
  { const to = gape * 34 + (burst > 0 && burstKind === "lips" ? (burstS === 2 ? 13 : 5) : burst > 0 ? 3 : mode === "flow" ? 2.5 + Math.sin(clock * 30) : 0); lip += clamp(to - lip, -60 * dt, 160 * dt); }
  if (done) { // the lips part, the breath comes all at once, and he is blown out
    const b4 = fin; fin += dt; if (fin > 0.6) { const g = gape; gape = Math.min(1, gape + dt * 0.55); if (Math.floor(g * 20) !== Math.floor(gape * 20)) tick(80 + Math.random() * 30, 0.07, 0.06, "sawtooth"); }
    if (b4 < 1.9 && fin >= 1.9) { man.blown = true; man.to = null; tick(160, 0.8, 0.1, "sawtooth"); } leaving = clamp((fin - 2.5) / 1.6, 0, 1);
  }

  dst = out; out.set(bg);
  { const g = 0.5 + 0.5 * Math.sin(clock * 1.3); for (let y = FLOOR + 5; y < H; y++) for (let x = PITX[0]; x < PITX[1]; x++) if (h2(x, y + Math.floor(clock * (4 + wind * 20))) < ((y - FLOOR - 5) / 60) * (0.6 + g * 0.4 + wind)) dot(x, y, y > 205 ? P.flame2 : P.tongue3); } // a glow far down
  for (const [x, y] of SOCK) rect(x - 1, y - 1, 3, 3, P.stoneLine);
  { const a = spin, [x, y] = WHEEL; for (let k = 0; k < 4; k++) for (let j = 1; j <= 4; j++) dot(Math.round(x + Math.cos(a + k * Math.PI / 2) * j), Math.round(y + Math.sin(a + k * Math.PI / 2) * j), k & 1 ? P.gold : P.gold2); dot(x, y, P.iron); } // a small wheel in the nose, that turns when breath passes
  { const y1 = Math.round(CHAIN.y + pull * 18); for (let y = 90; y < y1; y++) dot(CHAIN.x, y, ((y - y1) & 3) < 2 ? P.ironEdge : P.ironDark); for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const d = Math.hypot(i - 3, j - 3); if (d > 1.7 && d <= 3.4) dot(CHAIN.x - 3 + i, y1 + j, i + j < 5 ? P.iron : P.ironEdge); } }
  { const a = (1 - velum) * Math.PI / 2; for (let j = 0; j <= 17; j++) { const x = HINGE[0] + Math.cos(a) * j, y = HINGE[1] + Math.sin(a) * j; disc(x, y, j > 12 ? 2.8 : 1.9, P.tongue3); } for (let j = 0; j <= 17; j++) disc(HINGE[0] + Math.cos(a) * j - 0.3, HINGE[1] + Math.sin(a) * j - 0.4, j > 12 ? 2 : 1.2, P.tongue); } // the flap: hanging, the nose is open; raised, it is shut
  if (stuck) arrow(stuck[0], stuck[1]); for (const a of fallen) arrow(Math.round(a.x), Math.round(a.y));
  drawTongue();
  if (!man.bow) { for (let j = 0; j < 13; j++) dot(BOW - 6 + j, FLOOR - 1 - Math.round(4 * Math.sin((j / 12) * Math.PI)), P.wood2); rect(BOW - 6, FLOOR - 1, 13, 1, P.white); rect(BOW + 10, FLOOR - 3, 8, 3, P.wood); rect(BOW + 18, FLOOR - 3, 2, 1, P.white); rect(BOW + 18, FLOOR - 1, 2, 1, P.white); }
  drawMan();
  for (const a of flights) arrow(a.x, a.y, true, a.vx, a.vy);
  // the lips: two stones that meet, with a square cut across them
  { const g = Math.round(lip), top = Math.floor(pal(20)), [rx, ry, rs] = RING;
    for (const d of [-1, 1]) { const y0 = d < 0 ? top - g : LIPY + g, y1 = d < 0 ? LIPY - g : FLOOR + g; for (let y = Math.max(top, y0); y < Math.min(FLOOR, y1); y++) for (let x = 12; x < 32; x++) { const yy = y - d * g, ring = (x >= rx && x < rx + rs && yy >= ry && yy < ry + rs) && (x < rx + 2 || x >= rx + rs - 2 || yy < ry + 2 || yy >= ry + rs - 2); dot(x, y, ring ? P.stoneLine : x === 31 ? P.stoneDark : yy === LIPY - 1 || yy === LIPY ? P.stoneDark : (x + (yy >> 3)) % 9 === 0 ? P.stoneMid : P.stone); } } }
  // light
  const fl = 0.9 + 0.1 * Math.sin(clock * 1.3), tk = 0.15 + lip * 0.09, fd = fade;
  for (let i = 0; i < W * H; i++) { const c = out[i], a = AMB[i], w = LW[i] * fl, t = LT[i] * tk; out[i] = rgb((c & 255) * (a + 0.8 * w + 0.8 * t) * fd, ((c >> 8) & 255) * (a * 0.92 + 0.45 * w + 0.55 * t) * fd, ((c >> 16) & 255) * (a * 1.05 + 0.3 * w + 0.4 * t) * fd); }
  // the breath, which is seen: rising; then through the nose, or by the mouth, or gathering where it is held
  if (wind > 0.03) {
    const n = Math.round(16 + 40 * Math.min(1, wind)), v = 0.5 + wind * 1.1, puff = (p, a) => { const x = Math.round(p[0]), y = Math.round(p[1]); if (x < 0 || x >= W || y < 1 || y >= H - 1) return; a = Math.min(0.9, a * 1.5); tint(y * W + x, P.fog, a); tint(y * W + x + 1, P.fog, a); tint((y - 1) * W + x, P.fog, a * 0.6); tint((y + 1) * W + x + 1, P.fog, a * 0.6); };
    for (let k = 0; k < n; k++) { const u = (clock * v + k / n) % 1, p = along(WAY.up, u); puff([p[0] - 14 + ((k * 7.3) % 28), p[1]], 0.4); }
    const route = mode === "nose" || (mode === "none" && velum < 0.5) ? WAY.nose : mode === "flow" ? WAY.mouth : null;
    if (route) for (let k = 0; k < n; k++) { const u = (clock * v * 0.5 + k / n) % 1, p = along(route, u); puff([p[0] + 2 * Math.sin(k * 5 + clock * 6), p[1] + ((k * 3.7) % 7) - 3], 0.5); }
    else { const x0 = tongue.to === "rest" ? 52 : RIDGE[0] + 8, dens = 0.25 + 0.75 * press; for (let k = 0; k < 260 * dens; k++) { const x = x0 + h2(k, 7) * (300 - x0), yT = pal(x) + 4, y = yT + h2(k, 9) * (164 - yT), ph = clock * (1 + h2(k, 3)) + k; puff([x + 5 * Math.sin(ph), y + 3 * Math.cos(ph * 1.3)], 0.22 + 0.3 * press); } } // held: it thickens
    if (burst > 0) { const hard = burstS === 2, m = hard ? 34 : 14, t = 1 - burst / 0.6; for (let k = 0; k < m; k++) { const x1 = burstKind === "lips" ? 60 : 150, x = x1 - (x1 + 20) * ((t * 1.6 + h2(k, 1)) % 1), y = (burstKind === "tip" && x > 50 ? 116 : LIPY) + (h2(k, 2) - 0.5) * (hard ? 18 : 7); for (let j = 0; j < (hard ? 9 : 4); j++) puff([x + j, y], 0.7); } }
  }
  if (!man.bow && man.state !== "fall") { const t = (clock * 0.7) % 1; if (t < 0.25) { const x = BOW, y = FLOOR - 8 - Math.round(t * 12); dot(x, y, P.cyan); if (t < 0.12) { dot(x - 1, y, P.cyan2); dot(x + 1, y, P.cyan2); dot(x, y - 1, P.cyan2); dot(x, y + 1, P.cyan2); } } }
  MARKS.forEach((m, k) => {
    const sh = m.is(), px = []; m.shown = sh ? (m.shown || 0) + dt : 0; if (sh && m.shown < 3) for (const s of sh) for (let y = Math.round(s[2]); y < Math.round(s[2]) + s[4]; y++) for (let x = Math.round(s[1]); x < Math.round(s[1]) + s[3]; x++) px.push([x, y, x === Math.round(s[1]) || y === Math.round(s[2]) || x === Math.round(s[1]) + s[3] - 1 || y === Math.round(s[2]) + s[4] - 1]);
    const p = 0.5 + 0.5 * Math.sin(clock * 8); for (const [x, y, edge] of px) dot(x, y, edge || ((x + y + Math.floor(clock * 6)) % 3 === 0 && p > 0.3) ? P.cyan : P.cyan2);
    if (sh && !m.was) { m.sound.currentTime = 0; m.sound.play().catch(() => {}); flash = 0.5; if (!m.lit && !m.flying) { m.flying = true; for (let j = 0; j < 36 && px.length; j++) { const q = px[Math.floor(Math.random() * px.length)]; motes.push({ x: q[0], y: q[1], t: -j * 0.02, m }); } } } m.was = !!sh;
    if (m.lit) { m.glyph(m.gx, m.gy, P.cyan2); const [x, y] = SOCK[k]; rect(x - 2, y - 1, 3, 3, P.cyan2); dot(x - 1, y, P.cyan); if (Math.sin(clock * 2 + m.gx) > 0) for (let yy = m.gy; yy < m.gy + 7; yy++) for (let xx = m.gx; xx < m.gx + 15; xx++) if (out[yy * W + xx] === P.cyan2) out[yy * W + xx] = P.cyan; }
  });
  for (let k = motes.length - 1; k >= 0; k--) { const o = motes[k]; o.t += dt; if (o.t < 0) continue; const t = Math.min(1, o.t), e = t * t * (3 - 2 * t), x = mix(o.x, o.m.gx + 7, e) + 10 * Math.sin(t * Math.PI) * Math.sin(k), y = mix(o.y, o.m.gy + 6, e) - 16 * Math.sin(t * Math.PI); dot(Math.round(x), Math.round(y), k % 3 ? P.cyan : P.cyan2); if (t >= 1) { if (!o.m.lit) { o.m.lit = true; tick(880, 0.25, 0.06, "sine"); } motes.splice(k, 1); } }
  if (flash > 0) { for (let i = 0; i < W * H; i++) if (((i + ((i / W) | 0)) & 3) === 0) { const c = out[i]; out[i] = rgb(mix(c & 255, 127, flash * 0.35), mix((c >> 8) & 255, 244, flash * 0.35), mix((c >> 16) & 255, 255, flash * 0.35)); } flash = Math.max(0, flash - dt * 1.5); }
  if (!done && MARKS.every((m) => m.lit) && !motes.length) { done = true; tick(110, 1.2, 0.08, "sawtooth"); }
  if (leaving > 0) for (let i = 0; i < W * H; i++) { const c = out[i]; out[i] = rgb(mix(c & 255, 255, leaving), mix((c >> 8) & 255, 244, leaving), mix((c >> 16) & 255, 220, leaving)); }
  fade = Math.min(1, fade + dt * 0.7);
  ctx.putImageData(img, 0, 0);
  if (leaving >= 1) { stopped = true; if (window.leaveMaw) window.leaveMaw(); }
}
let last = performance.now();
(function loop(t) { if (stopped) return; const dt = Math.min(0.04, Math.max(0, (t - last) / 1000) || 0); last = t; frame(dt); requestAnimationFrame(loop); })(last);
let turned = false, zoom = 1; // on an upright phone the picture lies on its side, so that it is still large
const size = () => { turned = innerHeight > innerWidth * 1.15; const a = turned ? innerHeight : innerWidth, b = turned ? innerWidth : innerHeight, k = Math.min(a / W, b / H), d = Math.max(2, devicePixelRatio || 1); zoom = Math.max(1, Math.floor(k * d)) / d; if (zoom > k) zoom = k; cv.style.width = W * zoom + "px"; cv.style.height = H * zoom + "px"; cv.style.transform = "translate(-50%, -50%)" + (turned ? " rotate(90deg)" : ""); }; size(); addEventListener("resize", size);

// ------------------------------------------------------------------ hands
const at = (e) => { const dx = e.clientX - innerWidth / 2, dy = e.clientY - innerHeight / 2; return turned ? [dy / zoom + W / 2, -dx / zoom + H / 2] : [dx / zoom + W / 2, dy / zoom + H / 2]; };
const toChain = (act) => go(CHAIN.x - 8, () => { man.dir = 1; man.atChain = true; if (act) act(); });
const setLevel = (n) => { if (n !== level) tick(n > level ? 420 : 300, 0.07, 0.05, "triangle"); level = n; press = 0; };
function tap(x, y) { // what a touch means, by where it falls
  if (man.state === "fall" || done) return null;
  if (Math.abs(x - CHAIN.x) < 11 && y > 84 && y < CHAIN.y + pull * 18 + 16) { heldChain = { y, moved: false }; toChain(); return "chain"; }
  if (!man.bow && x > BOW - 14 && x < BOW + 26 && y > FLOOR - 18 && y < FLOOR + 10) { go(BOW - 4, () => { man.bow = true; man.dir = 1; tick(520, 0.06, 0.05, "triangle"); }); return "bow"; }
  if (tongue.to !== "rest" && Math.hypot(x - RIDGE[0], y - RIDGE[1]) > 12 && Math.hypot(x - BACK[0], y - BACK[1]) > 12 && tonguePts().some((p) => Math.hypot(x - p[0], y - p[1]) < 8)) { send("rest"); return "tongue"; } // touched, it lets go and lies down
  if (y >= FLOOR - 2) { go(x); heldGround = true; return "ground"; }
  if (onFlap(x, y) || (x > 34 && x < 284 && y > pal(x) + 1 && y < 164)) { if (man.bow) { shoot(x, y); return "shot"; } go(x); return "ground"; }
  return null;
}
cv.onpointerdown = (e) => { wake(); cv.focus(); const [x, y] = at(e); tap(x, y); if (heldChain) try { cv.setPointerCapture(e.pointerId); } catch {} };
cv.onpointermove = (e) => { const [x, y] = at(e); if (heldChain) { if (Math.abs(y - heldChain.y) > 3) heldChain.moved = true; if (heldChain.moved && man.atChain) pull = clamp((y - CHAIN.y) / 18, 0, 1); return; } if (heldGround) go(x); };
const letGo = () => { if (heldChain) { const h = heldChain; heldChain = null; if (h.moved) { if (man.atChain) setLevel(Math.round(pull * 2)); } else toChain(() => setLevel((level + 1) % 3)); } heldGround = false; }; // a pull sets it; a touch moves it on by one
cv.onpointerup = cv.onpointercancel = letGo;
addEventListener("keydown", (e) => { if (stopped) return; const d = e.key === "ArrowLeft" || e.key === "a" ? -1 : e.key === "ArrowRight" || e.key === "d" ? 1 : 0; if (d) { wake(); e.preventDefault(); keyDir = d; } });
addEventListener("keyup", (e) => { if (["ArrowLeft", "ArrowRight", "a", "d"].includes(e.key)) keyDir = 0; });
window.Maw = { man, MARKS, tongue, frame, tap, shoot, send, setLevel, RIDGE, BACK, HINGE, release() { letGo(); }, get level() { return level; }, get wind() { return wind; }, get mode() { return mode; }, get shut() { return shut; }, set shut(v) { shut = v; }, get press() { return press; }, get burst() { return burst; }, get done() { return done; }, get fin() { return fin; } };
