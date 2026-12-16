// The room of shadows. A stone tiger sits in a ruin; three wheels turn its head, move its tongue and drop its jaw.
// A lamp throws the head's shadow on the wall. From the side the tongue's shadow in the open mouth is a mark; from the
// front the lips, a tooth and the throat are. Five marks open the floor. Everything is drawn dot by dot into a small picture (384 x 216) and shown large.
const W = 384, H = 216, cv = document.getElementById("c"), ctx = cv.getContext("2d"), img = ctx.createImageData(W, H), out = new Uint32Array(img.data.buffer);
const C = (h) => { const n = parseInt(h.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ------------------------------------------------------------------ dots
let dst = out, clip = [0, 0, W, H];
const dot = (x, y, c) => { if (x >= clip[0] && x < clip[2] && y >= clip[1] && y < clip[3]) dst[y * W + x] = c; };
const rect = (x, y, w, h, c) => { for (let j = Math.max(clip[1], y | 0); j < Math.min(clip[3], (y + h) | 0); j++) for (let i = Math.max(clip[0], x | 0); i < Math.min(clip[2], (x + w) | 0); i++) dst[j * W + i] = c; };
const I = { x: 0, y: 0, s: 1, f: 1 }; // where a shape is put: place, size, and which way it faces
const tx = (T, p) => [T.x + p[0] * T.s * T.f, T.y + p[1] * T.s];
function poly(pts, c, T = I) {
  const q = pts.map((p) => tx(T, p)); let y0 = Infinity, y1 = -Infinity; for (const p of q) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  for (let y = Math.max(clip[1], Math.ceil(y0 - 0.5)); y <= Math.min(clip[3] - 1, Math.floor(y1 - 0.5)); y++) {
    const yc = y + 0.5, xs = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
    xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(clip[0], Math.ceil(xs[k] - 0.5)); x <= Math.min(clip[2] - 1, Math.floor(xs[k + 1] - 0.5)); x++) dst[y * W + x] = c;
  }
}
function capsule(a, b, r, c, T = I) { // a thick line with round ends
  const [ax, ay] = tx(T, a), [bx, by] = tx(T, b), R = r * T.s, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
  for (let y = Math.max(clip[1], Math.floor(Math.min(ay, by) - R)); y <= Math.min(clip[3] - 1, Math.ceil(Math.max(ay, by) + R)); y++) for (let x = Math.max(clip[0], Math.floor(Math.min(ax, bx) - R)); x <= Math.min(clip[2] - 1, Math.ceil(Math.max(ax, bx) + R)); x++) {
    const px = x + 0.5 - ax, py = y + 0.5 - ay, t = clamp((px * dx + py * dy) / l2, 0, 1), ex = px - t * dx, ey = py - t * dy; if (ex * ex + ey * ey <= R * R) dst[y * W + x] = c;
  }
}
const disc = (p, r, c, T = I) => capsule(p, p, r, c, T);
function gear(cx, cy, R, n, a, body, edge, dark) {
  for (let y = Math.floor(cy - R - 1); y <= cy + R + 1; y++) for (let x = Math.floor(cx - R - 1); x <= cx + R + 1; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.hypot(dx, dy); if (r > R) continue; const th = Math.atan2(dy, dx) - a, k = (((th * n) / (2 * Math.PI)) % 1 + 1) % 1;
    if (r > R - 3.2 && k > 0.5) continue; // between teeth
    if (r < 2) { dot(x, y, dark); continue; } if (r < 5) { dot(x, y, edge); continue; }
    if (r > 6 && r < R - 6.5 && Math.abs(Math.sin(th * 2)) > 0.38 && Math.abs(Math.cos(th * 2)) > 0.38) continue; // four windows
    dot(x, y, r > R - 4.4 || r < 6.6 || r > R - 7.2 ? (r > R - 1.2 || (r > R - 3.2 && (k < 0.08 || k > 0.42)) ? dark : edge) : body);
  }
}

// ------------------------------------------------------------------ the room, drawn once
const P = { wall: ["#2c2740", "#332d49", "#3a3352", "#2f2a45"].map(C), mortar: C("#1b1829"), floor: C("#3f3a55"), floorTop: C("#6a6485"), floorDark: C("#25213a"), moss: C("#4c8a52"), moss2: C("#6fb060"), vine: C("#38703f"),
  wood: C("#6b4a34"), wood2: C("#8a6444"), woodDark: C("#3d2a22"), iron: C("#7c8794"), ironEdge: C("#525c6b"), ironDark: C("#2a3040"),
  stone: C("#9aa6ae"), stoneMid: C("#73808c"), stoneDark: C("#4b5564"), stoneLine: C("#2b3242"), tongue: C("#c8434a"), tongue2: C("#e8747a"), tooth: C("#e8e4d4"),
  hat: C("#7a5230"), hat2: C("#57391f"), skin: C("#f0c090"), shirt: C("#6f8f5a"), shirt2: C("#4f6b44"), pants: C("#6b5a44"), boot: C("#3a2a20"), pack: C("#9a6a3a"),
  cyan: C("#7ff4ff"), cyan2: C("#2fc4d8"), flame: C("#ffd45a"), flame2: C("#ff8a30"), black: C("#07060c") };
const FLOOR = 188, GEARS_X = 62, LAD = 27, LEVEL = [70, 122, FLOOR], STAND = 90;
const HEAD = { x: 306, y: 92 }, SHADOW = { x: 194, y: 92, s: 1.8 }, WALL = [122, 12, 268, FLOOR];
const GATE = { x: 188, y: 192 };
const bg = new Uint32Array(W * H);
{
  dst = bg;
  for (let row = 0; row * 8 < FLOOR; row++) for (let i = -1; i * 16 < W; i++) { const x = i * 16 + (row % 2) * 8, c = P.wall[Math.floor(rnd() * 4)]; rect(x, row * 8, 16, 8, P.mortar); rect(x + 1, row * 8 + 1, 15, 7, c); if (rnd() < 0.18) rect(x + 2 + Math.floor(rnd() * 9), row * 8 + 2 + Math.floor(rnd() * 3), 2 + Math.floor(rnd() * 3), 1, P.mortar); }
  rect(0, 0, W, 7, P.floorDark); rect(0, 7, W, 1, P.mortar); rect(0, 0, 9, FLOOR, P.floorDark); rect(W - 9, 0, 9, FLOOR, P.floorDark); rect(9, 0, 1, FLOOR, P.mortar); rect(W - 10, 0, 1, FLOOR, P.mortar);
  rect(0, FLOOR, W, H - FLOOR, P.floor); rect(0, FLOOR, W, 1, P.floorTop); for (let x = 0; x < W; x += 24) { rect(x + ((x / 24) % 2) * 6, FLOOR + 1, 1, 13, P.floorDark); rect(x + 12, FLOOR + 14, 1, 14, P.floorDark); } rect(0, FLOOR + 14, W, 1, P.floorDark);
  // the scaffold with its ladder, and a plate behind each wheel
  for (const y of LEVEL.slice(0, 2)) { rect(13, y, 96, 4, P.wood); rect(13, y, 96, 1, P.wood2); rect(13, y + 4, 96, 1, P.woodDark); for (let x = 20; x < 108; x += 22) rect(x, y + 1, 1, 3, P.woodDark); }
  rect(105, LEVEL[0] + 5, 3, FLOOR - LEVEL[0] - 5, P.wood); rect(107, LEVEL[0] + 5, 1, FLOOR - LEVEL[0] - 5, P.woodDark); rect(14, LEVEL[0] + 5, 3, FLOOR - LEVEL[0] - 5, P.wood);
  for (const x of [LAD - 5, LAD + 4]) rect(x, LEVEL[0] - 6, 2, FLOOR - LEVEL[0] + 6, P.wood2); for (let y = LEVEL[0] - 2; y < FLOOR; y += 6) rect(LAD - 4, y, 9, 1, P.wood);
  for (const y of LEVEL) { disc([GEARS_X, y - 18], 9, P.ironDark); rect(GEARS_X - 12, y - 19, 24, 2, P.ironDark); }
  // moss and vines
  for (let k = 0; k < 70; k++) { const x = Math.floor(rnd() * W), y = [FLOOR, FLOOR, LEVEL[0], LEVEL[1], 8][k % 5]; if (y !== FLOOR && y !== 8 && (x < 13 || x > 108)) continue; rect(x, y - (y === 8 ? 0 : 1), 2 + Math.floor(rnd() * 5), 1 + (rnd() < 0.3 ? 1 : 0), rnd() < 0.5 ? P.moss : P.moss2); }
  for (let k = 0; k < 16; k++) { let x = 12 + Math.floor(rnd() * (W - 24)); const n = 8 + Math.floor(rnd() * 34); for (let y = 8; y < 8 + n; y++) { if (rnd() < 0.3) x += rnd() < 0.5 ? -1 : 1; dot(x, y, P.vine); if (rnd() < 0.22) dot(x + (rnd() < 0.5 ? -1 : 1), y, P.moss2); } }
  // the torch's holder
  rect(112, 122, 5, 2, P.ironEdge); rect(113, 124, 3, 8, P.wood); rect(113, 124, 1, 8, P.wood2);
  // the tiger's body: it sits, its back to the right
  const B = { x: 0, y: 0, s: 1, f: 1 };
  poly([[308, 108], [336, 100], [356, 116], [366, 150], [368, FLOOR], [292, FLOOR], [292, 178], [300, 168], [302, 128]], P.stoneMid, B); poly([[308, 108], [322, 104], [316, 150], [306, 172], [300, 168], [302, 128]], P.stone, B);
  poly([[346, 150], [366, 150], [368, FLOOR], [338, FLOOR], [338, 170]], P.stoneDark, B); disc([352, 166], 13, P.stoneMid); disc([352, 166], 8, P.stoneDark); disc([350, 164], 5, P.stoneMid);
  poly([[282, FLOOR], [283, 180], [296, 174], [306, 180], [306, FLOOR]], P.stone, B); for (const x of [287, 292, 297]) rect(x, 183, 1, 5, P.stoneLine);
  { const pts = [[361, 184], [370, 174], [371, 156], [365, 144], [368, 135]]; for (let k = 0; k + 1 < pts.length; k++) capsule(pts[k], pts[k + 1], 2.6, P.stoneMid); for (let k = 0; k + 1 < pts.length; k++) for (const t of [0.25, 0.75]) disc([mix(pts[k][0], pts[k + 1][0], t), mix(pts[k][1], pts[k + 1][1], t)], 2.6, P.stoneDark); disc(pts[4], 2.8, P.stoneDark); } // the tail, ringed, its tip dark
  for (const [x, y, n] of [[309, 114, 8], [314, 134, 10], [324, 108, 9], [329, 132, 11], [341, 110, 9], [346, 134, 10], [357, 126, 9], [318, 158, 8], [331, 160, 7], [360, 150, 8]]) for (let k = 0; k < n; k++) for (let j = 0; j < (k < 2 || k > n - 3 ? 2 : 3); j++) { const q = (y + k) * W + x - (k >> 1) + j; if (bg[q] === P.stoneMid || bg[q] === P.stone) bg[q] = P.stoneLine; } // stripes down its sides
  rect(276, FLOOR - 3, 100, 3, P.stoneDark); rect(276, FLOOR - 3, 100, 1, P.stoneMid);
  for (let k = 0; k < 9; k++) rect(280 + Math.floor(rnd() * 90), [FLOOR - 4, 150, 110][k % 3] - (k % 3 ? 0 : 0), 3 + Math.floor(rnd() * 4), 1, P.moss);
  // the gate in the floor
  rect(GATE.x - 42, FLOOR, 84, 20, P.floorDark); rect(GATE.x - 42, FLOOR, 84, 1, P.ironEdge);
  dst = out;
}
// light: a warm one on the wall, a cold one by the statue; kept as steps so it falls in bands
const LW = new Float32Array(W * H), LC = new Float32Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const b = ((x & 1) * 2 + (y & 1) * 3) % 4 / 4, w = 1 - Math.hypot(x - 178, (y - 104) * 1.35) / 190, c = 1 - Math.hypot(x - 300, (y - 96) * 1.1) / 110; LW[y * W + x] = Math.floor(clamp(w, 0, 1) * 7 + b * 0.9) / 7; LC[y * W + x] = Math.floor(clamp(c, 0, 1) * 5 + b * 0.9) / 5; }

