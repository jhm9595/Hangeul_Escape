// The field before the mountain: what comes before the room of shadows.
// Someone lies in pieces. Put together, he stands: an upright line. A hollow in the ground, filled, is a level line. The sun is a dot.
// The dot beside the one who stands, above or below the one who lies: seven marks, and the mountain opens.
// Drawn dot by dot into the same small picture as the room (384 x 216), with the same colours.
const W = 384, H = 216, cv = document.getElementById("c"), ctx = cv.getContext("2d"), img = ctx.createImageData(W, H), out = new Uint32Array(img.data.buffer);
const C = (h) => { const n = parseInt(h.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const rgb = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180, TAU = Math.PI * 2;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const h2 = (x, y) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// ------------------------------------------------------------------ dots
let dst = out;
const dot = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) dst[y * W + x] = c; };
const rect = (x, y, w, h, c) => { for (let j = Math.max(0, y | 0); j < Math.min(H, (y + h) | 0); j++) for (let i = Math.max(0, x | 0); i < Math.min(W, (x + w) | 0); i++) dst[j * W + i] = c; };
const inPoly = (q, x, y) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < q[i][0] + ((y - q[i][1]) / (q[j][1] - q[i][1])) * (q[j][0] - q[i][0])) c = !c; return c; };
const poly = (q, c) => { let x0 = W, x1 = 0, y0 = H, y1 = 0; for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) if (inPoly(q, x + 0.5, y + 0.5)) dot(x, y, c); };
const disc = (cx, cy, r, c) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) dot(x, y, c); };

const P = { rock: ["#4a4463", "#554e70", "#3f3958", "#352f4c"].map(C), mortar: C("#1b1829"), cut: C("#2d2843"), rim: C("#6a6485"), hill: C("#231f38"),
  earth: ["#3a3148", "#30293f", "#272136", "#1e1a2c"].map(C), soil: C("#6b4a34"), soil2: C("#8a6444"), pit: C("#14111e"), moss: C("#4c8a52"), moss2: C("#6fb060"), vine: C("#38703f"),
  wood: C("#6b4a34"), wood2: C("#8a6444"), woodDark: C("#3d2a22"), iron: C("#7c8794"), ironEdge: C("#525c6b"),
  stone: C("#9aa6ae"), stoneMid: C("#73808c"), stoneDark: C("#4b5564"), stoneLine: C("#2b3242"), water: C("#2c3a5e"), water2: C("#4a5f8a"),
  hat: C("#7a5230"), hat2: C("#57391f"), skin: C("#f0c090"), shirt: C("#6f8f5a"), shirt2: C("#4f6b44"), pants: C("#6b5a44"), boot: C("#3a2a20"), pack: C("#9a6a3a"),
  rug: C("#a8434f"), rug2: C("#e8d9a8"), cyan: C("#7ff4ff"), cyan2: C("#2fc4d8"), flame: C("#ffd45a"), flame2: C("#ff8a30"), moon: C("#e4e8f4"), moon2: C("#a2a8c4"), black: C("#07060c") };