const AMB = new Float32Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const b = ((x & 1) * 2 + (y & 1) * 3) % 4 / 4; AMB[y * W + x] = 0.29 + 0.23 * Math.floor(clamp(1.3 - Math.hypot((x - 170) / 215, (y - 112) / 125), 0, 1) * 8 + b * 0.9) / 8; }
const tint = (i, col, a) => { const c = out[i]; out[i] = (0xff000000 | mix((c >> 16) & 255, (col >> 16) & 255, a) << 16 | mix((c >> 8) & 255, (col >> 8) & 255, a) << 8 | mix(c & 255, col & 255, a)) >>> 0; };

// ------------------------------------------------------------------ the head, which is drawn twice: in stone, and as its shadow
const TONGUE = { rest: [[11, 23.5], [-2, 23.5], [-10, 23.5]], back: [[11, 21], [8, 6.5], [-13, 8.5]], tip: [[10, 20.5], [-11, 20], [-15, 6]] };
const S = { face: -1, open: 0, tw: [1, 0, 0] }; // face -1 looks right, +1 left; open 0..1; the tongue's three shapes by weight
function tonguePts() { const w = S.tw; return [0, 1, 2].map((i) => [0, 1].map((k) => w[0] * TONGUE.rest[i][k] + w[1] * TONGUE.back[i][k] + w[2] * TONGUE.tip[i][k])); }
// The head is a small solid thing made of dots, so that it can truly turn. X runs forward to the nose, Y down, Z to its left;
// the neck is the axis. Each dot of its skin keeps which way it faces, for the light, and what it is made of.
const M = { stone: 1, tooth: 2, tongue: 3, lip: 4, seam: 5, ring: 6, back: 7, dark: 8, groove: 9 };
const TONE = [null, [P.stone, P.stoneMid, P.stoneDark], [P.tooth, P.tooth, C("#b9b5a6")], [P.tongue2, P.tongue, P.tongue], [P.stoneMid, P.stoneDark, P.stoneDark], [P.stoneLine, P.stoneLine, P.stoneLine], [P.tongue2, P.tongue, P.tongue], [P.black, P.black, P.black], [P.stoneLine, P.stoneLine, P.stoneLine], [P.stoneDark, P.stoneLine, P.stoneLine]];
const SHADE = [0, 1, 1, 2, 3, 4, 5, 0, 1, 1]; // what each is in the shadow: the tongue 2, the lips 3, the line between the front teeth 4 (left lit), the throat 5, the back of the mouth light
const sq = (v) => v * v, near = (X, Y, Z, a, b, c, r) => sq(X - a) + sq(Y - b) + sq(Z - c) <= r * r;
const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
const inPoly = (q, x, y) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < q[i][0] + ((y - q[i][1]) / (q[j][1] - q[i][1])) * (q[j][0] - q[i][0])) c = !c; return c; };
const MANE = [[8, -5, 22], [2, 3, 21.5], [-6, 6, 20], [-14, 2, 16]]; // the ruff of fur at each cheek
const band = (v, n) => ((v % n) + n) % n < 1.6;
const TEETH = [[6.8, 2], [0.5, 2], [0.5, 8], [1.2, 9.7], [3, 10.8], [5.8, 11], [6.8, 10]]; // a front tooth: nearly square, only its inner lower corner round
const lipAt = (z, h) => z <= 11 && h >= 0 && h <= 6 && !(z > 8 && h > 3 && sq(z - 8) + sq(h - 3) > 9.5) && !(z < 9 && h < 4); // a lip, by how far it is from the line of the mouth: a soft ring, round at its corners
// how far forward the muzzle comes: round from side to side, a pad either side of the middle, the chin drawn back
const snoutF = (z, Y) => 49 - 0.04 * z * z - 0.03 * sq(Y + 2) + 1.5 * Math.exp(-sq((z - 5) / 3.5)), jawF = (z, Y) => 48 - 0.04 * z * z - 0.05 * Y * Y;
function headAt(X, Y, Z) {
  const z = Math.abs(Z);
  if (X >= 46 && X <= 48 && Y >= 2 && Y <= 11 && ((z <= 0.5 && Y <= 8) || (Y >= 7 && segD(z, Y, 0, 7.8, 3.4, 11.6) <= 0.6))) return M.seam;
  if (X >= 45 && X <= 47 && Y >= 2 && inPoly(TEETH, z, Y)) return M.tooth;
  for (const fx of [42, 36]) if (Y >= 2 && Y <= 7 && sq(X - fx) + sq(z - 10) <= sq(1.9 * (1 - (Y - 2) / 5.5))) return M.tooth;
  if (near(X, Y, z, 34.5, -15.5, 12.8, 2.2) || near(X, Y, z, 48.6, -11, 3.6, 1.6)) return M.dark; // the eyes, the nostrils
  const body = (Y <= 2 && sq((X - 10) / 24) + sq((Y + 12) / 17.5) + sq(Z / 23) <= 1) || (X >= 20 && X <= snoutF(z, Y) && z <= 12 && Y <= 2 && Y >= -14 + Math.max(0, X - 36) * 0.5)
    || sq((X - 45) / 5) + sq((Y + 11.5) / 4.5) + sq(Z / 7.5) <= 1 || (Y <= 2 && near(X, Y, z, 24, -3, 13, 7)) || near(X, Y, z, 31, -15, 10.5, 4.6)
    || sq((X - 1) / 3.6) + sq((Y + 26.5) / 5.6) + sq((z - 15.5) / 5.6) <= 1 || (Y >= 0 && Y <= 26 && sq(X + 7) + Z * Z <= 81)
    || (Math.abs(Y + 20.5) < 4 && Math.hypot(segD(X, z, 36, 4, 28, 16), Y + 20.5 - (z - 6) * -0.15) <= 2.4);
  if (body) {
    if (X >= 38 && X >= snoutF(z, Y) - 2 && lipAt(z, 2 - Y)) return M.lip; // the lips lie on the skin of the muzzle
    if (X > 16 && X < 32 && Y >= -29.8 && Y <= -21.2 && ((z <= 4.5 && (Math.abs(Y + 29) < 0.8 || Math.abs(Y + 25.5) < 0.8 || Math.abs(Y + 22) < 0.8)) || z < 1.2)) return M.groove; // the mark on a tiger's brow
    if (X < 15 && X > -15 && Y < -19 && z > 5 && band(X + 40, 7)) return M.groove; // stripes over the crown,
    if (X < 22 && z > 15 && Y > -18 && Y < 0 && band(Y - X * 0.5 + 60, 7)) return M.groove; // down the cheeks,
    if (X < 3 && Y > 4 && band(Y + X * 0.3, 6)) return M.groove; // and round the neck
    return M.stone;
  }
  for (const m of MANE) if (near(X, Y, z, m[0], m[1], m[2], 5)) return band(Y - X * 0.5 + 60, 7) ? M.groove : M.stone;
  return 0;
}
function jawAt(X, Y, Z) { // the jaw, measured from its own top
  const z = Math.abs(Z);
  if (Y <= 0 && Y >= -4 && sq(X - 43) + sq(z - 9.5) <= sq(1.8 * (1 + Y / 4.5))) return M.tooth;
  if (!(X >= 0 && X <= jawF(z, Y) && z <= 12 && Y >= 0 && Y <= 10 && Y <= 8 + (48 - X) * 0.25)) return 0;
  return X >= 38 && X >= jawF(z, Y) - 2 && lipAt(z, Y) ? M.lip : M.stone;
}
function solid(fn, b) { // the skin of a shape: for each dot of it, where it is, which way it faces, what it is
  const nx = b[1] - b[0] + 3, ny = b[3] - b[2] + 3, nz = b[5] - b[4] + 3, g = new Uint8Array(nx * ny * nz), o = [];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) g[(k * ny + j) * nx + i] = fn(b[0] + i - 1, b[2] + j - 1, b[4] + k - 1);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const m = g[(k * ny + j) * nx + i]; if (!m) continue; let ax = 0, ay = 0, az = 0, open = false;
    for (let c = -1; c <= 1; c++) for (let d = -1; d <= 1; d++) for (let a = -1; a <= 1; a++) if (!g[((k + c) * ny + j + d) * nx + i + a]) { ax += a; ay += d; az += c; if (Math.abs(a) + Math.abs(d) + Math.abs(c) === 1) open = true; }
    if (!open) continue; const l = Math.hypot(ax, ay, az) || 1; o.push(b[0] + i - 1, b[2] + j - 1, b[4] + k - 1, ax / l, ay / l, az / l, m);
  }
  return new Float32Array(o);
}
const HEADV = solid(headAt, [-26, 50, -43, 28, -31, 31]), JAWV = solid(jawAt, [-1, 49, -5, 15, -13, 13]);
function bend(p) { // a tongue does not fold: its corner is taken round
  const [a, b, c] = p, la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, r = Math.min(8, la * 0.6, lc * 0.6), A = [b[0] + ((a[0] - b[0]) * r) / la, b[1] + ((a[1] - b[1]) * r) / la], B = [b[0] + ((c[0] - b[0]) * r) / lc, b[1] + ((c[1] - b[1]) * r) / lc], o = [a];
  for (let k = 0; k <= 6; k++) { const u = k / 6, v = 1 - u; o.push([v * v * A[0] + 2 * u * v * b[0] + u * u * B[0], v * v * A[1] + 2 * u * v * b[1] + u * u * B[1]]); } o.push(c); return o;
}
let moving = null, movingKey = "";
function movers(jt) { // what changes shape: the tongue, the throat, and the back of the mouth
  const key = S.tw.map((v) => v.toFixed(3)).join() + jt.toFixed(2); if (key === movingKey) return moving; movingKey = key;
  const t = bend(tonguePts().map((q) => [14 - q[0], q[1]])), wide = clamp((S.open - 0.5) * 2, 0, 1), r = 4.8 * wide, o = [];
  const tongue = solid((X, Y, Z) => { if (Y < 2 || Y >= jt) return 0; for (let i = 0; i + 1 < t.length; i++) if (Math.hypot(segD(X, Y, t[i][0], t[i][1], t[i + 1][0], t[i + 1][1]), Z) <= 3 - (0.9 * i) / (t.length - 2)) return M.tongue; return 0; }, [-2, 33, 1, 25, -3, 3]); // thick at its root, thinner at its tip
  for (let Y = 2; Y < jt; Y++) for (let Z = -12; Z <= 12; Z++) { o.push(1, Y, Z, 1, 0, 0, M.back); const d = Math.hypot(Z, Y - 16); if (wide > 0.05 && d <= r && d >= r - 2.1) o.push(3, Y, Z, 1, 0, 0, M.ring, 2, Y, Z, 1, 0, 0, M.ring); }
  moving = new Float32Array(tongue.length + o.length); moving.set(tongue); moving.set(o, tongue.length); return moving;
}
const zb = new Float32Array(W * H);
function cast(v, T, c, s, dy, jt, shade) { // throw one shape's dots at the picture, the nearest winning
  const k0 = shade ? -1 : 0, k1 = shade ? 1 : 1;
  for (let i = 0; i < v.length; i += 7) {
    const m = v[i + 6], Y = v[i + 1] + dy; if (jt !== null && (m === M.tooth || m === M.seam) && Y >= jt) continue; // the upper teeth go behind the closing jaw
    const nx = v[i + 3], nz = v[i + 5], nd = nx * s + nz * c; if (nd < (m === M.ring || m === M.back ? 0.3 : -0.3)) continue; // the throat is seen only from before it
    const X = v[i], Z = v[i + 2], d = X * s + Z * c + (m === M.seam ? 2 : 0), px = Math.round(T.x + (-(X - T.px) * c + Z * s) * T.s), py = Math.round(T.y + Y * T.s);
    let val; if (shade) val = SHADE[m]; else { const l = -0.5 * (-nx * c + nz * s) - 0.65 * v[i + 4] + 0.57 * nd; val = TONE[m][l > 0.3 ? 0 : l > -0.2 ? 1 : 2]; }
    for (let b = k0; b <= k1; b++) for (let a = k0; a <= k1; a++) { const x = px + a, y = py + b; if (x < clip[0] || x >= clip[2] || y < clip[1] || y >= clip[3]) continue; const q = y * W + x; if (d > zb[q]) { zb[q] = d; dst[q] = val; } }
  }
}
function head(T, c, s, shade) {
  const jt = 2 + 20 * S.open; zb.fill(-1e9); cast(HEADV, T, c, s, 0, jt, shade); cast(JAWV, T, c, s, jt, null, shade); cast(movers(jt), T, c, s, 0, null, shade);
  if (shade) return; // in stone, a dark line where one part stands before another
  for (let y = Math.max(1, T.y - 46); y < Math.min(H - 1, T.y + 42); y++) for (let x = Math.max(1, T.x - 58); x < Math.min(W - 1, T.x + 58); x++) { const q = y * W + x, d = zb[q]; if (d < -1e8) continue; if (Math.max(zb[q + 1], zb[q - 1], zb[q + W], zb[q - W]) - d > 6) out[q] = P.stoneLine; }
}