// ------------------------------------------------------------------ the land, drawn once (0 is sky)
const GROUND = 170, OC = { x: 192, y: 150 }, R = 110, PEAK = [192, 56];
const MOUNT = [[108, 170], [124, 150], [131, 138], [141, 126], [150, 108], [160, 96], [168, 80], [178, 68], [185, 56], [199, 56], [207, 70], [214, 78], [224, 98], [236, 112], [244, 130], [256, 144], [262, 156], [276, 170]];
const TRAIL = [[160, 170], [176, 146], [162, 120], [182, 92], [188, 70], [192, 56]];
const RING = { x: 97, y: 95 }, HOUR = { x: 128, y: 170 }, SLAB = 68, CAVE = { x: 228, y: 158 }, PIT = [306, 336], MOUND = 363, PLANK = { x: 200, y: 196 }, POND = { x: 200, y: 201, rx: 54, ry: 11 };
const bg = new Uint32Array(W * H), pond = [], SOCK = [], STONE = new Uint32Array(12 * 18);
// what he is made of, from the feet up
const PARTS = [
  { name: "boots", x: 126, y: 193, up: 0 }, { name: "legs", x: 212, y: 106, up: 1 }, { name: "body", x: 282, y: 195, up: 5 }, { name: "head", x: 14, y: 170, up: 11 }, { name: "hat", x: 105, y: 126, up: 14 },
].map((p) => ({ ...p, got: false, t: 0 }));
function part(name, x, y) { // one piece of him, by where his feet would be
  if (name === "boots") { rect(x - 2, y - 1, 2, 1, P.boot); rect(x + 1, y - 1, 2, 1, P.boot); }
  if (name === "legs") { rect(x - 2, y - 5, 2, 4, P.pants); rect(x + 1, y - 5, 2, 4, P.pants); }
  if (name === "body") { rect(x - 3, y - 11, 6, 6, P.shirt); rect(x - 3, y - 7, 6, 1, P.shirt2); rect(x - 5, y - 11, 2, 5, P.pack); rect(x + 3, y - 10, 1, 4, P.skin); }
  if (name === "head") { rect(x - 2, y - 14, 5, 3, P.skin); rect(x + 2, y - 13, 1, 1, P.black); }
  if (name === "hat") { rect(x - 4, y - 15, 9, 1, P.hat2); rect(x - 2, y - 17, 5, 2, P.hat); rect(x - 2, y - 16, 5, 1, P.hat2); }
}
// the marks as they are cut in the rock: a line that stands, a line that lies, a dot
const bar = (x, y, c) => rect(x + 7, y + 1, 2, 12, c), flat = (x, y, c, dy = 6) => rect(x + 1, y + dy, 13, 2, c), pip = (x, y, c, px, py) => { rect(x + px - 1, y + py, 4, 2, c); rect(x + px, y + py - 1, 2, 4, c); };
const path = (...lines) => (x, y, c) => { for (const pts of lines) for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = [pts[k], pts[k + 1]], n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) || 1; for (let j = 0; j <= n; j++) rect(x + Math.round(mix(a[0], b[0], j / n)), y + Math.round(mix(a[1], b[1], j / n)), 2, 2, c); } };
const OLD = [path([[2, 8], [5, 3], [8, 8], [11, 3]]), path([[7, 2], [11, 10], [2, 10], [7, 2]]), path([[3, 3], [9, 9]], [[9, 3], [3, 9]]), path([[6, 2], [10, 6], [6, 10], [2, 6], [6, 2]]), path([[3, 3], [3, 9]], [[6, 3], [6, 9]], [[9, 3], [9, 9]])];
{
  dst = bg;
  for (let x = 0; x < W; x++) { const top = 166 + Math.round(1.4 * Math.sin(x * 0.05) + 1.1 * Math.sin(x * 0.13 + 1)); rect(x, top, 1, GROUND - top, P.hill); }
  // the mountain: lit from the left of its ridge, in beds, with a rim where it meets the sky
  for (let y = 56; y < GROUND; y++) for (let x = 100; x < 284; x++) {
    if (!inPoly(MOUNT, x + 0.5, y + 0.5)) continue; const ridge = 192 + (y - 56) * 0.1 + 7 * Math.sin(y * 0.19), n = h2(x >> 2, (y + (x >> 3)) >> 1), lit = x < ridge;
    let c = lit ? (n < 0.55 ? P.rock[0] : P.rock[1]) : (n < 0.55 ? P.rock[2] : P.rock[3]);
    if ((y + ((x * 0.35) | 0)) % 11 === 0 && h2(x >> 1, y) < 0.7) c = P.mortar; if (!inPoly(MOUNT, x - 0.5, y - 0.5)) c = lit ? P.rim : P.rock[0];
    dot(x, y, c);
  }
  for (let k = 0; k < 40; k++) { const x = 112 + Math.floor(rnd() * 160), y = 150 + Math.floor(rnd() * 20); if (inPoly(MOUNT, x, y - 4)) { dot(x, y, P.moss); if (rnd() < 0.5) dot(x + 1, y, P.vine); } }
  for (let k = 0; k + 1 < TRAIL.length; k++) { const [a, b] = [TRAIL[k], TRAIL[k + 1]], n = Math.hypot(b[0] - a[0], b[1] - a[1]) / 4; for (let j = 0; j <= n; j++) { const x = Math.round(mix(a[0], b[0], j / n)), y = Math.round(mix(a[1], b[1], j / n)); rect(x - 1, y, 3, 1, P.mortar); dot(x, y - 1, P.rim); } }
  // a spire with a ring of stone at its head, where the sun passes
  poly([[89, 170], [92, 140], [95, 118], [93, 104], [101, 104], [100, 122], [104, 146], [108, 170]], P.rock[2]); for (let y = 104; y < GROUND; y++) for (let x = 88; x < 97; x++) if (bg[y * W + x] === P.rock[2] && bg[y * W + x - 1] !== P.rock[2] && bg[y * W + x - 1] !== P.rock[0]) { dot(x, y, P.rock[0]); }
  for (let y = 84; y < 106; y++) for (let x = 86; x < 109; x++) { const d = Math.hypot(x + 0.5 - RING.x, y + 0.5 - RING.y); if (d > 6.5 && d <= 9.6) dot(x, y, d > 8.8 ? P.stoneLine : x + y < RING.x + RING.y - 3 ? P.stoneMid : P.stoneDark); }
  // the ground, the hollow, the pond
  for (let y = GROUND; y < H; y++) for (let x = 0; x < W; x++) { const n = h2(x, y), d = y - GROUND; dot(x, y, d < 1 ? (n < 0.3 ? P.moss2 : P.moss) : d < 3 ? (n < 0.5 ? P.moss : P.vine) : P.earth[Math.min(3, Math.floor((d - 3) / 11 + n * 0.9))]); }
  for (let k = 0; k < 70; k++) { const x = Math.floor(rnd() * W); if (x > PIT[0] - 3 && x < PIT[1] + 3) continue; dot(x, 169, P.moss); if (rnd() < 0.5) dot(x, 168, P.moss2); }
  for (let k = 0; k < 46; k++) { const x = Math.floor(rnd() * W), y = 176 + Math.floor(rnd() * 38); rect(x, y, 2, 1, P.earth[0]); if (rnd() < 0.3) dot(x, y - 1, P.rim); }
  for (let y = POND.y - 14; y < POND.y + 14; y++) for (let x = POND.x - 58; x < POND.x + 58; x++) { const d = ((x + 0.5 - POND.x) / POND.rx) ** 2 + ((y + 0.5 - POND.y) / POND.ry) ** 2; if (d <= 1) { pond.push(y * W + x); dot(x, y, P.water); } else if (d <= 1.14) dot(x, y, y < POND.y ? P.earth[3] : P.earth[2]); }
  for (const x of [178, 220]) rect(x, PLANK.y + 2, 2, 6, P.woodDark); rect(174, PLANK.y, 52, 2, P.wood); rect(174, PLANK.y, 52, 1, P.wood2); for (let x = 180; x < 226; x += 9) dot(x, PLANK.y + 1, P.woodDark);
  // the stone he is laid against, with his outline cut in it; a rock; the mouth of the mountain and the stones about it
  rect(56, 170, 25, 2, P.stoneDark); rect(56, 170, 25, 1, P.stoneMid);
  { const keep = { ...P }, tmp = new Uint32Array(W * H); Object.assign(P, { boot: P.stoneLine, pants: P.stoneDark, shirt: P.stoneMid, shirt2: P.stoneLine, pack: P.stoneDark, skin: P.stone, hat: P.stoneMid, hat2: P.stoneLine, black: P.stoneLine }); dst = tmp; for (const q of PARTS) part(q.name, 6, 18); for (let y = 0; y < 18; y++) for (let x = 0; x < 12; x++) STONE[y * 12 + x] = tmp[y * W + x]; Object.assign(P, keep); dst = bg; } // he is of stone at first
  rect(259, 165, 15, 5, P.stoneDark); rect(260, 164, 13, 1, P.stoneMid); rect(7, 167, 12, 3, P.stoneDark); rect(8, 166, 10, 1, P.stoneMid);
  for (let y = 138; y < GROUND; y++) for (let x = 210; x < 247; x++) { const d = Math.hypot(x + 0.5 - CAVE.x, Math.min(0, y + 0.5 - 155)), e = Math.abs(x + 0.5 - CAVE.x); if (Math.max(d, y >= 155 ? e : 0) <= 10) dot(x, y, P.black); else if (Math.max(d, y >= 155 ? e : 0) <= 13.2) dot(x, y, (Math.floor(Math.atan2(y - 155, x - CAVE.x) * 3.2 + 40) + (y >= 155 ? (y >> 2) : 0)) % 2 ? P.stoneDark : P.stoneLine); }
  for (let k = 0; k < 7; k++) { const a = (200 + k * 23.3) * RAD; SOCK.push([Math.round(CAVE.x + 16.5 * Math.cos(a)), Math.round(155 + 16.5 * Math.sin(a))]); }
  for (const [x, y] of SOCK) { rect(x - 1, y - 1, 3, 3, P.stoneLine); }
}
const sunXY = (a) => [OC.x + R * Math.sin(a), OC.y - R * Math.cos(a)];

// ------------------------------------------------------------------ the marks
const man = { alive: false, x: SLAB, y: GROUND, dir: 1, place: "ground", dest: "ground", path: [], act: null, next: null, sleep: false, step: 0, state: "idle", busy: 0, after: null, shovel: false, rug: false, load: false, born: 0, gone: false };
let sunA = 38 * RAD, still = 9, running = false, fill = 0, level = 0, clock = 0, door = 0, done = false, fade = 1, leaving = 0, flash = 0, heldSun = null, sand = 0, th = Math.PI / 2, thTo = Math.PI / 2, stood = false, warm = 0, heldStone = false;
const lights = () => { const s = sunXY(sunA), m = sunXY(sunA + Math.PI); return [s, m].filter((p) => p[1] < 168); };
const rests = () => man.alive && !man.path.length && man.busy <= 0 && still > 0.3;
const beside = (dir) => () => { if (!rests() || man.sleep || man.place !== "ground") return null; for (const [x, y] of lights()) { const d = (x - man.x) * dir; if (d >= 7 && d <= 21 && y >= 151 && y <= 166) return [["bar", man.x - 1, man.y - 17, 3, 17], ["dot", x, y, 5]]; } return null; };
const mirror = (p) => [POND.x + (p[0] - OC.x) * 0.3, 204 + (p[1] - 40) * 0.04];
const MARKS = [ // each: its sound, when the land shows it and where, and how it is cut in the rock
  { name: "i", is: () => (man.born > 0 ? [["bar", man.x - 1, man.y - 17, 3, 17]] : null), glyph: bar, gx: 226, gy: 128 },
  { name: "eu", is: () => (level > 0 ? [["bar", PIT[0] - 4, GROUND - 1, PIT[1] - PIT[0] + 8, 2]] : null), glyph: flat, gx: 185, gy: 151 },
  { name: "dot", is: () => { if (still < 0.3) return null; for (const [x, y] of lights()) if (Math.hypot(x - RING.x, y - RING.y) < 3.6) return [["dot", x, y, 5]]; return null; }, glyph: (x, y, c) => pip(x, y, c, 7, 6), gx: 127, gy: 153 },
  { name: "a", is: beside(1), glyph: (x, y, c) => { rect(x + 5, y + 1, 2, 12, c); pip(x, y, c, 10, 6); }, gx: 190, gy: 118 },
  { name: "eo", is: beside(-1), glyph: (x, y, c) => { rect(x + 9, y + 1, 2, 12, c); pip(x, y, c, 4, 6); }, gx: 214, gy: 112 },
  { name: "o", is: () => { if (!rests() || !man.sleep || man.place !== "peak") return null; for (const [x, y] of lights()) if (Math.abs(x - PEAK[0]) < 7 && y < PEAK[1] - 6) return [["bar", man.x - 9, man.y - 4, 18, 3], ["dot", x, y, 5]]; return null; }, glyph: (x, y, c) => { flat(x, y, c, 9); pip(x, y, c, 7, 4); }, gx: 145, gy: 130 },
  { name: "u", is: () => { if (!rests() || !man.sleep || man.place !== "plank") return null; for (const p of lights()) if (Math.abs(p[0] - OC.x) < 14 && p[1] < 120) { const q = mirror(p); return [["bar", man.x - 9, man.y - 4, 18, 3], ["dot", q[0], q[1], 3]]; } return null; }, glyph: (x, y, c) => { flat(x, y, c, 4); pip(x, y, c, 7, 9); }, gx: 196, gy: 84 },
].map((m) => ({ ...m, lit: false, was: false, sound: m.name === "dot" ? null : new Audio("field/say/" + m.name + ".m4a") }));
{ // cut faintly in the rock among other signs, worn here and there
  const stone = new Set(P.rock), cells = MARKS.map((m) => [m.gx, m.gy, m.glyph]); [[166, 152], [208, 142], [170, 100], [199, 136], [150, 112]].forEach((q, k) => cells.push([q[0], q[1], OLD[k]]));
  for (const [gx, gy, draw] of cells) { const was = bg.slice(); dst = bg; draw(gx, gy, P.cut); for (let y = gy - 1; y < gy + 15; y++) for (let x = gx - 1; x < gx + 16; x++) { const q = y * W + x; if (bg[q] !== P.cut || was[q] === P.cut) continue; if (!stone.has(was[q]) || rnd() < 0.14) { bg[q] = was[q]; continue; } if (stone.has(was[q + W]) && bg[q + W] !== P.cut && rnd() < 0.5) bg[q + W] = P.rock[1]; } }
  dst = out;
}
const motes = [], STARS = Array.from({ length: 70 }, () => [Math.floor(rnd() * W), Math.floor(rnd() * 160), rnd()]);