// ------------------------------------------------------------------ the wheels and the one who turns them
const STEP = 150 * RAD;
const wheels = [ // each: where it is, how far it turns, and where it rests when let go
  { name: "head", y: LEVEL[0], lo: 0, hi: 2 * Math.PI, rests: [0, Math.PI, 2 * Math.PI], hub: "stone" },
  { name: "tongue", y: LEVEL[1], lo: -STEP, hi: STEP, rests: [-STEP, 0, STEP], hub: "tongue" },
  { name: "jaw", y: LEVEL[2], lo: 0, hi: 2 * STEP, rests: [0, STEP, 2 * STEP], hub: "tooth" },
].map((w) => ({ ...w, cy: w.y - 18, a: 0, to: null }));
const G = Object.fromEntries(wheels.map((w) => [w.name, w]));
G.jaw.a = 0.5 * STEP; // it begins with its mouth a little open, between two rests, so that no single wheel shows a mark at once
const man = { x: 150, y: FLOOR, dir: 1, at: null, goal: null, step: 0, state: "idle", cheer: 0, held: false, eaten: false };
let fin = 0, bird = null; const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, INK = C("#100f1a"), SHEEN = C("#4a78d0"), TAKE = 3.2, DROP = 5.5;
function birdAt(t) { // where the magpie is, and which way it flies
  const mx = GATE.x - 64, pts = [[0.8, GATE.x, FLOOR + 6], [2.0, 168, 138], [TAKE, mx, FLOOR - 25], [DROP, 258, 64], [7.2, 150, 24], [8.6, 40, -14]];
  if (t < pts[0][0] || t > 8.6) return null;
  for (let k = 0; k + 1 < pts.length; k++) if (t <= pts[k + 1][0]) { const a = pts[k], b = pts[k + 1], e = ease((t - a[0]) / (b[0] - a[0])), lift = k === 2 ? -34 * Math.sin(e * Math.PI) : 0; return [mix(a[1], b[1], e), mix(a[2], b[2], e) + lift, Math.sign(b[1] - a[1]) || 1]; }
  return null;
}
function drawBird(b) {
  const x = Math.round(b[0]), y = Math.round(b[1]), d = b[2], f = Math.floor(clock * 10) % 2, r = (dx, dy, w, h, c) => rect(d > 0 ? x + dx : x - dx - w + 1, y + dy, w, h, c);
  r(-15, -2, 10, 1, SHEEN); r(-14, -1, 9, 1, INK); r(-12, 0, 6, 1, INK); // a long tail with a blue shine
  r(-5, -3, 9, 6, INK); r(-4, 1, 7, 3, P.tooth); r(-5, -3, 9, 1, SHEEN); // the back dark, the belly white
  r(4, -5, 4, 4, INK); r(8, -3, 3, 1, P.iron); r(6, -4, 1, 1, P.tooth); // head, beak, eye
  if (f) { r(-4, -10, 6, 7, INK); r(-3, -10, 4, 3, P.tooth); r(-5, -7, 1, 3, SHEEN); } else { r(-4, 0, 6, 7, INK); r(-3, 4, 4, 3, P.tooth); r(-5, 1, 1, 3, SHEEN); } // the wing, white at its end
  r(-1, 4, 1, 3, P.iron); r(2, 4, 1, 3, P.iron);
}
let held = null, keyTurn = 0, clock = 0, ticks = 0;
function walk(dt) {
  if (man.held) { man.step += dt; man.at = null; man.state = "idle"; return; }
  const g = man.goal, gx = g ? STAND : man.x, gy = g ? g.y : man.y, v = 95 * dt; man.at = null;
  if (man.done) { const d = GATE.x - 64 - man.x; if (Math.abs(man.y - FLOOR) > 0.5) climbTo(FLOOR, v); else if (Math.abs(d) > 1) { man.x += Math.sign(d) * Math.min(v, Math.abs(d)); man.dir = Math.sign(d); man.state = "run"; } else { man.dir = 1; man.state = "cheer"; } man.step += dt; return; }
  if (Math.abs(man.y - gy) > 0.5) climbTo(gy, v);
  else if (Math.abs(man.x - gx) > 0.5) { man.y = gy; const d = gx - man.x; man.x += Math.sign(d) * Math.min(v, Math.abs(d)); man.dir = Math.sign(d); man.state = "run"; }
  else { man.dir = -1; man.at = g; man.state = g && (held === g || keyTurn || g.to !== null) ? "crank" : "idle"; }
  man.step += dt;
}
function climbTo(gy, v) { const d = LAD - man.x; if (Math.abs(d) > 0.5) { man.x += Math.sign(d) * Math.min(v, Math.abs(d)); man.dir = Math.sign(d); man.state = "run"; } else { man.x = LAD; man.y += Math.sign(gy - man.y) * Math.min(v * 0.8, Math.abs(gy - man.y)); man.state = "climb"; } }
function drawMan() {
  if (man.eaten) return;
  const x = Math.round(man.x), d = man.dir, f = Math.floor(man.step * 9) % 2, hopY = man.state === "cheer" ? Math.round(4 * Math.abs(Math.sin(man.step * 7))) : 0, y = Math.round(man.y) - hopY, r = (dx, dy, w, h, c) => rect(d > 0 ? x + dx : x - dx - w + 1, y + dy, w, h, c);
  const climb = man.state === "climb", run = man.state === "run", l = run || climb ? f : 0;
  r(-2, -5 + l, 2, 5 - l, P.pants); r(1, -5 + (1 - l) * (run || climb ? 1 : 0), 2, 5 - (1 - l) * (run || climb ? 1 : 0), P.pants); r(-2, -1, 2, 1, P.boot); r(1, -1, 2, 1, P.boot);
  r(-3, -11, 6, 6, P.shirt); r(-3, -7, 6, 1, P.shirt2); r(-5, -11, 2, 5, P.pack); r(-2, -14, 5, 3, P.skin); r(2, -13, 1, 1, P.black);
  r(-4, -15, 9, 1, P.hat2); r(-2, -17, 5, 2, P.hat); r(-2, -16, 5, 1, P.hat2);
  if (man.state === "crank" && man.at) { const a = man.at.a, hx = Math.round(GEARS_X + 15 * Math.cos(a)), hy = Math.round(man.at.cy + 15 * Math.sin(a)); for (let k = 0; k <= 8; k++) dot(Math.round(mix(x - 3, hx, k / 8)), Math.round(mix(y - 9, hy, k / 8)), k < 5 ? P.shirt : P.skin); }
  else if (man.state === "cheer") { r(-4, -15 + f, 1, 5, P.skin); r(3, -15 + f, 1, 5, P.skin); } else if (climb) { r(3, -13 + f * 2, 1, 3, P.skin); r(-4, -12 - f * 2, 1, 3, P.skin); } else r(3, -10 + (run ? f : 0), 1, 4, P.skin);
}

// ------------------------------------------------------------------ the two marks, the gate, and the dust of light
const seg = (pts) => (x, y, c) => { for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = [pts[k], pts[k + 1]]; rect(x + Math.min(a[0], b[0]), y + Math.min(a[1], b[1]), Math.abs(b[0] - a[0]) + 2, Math.abs(b[1] - a[1]) + 2, c); } };
const side = (k) => () => S.face > 0.97 && S.open > 0.97 && S.tw[k] > 0.97, ahead = (lo, hi, flat) => () => Math.abs(S.face) < 0.03 && S.open >= lo && S.open <= hi && (!flat || S.tw[0] > 0.97); // from the front the tongue must lie flat, or it is in the way
const MARKS = [ // each: its sound, when the head shows it, which part of the shadow it is, and how it is cut in stone
  { name: "m", is: ahead(0, 0.03), mv: 3, glyph: seg([[3, 3], [10, 3], [10, 9], [3, 9], [3, 3]]) },
  { name: "g", is: side(1), mv: 2, glyph: seg([[2, 3], [10, 3], [10, 10]]) },
  { name: "o", is: ahead(0.97, 1, true), mv: 5, glyph: (x, y, c) => { for (let j = 0; j < 13; j++) for (let i = 0; i < 14; i++) { const d = Math.hypot(i + 0.5 - 7, j + 0.5 - 6.5); if (d > 2.4 && d <= 4.5) dot(x + i, y + j, c); } } },
  { name: "n", is: side(2), mv: 2, glyph: seg([[3, 2], [3, 9], [11, 9]]) },
  { name: "s", is: ahead(0.47, 0.53, true), mv: 4, glyph: (x, y, c) => { rect(x + 6, y + 2, 2, 3, c); for (let k = 0; k <= 5; k++) { rect(x + 5 - Math.round(k * 0.7), y + 5 + k, 2, 1, c); rect(x + 7 + Math.round(k * 0.7), y + 5 + k, 2, 1, c); } } },
].map((m, i) => ({ ...m, lit: false, gx: [186, 86, 232, 122, 274][i], gy: [170, 20, 17, 34, 26][i], x: GATE.x - 39 + i * 16, slide: Math.sign(i - 2), sound: new Audio("mouth/say/" + m.name + ".m4a"), was: false, glow: 0 }));
// The wall is carved all over, faintly, with old signs: most mean nothing here. A mark that is found shows clear among them.
const path = (...lines) => (x, y, c) => { for (const pts of lines) for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = [pts[k], pts[k + 1]], n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) || 1; for (let j = 0; j <= n; j++) rect(x + Math.round(mix(a[0], b[0], j / n)), y + Math.round(mix(a[1], b[1], j / n)), 2, 2, c); } };
const spots = (...at) => (x, y, c) => { for (const q of at) rect(x + q[0], y + q[1], 2, 2, c); };
const OLD = [
  path([[2, 8], [5, 3], [8, 8], [11, 3]]), path([[7, 2], [11, 10], [2, 10], [7, 2]]), path([[6, 2], [6, 10]], [[2, 6], [10, 6]]), path([[2, 4], [4, 3], [6, 5], [8, 3], [10, 5]], [[2, 8], [4, 7], [6, 9], [8, 7], [10, 9]]),
  path([[3, 5], [10, 5]], [[3, 5], [3, 9]], [[9, 5], [9, 9]], [[10, 5], [12, 3]], [[3, 5], [1, 3]]), path([[3, 3], [3, 9]], [[6, 3], [6, 9]], [[9, 3], [9, 9]]), path([[2, 9], [10, 9]], [[2, 9], [2, 4]], [[6, 9], [6, 4]], [[10, 9], [10, 4]]),
  path([[6, 2], [10, 6], [6, 10], [2, 6], [6, 2]]), path([[3, 3], [9, 9]], [[9, 3], [3, 9]]), spots([3, 8], [9, 8], [6, 3]), spots([6, 5], [6, 1], [6, 9], [2, 5], [10, 5], [3, 2], [9, 2], [3, 8], [9, 8]),
];
const CRACK = [], HOLES = [[153, 41], [241, 145], [89, 25]], FOG = C("#7a74a0");
{
  const cut = C("#201c31"), rim = C("#443d5e"), dark = C("#120f1c"), web = C("#4b4664"), stone = new Set([...P.wall, P.mortar]), on = (x, y) => x > 10 && x < W - 11 && y > 7 && y < FLOOR && stone.has(bg[Math.round(y) * W + Math.round(x)]);
  dst = bg;
  // stones fallen out of the wall, cracks running through it, chains and webs left hanging
  for (const [x, y] of HOLES) { rect(x, y, 15, 7, dark); rect(x, y, 15, 1, P.black); }
  for (const [sx, sy, dx, dy, n] of [[262, 8, -0.5, 1, 62], [176, FLOOR - 1, -0.4, -1, 46], [214, FLOOR - 1, 0.5, -1, 52], [36, 8, 0.3, 1, 40], [300, 8, 0.2, 1, 26], [120, FLOOR - 1, -0.2, -1, 30]]) {
    let x = sx, y = sy; const put = (x, y) => { if (on(x, y)) { const q = Math.round(y) * W + Math.round(x); bg[q] = dark; CRACK.push(q); } };
    for (let k = 0; k < n; k++) { put(x, y); y += dy; x += dx + (rnd() < 0.45 ? (rnd() < 0.5 ? -1 : 1) : 0); if (rnd() < 0.1) { let bx = x, by = y; const d = rnd() < 0.5 ? -1 : 1; for (let j = 0; j < 7; j++) { bx += d; by += dy * (rnd() < 0.5 ? 1 : 0); put(bx, by); } } }
  }
  for (const [x, len] of [[136, 22], [246, 34], [290, 16]]) { for (let y = 8; y < 8 + len; y++) dot(x, y, (y & 3) < 2 ? P.ironEdge : P.ironDark); rect(x - 1, 8 + len, 3, 1, P.ironEdge); dot(x + 1, 9 + len, P.ironEdge); dot(x, 10 + len, P.ironEdge); }
  for (const [cx, d] of [[10, 1], [W - 11, -1]]) { for (const r of [6, 11, 16, 22]) for (let a = 0; a <= 90; a += 3) { const x = cx + d * r * Math.cos(a * RAD) * (1 - 0.12 * Math.sin(a * 4 * RAD)), y = 8 + r * Math.sin(a * RAD) * (1 - 0.12 * Math.sin(a * 4 * RAD)); if (on(x, y)) dot(Math.round(x), Math.round(y), web); } for (const a of [12, 45, 78]) for (let r = 0; r < 24; r++) { const x = cx + d * r * Math.cos(a * RAD), y = 8 + r * Math.sin(a * RAD); if (on(x, y)) dot(Math.round(x), Math.round(y), web); } }
  dst = out;
  // the signs, scattered: on the lit wall, behind the scaffold, by the statue
  const cells = MARKS.map((m) => [m.gx, m.gy, m.glyph]); [[128, 14], [158, 26], [200, 22], [252, 32], [254, 64], [252, 136], [126, 142], [156, 164], [216, 160], [242, 168], [160, 74], [204, 54], [224, 112], [168, 118], [18, 22], [88, 84], [84, 150], [346, 36]].forEach((q, k) => cells.push([q[0], q[1], OLD[k % OLD.length]]));
  for (const [gx, gy, draw] of cells) { // cut into the stone, worn away here and there, and never over what grows on the wall
    const was = bg.slice(), keep = clip; dst = bg; clip = [gx, gy, gx + 15, gy + 14]; draw(gx, gy, cut); clip = keep; dst = out;
    for (let y = gy; y < gy + 14; y++) for (let x = gx; x < gx + 15; x++) { const q = y * W + x; if (bg[q] !== cut || was[q] === cut) continue; if (!stone.has(was[q]) || rnd() < 0.16) { bg[q] = was[q]; continue; } if (was[q + W] !== cut && bg[q + W] !== cut && stone.has(was[q + W]) && rnd() < 0.5) bg[q + W] = rim; }
  }
  // a great wheel cut in the wall, where the shadow falls
  for (let y = 12; y < FLOOR; y++) for (let x = 112; x < 280; x++) { const d = Math.hypot(x + 0.5 - 194, y + 0.5 - 98), t = (((Math.atan2(y - 98, x - 194) * 12) / Math.PI) % 1 + 1) % 1, q = y * W + x; if ((Math.abs(d - 75) < 0.7 || (Math.abs(d - 71.5) < 2.2 && t < 0.07) || (Math.abs(d - 66) < 0.6 && t > 0.5)) && stone.has(bg[q]) && rnd() > 0.22) bg[q] = cut; }
}
const motes = []; let gate = 0, done = false, flash = 0;
function plate(m, post) { // the outer plates slide apart; the middle one sinks. Each holds only a small stone, lit when its mark is found
  const x = Math.round(m.x + m.slide * gate * 17), y = GATE.y + (m.slide ? 0 : Math.round(gate * 13)), keep = clip; clip = [0, 0, W, GATE.y + 13];
  if (!post) { rect(x, y, 14, 13, P.stoneDark); rect(x, y, 14, 1, P.stoneMid); rect(x, y + 12, 14, 1, P.stoneLine); rect(x + 5, y + 5, 4, 3, P.floorDark); }
  if (m.lit) rect(x + 6, y + 6, 2, 1, post ? P.cyan : P.cyan2); clip = keep;
}
let audio = null; const wake = () => { if (!audio) try { audio = new AudioContext(); hum(); } catch {} };
function hum() { // a low sound under everything, very quiet
  const all = audio.createGain(); all.gain.value = 0; all.connect(audio.destination); all.gain.setTargetAtTime(0.03, audio.currentTime, 3);
  for (const [f, v] of [[55, 0.6], [82.6, 0.4], [110.8, 0.3], [165.3, 0.12]]) { const o = audio.createOscillator(), g = audio.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.value = v; o.connect(g).connect(all); o.start(); }
  const l = audio.createOscillator(), lg = audio.createGain(); l.frequency.value = 0.11; lg.gain.value = 0.012; l.connect(lg).connect(all.gain); l.start();
}
function tick(f = 620, len = 0.03, vol = 0.05, type = "square") { if (!audio) return; const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.0005, audio.currentTime + len); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + len); }