// ------------------------------------------------------------------ the one who walks
function go(place, x, act) {
  if (!man.alive || man.gone || man.busy > 0) return;
  if (man.place === "way") { if (Math.abs(man.y - GROUND) > 0.5) { man.next = [place, x, act]; return; } man.place = "ground"; }
  if (place === man.place && place !== "ground") return;
  man.sleep = false; const p = [];
  if (man.place === "peak") for (let k = TRAIL.length - 2; k >= 0; k--) p.push(TRAIL[k]); if (man.place === "plank") p.push([PLANK.x, GROUND]);
  if (place === "ground") p.push([clamp(x, 6, W - 7), GROUND]); else if (place === "peak") p.push(...TRAIL); else p.push([PLANK.x, GROUND], [PLANK.x, PLANK.y]);
  man.path = p; man.dest = place; man.act = act || null; man.next = null; if (man.place !== "ground" || place !== "ground") man.place = "way";
}
function walk(dt) {
  man.step += dt; if (man.born > 0) man.born -= dt; if (level > 0) level -= dt;
  if (!man.alive) return;
  if (man.busy > 0) { man.busy -= dt; man.state = "dig"; if (man.busy <= 0 && man.after) { const f = man.after; man.after = null; f(); } return; }
  if (keyDir && !man.gone) { // led by the hand, left or right along the ground
    if (man.place === "ground" || (man.place === "way" && Math.abs(man.y - GROUND) < 0.5)) { man.place = "ground"; man.path = []; man.act = null; man.sleep = false; man.dir = keyDir; man.x = clamp(man.x + keyDir * 72 * dt, 6, W - 7); man.state = "run"; return; }
    if (!man.path.length) go("ground", (man.place === "peak" ? TRAIL[0][0] : PLANK.x) + keyDir * 12);
  }
  if (!man.path.length) { man.state = man.sleep ? "sleep" : "idle"; return; }
  const [gx, gy] = man.path[0], dx = gx - man.x, dy = gy - man.y, d = Math.hypot(dx, dy), steep = Math.abs(dy) > 0.5 && man.dest !== "plank" && !(man.place === "way" && gx === PLANK.x && man.x === PLANK.x), v = (steep ? 50 : 72) * dt;
  if (Math.abs(dx) > 0.3) man.dir = Math.sign(dx); man.state = steep ? "climb" : "run";
  if (d <= v) { man.x = gx; man.y = gy; man.path.shift(); if (!man.path.length) { man.place = man.dest; const a = man.act; man.act = null; if (a) a(); if (man.next) { const n = man.next; man.next = null; go(...n); } } }
  else { man.x += (dx / d) * v; man.y += (dy / d) * v; }
}
function drawMan() {
  if (!man.alive) { // a figure of stone, fallen; it turns about its feet
    const c = Math.cos(th), s = Math.sin(th), py = GROUND - 4.5 * s;
    for (let y = 148; y < 172; y++) for (let x = 44; x < 78; x++) { const X = x + 0.5 - SLAB, Y = y + 0.5 - py, u = Math.floor(X * c - Y * s + 6), v = Math.floor(X * s + Y * c + 18); if (u < 0 || u > 11 || v < 0 || v > 17 || !STONE[v * 12 + u]) continue; dot(x, y, warm > 0 && h2(u * 3 + (v >> 1), v + Math.floor(clock * 7)) < warm * 0.4 ? P.cyan : STONE[v * 12 + u]); }
    return;
  }
  if (man.gone && !man.path.length) return;
  const dip = man.place === "ground" && man.x > PIT[0] && man.x < PIT[1] ? Math.round(6 * (1 - fill)) : 0, x = Math.round(man.x), d = man.dir, f = Math.floor(man.step * 9) % 2, y = Math.round(man.y) + dip, r = (dx, dy, w, h, c) => rect(d > 0 ? x + dx : x - dx - w + 1, y + dy, w, h, c);
  if (man.state === "sleep") { // on his back, under the rug
    r(-9, -3, 2, 3, P.boot); r(-7, -4, 5, 3, P.pants); r(-2, -4, 6, 3, P.shirt); r(4, -4, 3, 3, P.skin); r(7, -5, 2, 4, P.hat); r(5, -5, 2, 1, P.hat2);
    r(-7, -5, 11, 4, P.rug); r(-7, -5, 11, 1, P.rug2); r(-4, -3, 1, 2, P.rug2); r(1, -3, 1, 2, P.rug2);
    const t = (clock * 0.5) % 1; dot(x + d * (9 + Math.round(t * 4)), y - 8 - Math.round(t * 8), t < 0.7 ? P.moon : P.moon2); return;
  }
  const climb = man.state === "climb", run = man.state === "run", dig = man.state === "dig", l = run || climb ? f : 0;
  r(-2, -5 + l, 2, 5 - l, P.pants); r(1, -5 + (1 - l) * (run || climb ? 1 : 0), 2, 5 - (1 - l) * (run || climb ? 1 : 0), P.pants); r(-2, -1, 2, 1, P.boot); r(1, -1, 2, 1, P.boot);
  r(-3, -11, 6, 6, P.shirt); r(-3, -7, 6, 1, P.shirt2); r(-5, -11, 2, 5, P.pack); if (man.rug) { r(-6, -13, 4, 2, P.rug); r(-6, -13, 1, 2, P.rug2); }
  r(-2, -14, 5, 3, P.skin); r(2, -13, 1, 1, P.black); r(-4, -15, 9, 1, P.hat2); r(-2, -17, 5, 2, P.hat); r(-2, -16, 5, 1, P.hat2);
  if (climb) { r(3, -13 + f * 2, 1, 3, P.skin); r(-4, -12 - f * 2, 1, 3, P.skin); } else r(3, -10 + (run ? f : 0), 1, 4, P.skin);
  if (man.shovel && !climb) { const k = dig ? Math.floor(man.step * 8) % 2 : 0; if (dig) { for (let j = 0; j < 7; j++) r(4 + (j >> 1), -9 + j - k * 2, 1, 1, P.wood2); r(6, -2 - k * 2, 3, 2, P.iron); } else { r(4, -15, 1, 10, P.wood2); r(3, -18, 3, 3, man.load ? P.soil2 : P.iron); if (man.load) r(3, -19, 3, 1, P.soil); } }
}