// ------------------------------------------------------------------ one moment
const mask = new Uint8Array(W * H), glowAt = [];
let leftRoom = false;
function frame(dt) {
  if (leftRoom) return;
  clock += dt;
  // the wheels: held and turned, or going to rest
  for (const w of wheels) {
    const before = w.a; if (w.to !== null && held !== w) { w.a += (w.to - w.a) * (1 - Math.exp(-dt * 9)); if (Math.abs(w.to - w.a) < 0.004) { w.a = w.to; w.to = null; } }
    if (man.at === w && keyTurn && !held) { w.to = null; w.a = clamp(w.a + keyTurn * 2.8 * dt, w.lo, w.hi); }
    if (Math.floor(before / (20 * RAD)) !== Math.floor(w.a / (20 * RAD))) tick(w === G.head ? 300 : w === G.tongue ? 520 : 400, 0.025, 0.04);
  }
  walk(dt);
  S.face = -Math.cos(G.head.a / 2); S.open = G.jaw.a / (2 * STEP); const u = G.tongue.a / STEP; S.tw = [1 - Math.abs(u), Math.max(0, -u), Math.max(0, u)];
  const th = Math.acos(clamp(S.face, -1, 1)), co = Math.cos(th), si = Math.sin(th), HT = { x: HEAD.x + 14, y: HEAD.y, s: 1, px: 0 }; // it turns about its neck
  out.set(bg);
  // the shadow on the wall
  mask.fill(0); dst = mask; clip = WALL; head({ x: SHADOW.x, y: SHADOW.y, s: SHADOW.s, px: 14 }, co, si, true); dst = out; clip = [0, 0, W, H]; glowAt.length = 0;
  const match = (done && fin > 0 ? null : MARKS.find((m) => m.is())) || null, mv = match ? match.mv : -1;
  for (let y = WALL[1]; y < WALL[3]; y++) for (let x = WALL[0]; x < WALL[2]; x++) { const i = y * W + x, m = mask[i]; if (m === mv) glowAt.push(i); if (!m || m === 4) continue; const c = out[i], f = 1; out[i] = (0xff000000 | (((c >> 16) & 255) * 0.56 * f) << 16 | (((c >> 8) & 255) * 0.44 * f) << 8 | ((c & 255) * 0.42 * f)) >>> 0; }
  // chains along the roof, the wheels, the head, the gate, the man
  wheels.forEach((w, k) => { const y = 9 + k * 2, off = Math.floor(w.a * 6); for (let x = GEARS_X; x < HEAD.x + 20; x++) if ((((x - off) % 4) + 4) % 4 < 2) dot(x, y, P.ironEdge); for (let yy = y; yy < w.cy - 17; yy++) if ((((yy + off) % 4) + 4) % 4 < 2) dot(GEARS_X - 6 + k * 6, yy, P.ironEdge); for (let yy = y; yy < HEAD.y - 34; yy++) if ((((yy - off) % 4) + 4) % 4 < 2) dot(HEAD.x + 14 + k * 3, yy, P.ironEdge); });
  for (const w of wheels) { gear(GEARS_X, w.cy, 17, 10, w.a, P.iron, P.ironEdge, P.ironDark); disc([GEARS_X, w.cy], 3, P[w.hub]); const hx = GEARS_X + 15 * Math.cos(w.a), hy = w.cy + 15 * Math.sin(w.a); disc([hx, hy], 2.2, P.wood2); disc([hx, hy], 1, P.woodDark); }
  head(HT, co, si, false);
  if (gate > 0) { rect(GATE.x - 17, GATE.y, 34, 13, P.black); } MARKS.forEach((m) => plate(m, false)); rect(GATE.x - 42, GATE.y + 13, 84, 1, P.ironEdge);
  // the end of the room
  if (done && gate >= 1) {
    const b4 = fin; fin += dt; const b = birdAt(fin);
    if (b4 < 0.3 && fin >= 0.3) { G.head.to = 2 * Math.PI; G.tongue.to = 0; G.jaw.to = 2 * STEP; } // it turns to the room and gapes
    if (b4 < 0.8 && fin >= 0.8) tick(1500, 0.08, 0.05, "square"); if (b && Math.floor(b4 * 5) !== Math.floor(fin * 5)) tick(180, 0.03, 0.02, "triangle");
    if (fin >= TAKE && fin < DROP && b) { man.held = true; man.x = b[0]; man.y = b[1] + 24; man.dir = 1; if (b4 < TAKE) { tick(1400, 0.06, 0.06, "square"); tick(1700, 0.09, 0.05, "square"); } }
    if (fin >= DROP && !man.eaten) { const u = (fin - DROP) / 0.6; man.x = mix(258, 294, u); man.y = 88 + 4 * u + 22 * u * u; if (man.x > 279) { man.eaten = true; G.jaw.to = 0; flash = 0.9; tick(70, 0.5, 0.12, "sawtooth"); } }
    drawMan(); bird = b;
  } else drawMan();
  // light
  const fl = (0.93 + 0.07 * Math.sin(clock * 11) * Math.sin(clock * 7.3)) * (1 - 0.28 * Math.pow(Math.max(0, Math.sin(clock * 0.41)), 30) * (0.6 + 0.4 * Math.sin(clock * 27))), // now and then the flame nearly fails
     eye = 0.75 + 0.25 * Math.sin(clock * 2.4) + flash;
  for (let i = 0; i < W * H; i++) { const c = out[i], w = LW[i] * fl, k = LC[i] * eye, a = AMB[i]; out[i] = (0xff000000 | Math.min(255, ((c >> 16) & 255) * (a + 0.6 * w + 0.7 * k)) << 16 | Math.min(255, ((c >> 8) & 255) * (a * 0.85 + 0.82 * w + 0.58 * k)) << 8 | Math.min(255, (c & 255) * (a * 0.88 + 1.0 * w + 0.24 * k))) >>> 0; }
  // what the room does by itself: light in the cracks, stronger with each mark found; mist on the floor; dust in the torchlight; something that watches
  const found = MARKS.filter((m) => m.lit).length;
  for (let j = 0; j < CRACK.length; j++) tint(CRACK[j], P.cyan, (0.08 + 0.13 * found) * (0.6 + 0.4 * Math.sin(clock * 1.6 + j * 0.21)));
  for (let y = FLOOR - 8; y < FLOOR; y++) for (let x = 10; x < W - 10; x++) if (((x + y) & 1) === 0 && Math.sin(x * 0.07 + clock * 0.4 + y * 0.9) + Math.sin(x * 0.023 - clock * 0.25) > 1.25 - (y - FLOOR + 8) * 0.09) tint(y * W + x, FOG, 0.3);
  for (let k = 0; k < 26; k++) { const x = Math.round(120 + (((k * 47.3 + clock * (2 + (k % 3)) + 5 * Math.sin(clock * 0.6 + k)) % 150) + 150) % 150), y = Math.round(14 + (((k * 61.7 - clock * (3 + (k % 4))) % 170) + 170) % 170), i = y * W + x; if (LW[i] > 0.3 && !mask[i] && Math.sin(clock * 2 + k * 1.7) > -0.3) tint(i, P.flame, 0.4 * LW[i]); }
  { const b = clock % 13; if (b > 8 && b < 9.6 && !(b > 8.7 && b < 8.85)) { const [hx, hy] = HOLES[0]; tint((hy + 3) * W + hx + 5, P.flame2, 0.75); tint((hy + 3) * W + hx + 9, P.flame2, 0.75); } }
  if (bird) drawBird(bird); // it is seen even in the dark
  // what shines by itself: the flame, the eye, a found mark, the dust
  const fy = Math.round(Math.sin(clock * 13) * 0.8); rect(113, 116 + fy, 3, 6 - fy, P.flame2); rect(114, 114 + fy, 1, 3, P.flame2); rect(114, 118, 1, 4, P.flame); dot(113 + (Math.floor(clock * 9) % 3), 112 + fy, P.flame2);
  for (const z of [13.5, -13.5]) { const d = 35.5 * si + z * co, e = [HT.x - 35.5 * co + z * si, HT.y - 15.5]; if (zb[Math.round(e[1]) * W + Math.round(e[0])] > d + 3) continue; rect(Math.round(e[0]) - 1, Math.round(e[1]) - 1, 2, 2, P.cyan); dot(Math.round(e[0]) - 2, Math.round(e[1]), P.cyan2); dot(Math.round(e[0]) + 1, Math.round(e[1]) - 2, P.cyan2); }
  if (match) { const p = 0.5 + 0.5 * Math.sin(clock * 8); for (const i of glowAt) { const x = i % W, y = (i / W) | 0, edge = !(mask[i - 1] === mv && mask[i + 1] === mv && mask[i - W] === mv && mask[i + W] === mv); out[i] = edge ? P.cyan : ((x + y + Math.floor(clock * 6)) % 3 === 0 && p > 0.3 ? P.cyan : P.cyan2); } }
  for (const m of MARKS) {
    const on = match === m; if (on && !m.was) { m.sound.currentTime = 0; m.sound.play().catch(() => {}); flash = 0.6; if (!m.lit) for (let k = 0; k < 40 && glowAt.length; k++) { const i = glowAt[Math.floor(Math.random() * glowAt.length)]; motes.push({ x: i % W, y: (i / W) | 0, t: -k * 0.02, m }); } } m.was = on;
    plate(m, true); if (m.lit) { m.glyph(m.gx, m.gy, P.cyan2); const keep = clip; clip = [0, 0, W, m.gy + 7 + Math.round(3 * Math.sin(clock * 2 + m.gx))]; m.glyph(m.gx, m.gy, P.cyan); clip = keep; }
  }
  flash = Math.max(0, flash - dt * 1.5);
  for (let k = motes.length - 1; k >= 0; k--) { const o = motes[k]; o.t += dt * 1.1; if (o.t < 0) continue; const t = Math.min(1, o.t), e = t * t * (3 - 2 * t), x = mix(o.x, o.m.gx + 7, e) + 10 * Math.sin(t * Math.PI) * Math.sin(k), y = mix(o.y, o.m.gy + 6, e) - 14 * Math.sin(t * Math.PI); dot(Math.round(x), Math.round(y), k % 3 ? P.cyan : P.cyan2); if (t >= 1) { if (!o.m.lit) { o.m.lit = true; tick(880, 0.25, 0.06, "sine"); } motes.splice(k, 1); } }
  if (!done && MARKS.every((m) => m.lit) && !motes.length) { done = true; man.done = true; held = null; tick(110, 1.2, 0.08, "sawtooth"); }
  if (done && gate < 1) { gate = Math.min(1, gate + dt * 0.55); if (Math.floor(gate * 30) !== ticks) { ticks = Math.floor(gate * 30); tick(90 + Math.random() * 30, 0.06, 0.05, "sawtooth"); } }
  if (gate > 0) for (let y = GATE.y; y < GATE.y + 13; y++) for (let x = GATE.x - Math.round(gate * 17); x < GATE.x + Math.round(gate * 17); x++) { const d = Math.abs(x - GATE.x) / 17; if ((y - GATE.y) % 4 === 3) out[y * W + x] = P.cyan2; else if (d < 0.35 + 0.1 * Math.sin(clock * 5 + y)) out[y * W + x] = P.cyan; } // light from below, and steps
  if (gate > 0.6) for (let k = 0; k < 14; k++) { const t = (clock * 0.5 + k / 14) % 1; dot(Math.round(GATE.x + 14 * Math.sin(k * 2.4 + t * 2)), Math.round(GATE.y - t * 60), t < 0.6 ? P.cyan : P.cyan2); }
  if (man.eaten) { const k = 1 - clamp((fin - DROP - 1.4) / 1.4, 0, 1); if (k < 1) for (let i = 0; i < W * H; i++) { const c = out[i]; out[i] = (0xff000000 | (((c >> 16) & 255) * k) << 16 | (((c >> 8) & 255) * k) << 8 | ((c & 255) * k)) >>> 0; } }
  ctx.putImageData(img, 0, 0);
  if (man.eaten && fin - DROP > 3.1) { leftRoom = true; if (window.enterMaw) window.enterMaw(); else location.href = "maw.html"; } // and then he is inside
}
let last = performance.now();
(function loop(t) { const dt = Math.min(0.04, Math.max(0, (t - last) / 1000) || 0); last = t; frame(dt); requestAnimationFrame(loop); })(last);
let turned = false, zoom = 1; // on an upright phone the picture lies on its side, so that it is still large
const size = () => { turned = innerHeight > innerWidth * 1.15; const a = turned ? innerHeight : innerWidth, b = turned ? innerWidth : innerHeight, k = Math.min(a / W, b / H), d = Math.max(2, devicePixelRatio || 1); zoom = Math.max(1, Math.floor(k * d)) / d; if (zoom > k) zoom = k; cv.style.width = W * zoom + "px"; cv.style.height = H * zoom + "px"; cv.style.transform = "translate(-50%, -50%)" + (turned ? " rotate(90deg)" : ""); }; size(); addEventListener("resize", size);

// ------------------------------------------------------------------ hands
const at = (e) => { const dx = e.clientX - innerWidth / 2, dy = e.clientY - innerHeight / 2; return turned ? [dy / zoom + W / 2, -dx / zoom + H / 2] : [dx / zoom + W / 2, dy / zoom + H / 2]; };
const over = (e) => { const [x, y] = at(e); return wheels.find((w) => Math.hypot(x - GEARS_X, y - w.cy) < 23) || null; };
const rest = (w) => { w.to = w.rests.reduce((a, b) => (Math.abs(b - w.a) < Math.abs(a - w.a) ? b : a)); };
cv.onpointerdown = (e) => { wake(); cv.focus(); if (done) return; const w = over(e); if (!w) return; const [x, y] = at(e); held = w; man.goal = w; w.grip = Math.atan2(y - w.cy, x - GEARS_X); try { cv.setPointerCapture(e.pointerId); } catch {} };
cv.onpointermove = (e) => {
  if (!held) { cv.style.cursor = !done && over(e) ? "grab" : "default"; return; }
  const [x, y] = at(e), g = Math.atan2(y - held.cy, x - GEARS_X), d = Math.atan2(Math.sin(g - held.grip), Math.cos(g - held.grip)); held.grip = g; if (man.at === held) { held.to = null; held.a = clamp(held.a + d, held.lo, held.hi); } // it turns only once he has hold of it
};
cv.onpointerup = cv.onpointercancel = () => { if (held) rest(held); held = null; };
addEventListener("keydown", (e) => { wake(); if (done) return; const n = "123".indexOf(e.key); if (n >= 0) { man.goal = wheels[n]; return; } if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); if (!man.goal) man.goal = wheels[2]; keyTurn = e.key === "ArrowLeft" ? -1 : 1; } });
addEventListener("keyup", (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { keyTurn = 0; if (man.goal) rest(man.goal); } });
window.Room = { S, G, MARKS, man, frame, get fin() { return fin; }, get done() { return done; }, get gate() { return gate; } };