let audio = null; const wake = () => { if (!audio) try { audio = new AudioContext(); hum(); } catch {} };
function hum() { // a low sound under everything, very quiet
  const all = audio.createGain(); all.gain.value = 0; all.connect(audio.destination); all.gain.setTargetAtTime(0.022, audio.currentTime, 3);
  for (const [f, v] of [[73.4, 0.6], [110, 0.35], [146.8, 0.2]]) { const o = audio.createOscillator(), g = audio.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.value = v; o.connect(g).connect(all); o.start(); }
  const l = audio.createOscillator(), lg = audio.createGain(); l.frequency.value = 0.09; lg.gain.value = 0.009; l.connect(lg).connect(all.gain); l.start();
}
function tick(f = 620, len = 0.03, vol = 0.05, type = "square") { if (!audio) return; const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.0005, audio.currentTime + len); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + len); }

// ------------------------------------------------------------------ one moment
const sky = new Uint32Array(W * H), DAY = [[52, 70, 110], [168, 160, 170]], DUSK = [[42, 34, 72], [226, 122, 76]], NIGHT = [[7, 6, 12], [26, 24, 48]], mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
function turn(d) { if (d <= 0) return; const b = sunA; sunA += d; still = 0; if (Math.floor(b / (15 * RAD)) !== Math.floor(sunA / (15 * RAD))) tick(260, 0.03, 0.03); }
let stopped = false, keyDir = 0, heldGround = false;
function frame(dt) {
  if (stopped) return; clock += dt; still += dt;
  if (running) { turn(8 * RAD * dt); sand += dt; }
  walk(dt);
  const beam = lights().some((q) => Math.hypot(q[0] - RING.x, q[1] - RING.y) < 4.2);
  if (!man.alive) { // the stone is heavy: it follows the hand slowly, and falls back if let go too soon
    const b = th; th += clamp(thTo - th, -2.4 * dt, (heldStone ? 2.4 : 1.2) * dt); if (Math.floor(b * 7) !== Math.floor(th * 7)) tick(110 + 40 * th, 0.05, 0.04, "sawtooth"); if (b > 0.001 && th <= 0.001) tick(70, 0.3, 0.09, "sawtooth");
    warm = stood && th <= 0.001 && beam ? warm + dt : Math.max(0, warm - dt * 2);
    if (warm > 1.5) { man.alive = true; man.born = 2.6; flash = 0.7; tick(660, 0.4, 0.06, "sine"); }
  }
  // the sky: day, dusk, night, by how high the sun stands
  const hgt = Math.cos(sunA), day = clamp(hgt * 2.5 + 0.15, 0, 1), dusk = clamp(1 - Math.abs(hgt) * 3.5, 0, 1), top = mix3(mix3(NIGHT[0], DAY[0], day), DUSK[0], dusk * 0.8), bot = mix3(mix3(NIGHT[1], DAY[1], day), DUSK[1], dusk * 0.85);
  for (let y = 0; y < GROUND; y++) { const row = y * W; for (let x = 0; x < W; x++) { const t = clamp(Math.floor((y / GROUND) ** 1.6 * 9 + ((x & 1) * 2 + (y & 1) * 3) % 4 / 4) / 9, 0, 1); sky[row + x] = rgb(mix(top[0], bot[0], t), mix(top[1], bot[1], t), mix(top[2], bot[2], t)); } }
  dst = sky;
  if (day < 0.8) for (const [x, y, p] of STARS) if (Math.sin(clock * (1 + p * 2) + p * 40) > -0.6 + day * 2) dot(x, y, p < 0.25 ? P.moon : P.moon2);
  const [sx, sy] = sunXY(sunA), [mx, my] = sunXY(sunA + Math.PI);
  for (let y = Math.floor(sy - 10); y <= sy + 10; y++) for (let x = Math.floor(sx - 10); x <= sx + 10; x++) { const d = Math.hypot(x + 0.5 - sx, y + 0.5 - sy); if (d > 5 && d <= 9.5 && ((x + y) & 1) === 0 && y >= 0 && y < GROUND && x >= 0 && x < W) dot(x, y, d < 7.5 ? P.flame2 : rgb(mix(top[0], 255, 0.25), mix(top[1], 138, 0.25), mix(top[2], 48, 0.25))); }
  disc(sx, sy, 5, P.flame); disc(sx - 0.8, sy - 0.8, 3, C("#fff0a8")); disc(mx, my, 4.4, P.moon); disc(mx + 1.6, my - 1.2, 3, P.moon2); dot(Math.round(mx - 2), Math.round(my + 1), P.moon2);
  dst = out; out.set(bg);
  // water, and what it shows of the sky
  const shine = []; for (const i of pond) { const x = i % W, y = (i / W) | 0; out[i] = (x + Math.floor(clock * 3) + y * 3) % 13 < 2 && (y & 1) ? P.water2 : P.water; }
  for (const p of lights()) { const q = mirror(p), isSun = p[0] === sx; for (let y = Math.floor(q[1] - 2); y <= q[1] + 2; y++) for (let x = Math.floor(q[0] - 4); x <= q[0] + 4; x++) { const e = ((x + 0.5 - q[0]) / 3.6) ** 2 + ((y + 0.5 - q[1]) / 2.2) ** 2; if (e <= 1 && (y & 1 || e < 0.5)) shine.push([y * W + x, isSun ? P.flame : P.moon]); } }
  for (const x of [178, 220]) rect(x, PLANK.y + 2, 2, 6, P.woodDark); rect(174, PLANK.y, 52, 2, P.wood); rect(174, PLANK.y, 52, 1, P.wood2);
  // the hollow and the heap
  { const h = Math.round(7 * fill); rect(PIT[0], GROUND, PIT[1] - PIT[0], 7, P.pit); rect(PIT[0], GROUND - 2, PIT[1] - PIT[0], 2, 0); rect(PIT[0], GROUND + 7 - h, PIT[1] - PIT[0], h, P.soil); if (h) rect(PIT[0], GROUND + 7 - h, PIT[1] - PIT[0], 1, P.soil2); if (fill >= 1) for (let x = PIT[0]; x < PIT[1]; x += 3) dot(x, GROUND, P.moss); }
  { const k = 1 - 0.3 * fill; poly([[MOUND - 13, 170], [MOUND - 8, 170 - 7 * k], [MOUND - 1, 170 - 11 * k], [MOUND + 6, 170 - 8 * k], [MOUND + 13, 170]], P.soil); poly([[MOUND - 8, 170 - 7 * k], [MOUND - 1, 170 - 11 * k], [MOUND + 2, 170 - 9 * k], [MOUND - 5, 170 - 5 * k]], P.soil2); }
  // things lying about
  if (!man.shovel) { rect(22, 168, 11, 1, P.wood2); rect(33, 167, 4, 3, P.iron); dot(36, 168, P.ironEdge); }
  if (!man.rug) { rect(260, 161, 13, 3, P.rug); rect(260, 161, 13, 1, P.rug2); rect(264, 162, 1, 2, P.rug2); rect(269, 162, 1, 2, P.rug2); }
  // the glass that keeps the hours: laid down it holds them, stood up it lets them run
  { const x = HOUR.x, y = HOUR.y; if (running) { rect(x - 4, y - 12, 9, 1, P.wood2); rect(x - 4, y - 1, 9, 1, P.wood2); rect(x - 4, y - 11, 1, 10, P.wood); rect(x + 4, y - 11, 1, 10, P.wood); for (let j = 0; j < 5; j++) { rect(x - 3 + j * 0.6, y - 11 + j, 7 - Math.floor(j * 1.2), 1, P.stone); rect(x - 3 + (4 - j) * 0.6, y - 6 + j, 7 - Math.floor((4 - j) * 1.2), 1, j > 1 ? P.flame : P.stone); } rect(x - 1, y - 11, 3, 1 + (Math.floor(sand * 2) % 2), P.flame); dot(x, y - 7 + Math.floor(sand * 8) % 4, P.flame); }
    else { rect(x - 7, y - 9, 1, 9, P.wood2); rect(x + 6, y - 9, 1, 9, P.wood2); rect(x - 6, y - 9, 12, 1, P.wood); rect(x - 6, y - 1, 12, 1, P.wood); for (let j = 0; j < 6; j++) { const h = j < 3 ? 7 - j * 2 : 7 - (5 - j) * 2; rect(x - 6 + j * 2, y - 5 - (h >> 1), 2, h, P.stone); } rect(x - 6, y - 3, 4, 2, P.flame); rect(x + 2, y - 3, 4, 2, P.flame); } }
  // the mouth of the mountain, its stone, and the seven small stones over it
  if (door > 0) for (let k = 0; k < 9; k++) { const t = (clock * 0.6 + k / 9) % 1; dot(CAVE.x - 6 + ((k * 5) % 13), 168 - Math.round(t * 20), t < 0.5 ? P.flame2 : P.woodDark); }
  { const cx = CAVE.x + 27 * door, a = door * 2.2; for (let y = 145; y < GROUND; y++) for (let x = Math.floor(cx - 13); x <= cx + 13; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - 158, d = Math.hypot(dx, dy); if (d > 12.5) continue; const th = Math.atan2(dy, dx) - a; dot(x, y, d > 11.3 ? P.stoneLine : Math.abs(((d - th * 1.6) % 5 + 5) % 5 - 2.5) < 0.7 ? P.stoneDark : dx + dy < -3 ? P.stone : P.stoneMid); } }
  drawMan();
  // the light of the hour on the land
  const lightC = mix3(mix3([0.5, 0.55, 0.82], [1, 1, 1], day), [1, 0.74, 0.64], dusk * 0.55), fd = fade * (1 - leaving), mr = lightC[0] * fd, mg = lightC[1] * fd, mb = lightC[2] * fd;
  for (let i = 0; i < W * H; i++) { const c = out[i] || 0; if (!c) { const s = sky[i]; out[i] = fd >= 1 ? s : rgb((s & 255) * fd, ((s >> 8) & 255) * fd, ((s >> 16) & 255) * fd); continue; } out[i] = rgb((c & 255) * mr, ((c >> 8) & 255) * mg, ((c >> 16) & 255) * mb); }
  for (const [i, c] of shine) if (pond.includes(i) && (bg[i] === P.water) && out[i] !== 0) { const x = i % W, y = (i / W) | 0; if (!(man.place === "plank" && Math.abs(x - man.x) < 10 && y < PLANK.y + 2) && !(y >= PLANK.y && y < PLANK.y + 2 && x >= 174 && x < 226) && !((x === 178 || x === 179 || x === 220 || x === 221) && y < PLANK.y + 8)) out[i] = c; }
  // what shines by itself: pieces not yet gathered, a mark shown, a mark found, the dust of light
  if (beam) for (let k = 0; k <= 70; k++) { const x = Math.round(mix(RING.x, SLAB, k / 70)), y = Math.round(mix(RING.y, GROUND - 9, k / 70)); for (let j = -1; j <= 1; j++) if (((x + j + y + Math.floor(clock * 10)) & 1) === 0) { const i = y * W + x + j, c = out[i]; out[i] = rgb(mix(c & 255, 255, 0.45), mix((c >> 8) & 255, 212, 0.45), mix((c >> 16) & 255, 90, 0.45)); } }
  if (!man.alive && !stood && !heldStone) { const t = (clock * 0.7) % 1; if (t < 0.25) { const x = 58, y = 162 - Math.round(t * 12); dot(x, y, P.cyan); if (t < 0.12) { dot(x - 1, y, P.cyan2); dot(x + 1, y, P.cyan2); dot(x, y - 1, P.cyan2); dot(x, y + 1, P.cyan2); } } }
  MARKS.forEach((m, k) => {
    const sh = m.is(), px = []; m.shown = sh ? (m.shown || 0) + dt : 0; if (sh && m.shown < 3) for (const s of sh) { if (s[0] === "bar") { for (let y = Math.round(s[2]); y < Math.round(s[2]) + s[4]; y++) for (let x = Math.round(s[1]); x < Math.round(s[1]) + s[3]; x++) px.push([x, y, x === Math.round(s[1]) || y === Math.round(s[2]) || x === Math.round(s[1]) + s[3] - 1 || y === Math.round(s[2]) + s[4] - 1]); } else for (let y = Math.floor(s[2] - s[3]); y <= s[2] + s[3]; y++) for (let x = Math.floor(s[1] - s[3]); x <= s[1] + s[3]; x++) { const d = Math.hypot(x + 0.5 - s[1], y + 0.5 - s[2]); if (d <= s[3]) px.push([x, y, d > s[3] - 1.2]); } }
    const p = 0.5 + 0.5 * Math.sin(clock * 8); for (const [x, y, edge] of px) dot(x, y, edge || ((x + y + Math.floor(clock * 6)) % 3 === 0 && p > 0.3) ? P.cyan : P.cyan2);
    if (sh && !m.was) { if (m.sound) { m.sound.currentTime = 0; m.sound.play().catch(() => {}); } else tick(1320, 0.5, 0.05, "sine"); flash = 0.5; if (!m.lit && !m.flying) { m.flying = true; for (let j = 0; j < 36 && px.length; j++) { const q = px[Math.floor(Math.random() * px.length)]; motes.push({ x: q[0], y: q[1], t: -j * 0.02, m }); } } } m.was = !!sh;
    if (m.lit) { m.glyph(m.gx, m.gy, P.cyan2); const [x, y] = SOCK[k]; rect(x - 1, y - 1, 3, 3, P.cyan2); dot(x, y, P.cyan); if (Math.sin(clock * 2 + m.gx) > 0) for (let yy = m.gy; yy < m.gy + 7; yy++) for (let xx = m.gx; xx < m.gx + 15; xx++) if (out[yy * W + xx] === P.cyan2) out[yy * W + xx] = P.cyan; }
  });
  for (let k = motes.length - 1; k >= 0; k--) { const o = motes[k]; o.t += dt * 1.0; if (o.t < 0) continue; const t = Math.min(1, o.t), e = t * t * (3 - 2 * t), x = mix(o.x, o.m.gx + 7, e) + 10 * Math.sin(t * Math.PI) * Math.sin(k), y = mix(o.y, o.m.gy + 6, e) - 16 * Math.sin(t * Math.PI); dot(Math.round(x), Math.round(y), k % 3 ? P.cyan : P.cyan2); if (t >= 1) { if (!o.m.lit) { o.m.lit = true; tick(880, 0.25, 0.06, "sine"); } motes.splice(k, 1); } }
  if (flash > 0) { for (let i = 0; i < W * H; i += 1) if (((i + ((i / W) | 0)) & 3) === 0) { const c = out[i]; out[i] = rgb(mix(c & 255, 127, flash * 0.35), mix((c >> 8) & 255, 244, flash * 0.35), mix((c >> 16) & 255, 255, flash * 0.35)); } flash = Math.max(0, flash - dt * 1.5); }
  if (!done && MARKS.every((m) => m.lit) && !motes.length) { done = true; tick(110, 1.2, 0.08, "sawtooth"); }
  if (done && door < 1) { const b = door; door = Math.min(1, door + dt * 0.4); if (Math.floor(b * 24) !== Math.floor(door * 24)) tick(80 + Math.random() * 30, 0.07, 0.05, "sawtooth"); }
  if (fade < 1) fade = Math.min(1, fade + dt * 0.5); else fade = 1;
  if (man.gone && !man.path.length) { leaving = Math.min(1, leaving + dt * 0.8); if (leaving >= 1) { stopped = true; ctx.putImageData(img, 0, 0); if (window.enterRuin) window.enterRuin(); else location.href = "ruin.html"; return; } }
  ctx.putImageData(img, 0, 0);
}
fade = 0;
let last = performance.now();
(function loop(t) { if (stopped) return; const dt = Math.min(0.04, Math.max(0, (t - last) / 1000) || 0); last = t; frame(dt); requestAnimationFrame(loop); })(last);
let turned = false, zoom = 1; // on an upright phone the picture lies on its side, so that it is still large
const size = () => { if (stopped) return; turned = innerHeight > innerWidth * 1.15; const a = turned ? innerHeight : innerWidth, b = turned ? innerWidth : innerHeight, k = Math.min(a / W, b / H), d = Math.max(2, devicePixelRatio || 1); zoom = Math.max(1, Math.floor(k * d)) / d; if (zoom > k) zoom = k; cv.style.width = W * zoom + "px"; cv.style.height = H * zoom + "px"; cv.style.transform = "translate(-50%, -50%)" + (turned ? " rotate(90deg)" : ""); }; size(); addEventListener("resize", size);

// ------------------------------------------------------------------ hands
const at = (e) => { const dx = e.clientX - innerWidth / 2, dy = e.clientY - innerHeight / 2; return turned ? [dy / zoom + W / 2, -dx / zoom + H / 2] : [dx / zoom + W / 2, dy / zoom + H / 2]; };
const angleAt = (x, y) => Math.atan2(x - OC.x, -(y - OC.y));
function tap(x, y) { // what a touch means, by where it falls
  const [sx, sy] = sunXY(sunA), [mx, my] = sunXY(sunA + Math.PI);
  if (sy < 172 && Math.hypot(x - sx, y - sy) < 15) { heldSun = 0; return "sun"; } if (my < 172 && Math.hypot(x - mx, y - my) < 15) { heldSun = Math.PI; return "moon"; }
  if (Math.abs(x - HOUR.x) < 11 && y > HOUR.y - 20 && y < HOUR.y + 8) { running = !running; tick(running ? 500 : 380, 0.06, 0.05, "triangle"); return "hour"; }
  if (!man.alive) { if (!stood && x > 42 && x < 82 && y > 142 && y < 180) { heldStone = true; thTo = Math.max(0, th - 0.35); return "stone"; } return null; }
  if (man.gone) return null;
  if (done && Math.hypot(x - CAVE.x, y - 156) < 17) { go("ground", CAVE.x, () => { man.gone = true; tick(200, 0.6, 0.05, "sine"); }); return "cave"; }
  if (!man.path.length && man.busy <= 0 && Math.abs(x - man.x) < 11 && y > man.y - 22 && y < man.y + 6) { if (man.rug) { man.sleep = !man.sleep; tick(man.sleep ? 300 : 420, 0.08, 0.04, "sine"); } return "self"; }
  if (!man.shovel && x > 16 && x < 42 && y > 158 && y < 178) { go("ground", 27, () => { man.shovel = true; tick(520, 0.06, 0.05, "triangle"); }); return "shovel"; }
  if (!man.rug && x > 254 && x < 280 && y > 154 && y < 174) { go("ground", 262, () => { man.rug = true; tick(520, 0.06, 0.05, "triangle"); }); return "rug"; }
  if (Math.abs(x - MOUND) < 16 && y > 152 && y < 178) { go("ground", MOUND - 17, () => { man.dir = 1; if (man.shovel && !man.load && fill < 1) { man.busy = 0.6; tick(160, 0.08, 0.05, "sawtooth"); man.after = () => { man.load = true; }; } }); return "mound"; }
  if (x > PIT[0] - 4 && x < PIT[1] + 4 && y > 160 && y < 184) { go("ground", PIT[0] - 6, () => { man.dir = 1; if (man.load) { man.busy = 0.5; man.after = () => { man.load = false; fill = Math.min(1, fill + 0.5); tick(140, 0.1, 0.05, "sawtooth"); if (fill >= 1) level = 2.6; }; } }); return "pit"; }
  if (y >= 163 && y < 188) { go("ground", x); heldGround = true; return "ground"; } // the strip of ground itself: always a place to walk to
  if (((x - POND.x) / (POND.rx + 2)) ** 2 + ((y - POND.y) / (POND.ry + 4)) ** 2 <= 1) { go("plank"); return "pond"; }
  if (inPoly(MOUNT, x, y)) { go("peak"); return "mountain"; }
  if (y > 120) { go("ground", x); heldGround = true; return "ground"; }
  return null;
}
cv.onpointerdown = (e) => { wake(); cv.focus(); const [x, y] = at(e); tap(x, y); if (heldSun !== null || heldStone) try { cv.setPointerCapture(e.pointerId); } catch {} };
cv.onpointermove = (e) => { if (heldStone) { const [x, y] = at(e); thTo = clamp(Math.atan2(SLAB - x, GROUND - y), 0, Math.PI / 2); return; } if (heldGround && heldSun === null) { const [x] = at(e); if (man.place !== "way" || Math.abs(man.y - GROUND) < 0.5) go("ground", x); return; } if (heldSun === null) return; const [x, y] = at(e), want = angleAt(x, y) - heldSun, d = Math.atan2(Math.sin(want - sunA), Math.cos(want - sunA)); if (d > 0 && d < 1.2) turn(d); }; // it goes one way only, as the hours do
const letGo = () => { if (heldStone) { heldStone = false; if (thTo < 0.3) { stood = true; thTo = 0; } else thTo = Math.PI / 2; } heldSun = null; heldGround = false; };
cv.onpointerup = cv.onpointercancel = letGo;
addEventListener("keydown", (e) => { if (stopped) return; const d = e.key === "ArrowLeft" || e.key === "a" ? -1 : e.key === "ArrowRight" || e.key === "d" ? 1 : 0; if (d) { wake(); e.preventDefault(); keyDir = d; } });
addEventListener("keyup", (e) => { if (["ArrowLeft", "ArrowRight", "a", "d"].includes(e.key)) keyDir = 0; });
window.Field = { man, MARKS, frame, tap, get stone() { return [th, stood, warm]; }, get sun() { return sunA; }, set sun(v) { sunA = v; still = 9; }, get done() { return done; }, get door() { return door; }, get fill() { return fill; }, release() { letGo(); }, key(d) { keyDir = d; } };
