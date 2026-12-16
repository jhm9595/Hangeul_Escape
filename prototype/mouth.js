// A grey model, to see whether a mouth seen from the right side is the letter. One hollow stone head: its tongue
// and lips move, it turns, and the part that makes each sound carries a line of light.
// "carve" 0 is the engine's own section of a speaking mouth, 1 is the stone cut towards the letter.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const [meta, buf, sec] = await Promise.all([fetch("mouth/head.json").then((r) => r.json()), fetch("mouth/head.bin").then((r) => r.arrayBuffer()), fetch("mouth/sections.json").then((r) => r.json())]);
const CM = 1 / 23.5, MOUTH = meta.mouth;
/** the engine's section (cm, face to +x) in the head: face to +Z */
const P = (x, y, side = 0) => new THREE.Vector3(side * CM, MOUTH + (y - 7.75) * CM, 0.185 + (x - 6.9) * CM);
const HINGE = new THREE.Vector3(0, meta.hinge[2], -meta.hinge[1]), JAW = [0, 13, 27].map((d) => (d * Math.PI) / 180);
const jawed = (v, a) => v.clone().sub(HINGE).applyAxisAngle(new THREE.Vector3(1, 0, 0), a).add(HINGE);
const mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ scene
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.localClippingEnabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color("#0c0e12");
const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 20);
scene.add(new THREE.HemisphereLight("#aeb9cc", "#2a2420", 0.9));
const key = new THREE.DirectionalLight("#fff2e0", 2.2), rim = new THREE.DirectionalLight("#88a4d8", 0.8); scene.add(key, rim);
const inner = new THREE.PointLight("#ffb765", 0.16, 1.2); inner.position.copy(P(2.5, 8.2)); scene.add(inner);
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.5, 0.92); composer.addPass(bloom); composer.addPass(new OutputPass());

// ------------------------------------------------------------------ the stone head
const n = meta.n, f32 = (i, len) => new Float32Array(buf, i * 4, len);
const poses = [0, 1, 2].map((k) => { const s = f32(k * n * 3, n * 3), o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o[3 * i] = s[3 * i]; o[3 * i + 1] = s[3 * i + 2]; o[3 * i + 2] = -s[3 * i + 1]; } return o; });
const cav = f32(n * 9, n), all = new Uint32Array(buf, n * 11 * 4, meta.tris * 3), keep = [];
for (let t = 0; t < all.length; t += 3) { const [a, b, c] = [all[t], all[t + 1], all[t + 2]]; if (Math.min(cav[a], cav[b], cav[c]) < 0.75) keep.push(a, b, c); } // the mouth's inside is made below
const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(poses[0].slice(), 3)); geo.setIndex(keep); geo.computeVertexNormals();
const planes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1), new THREE.Plane(new THREE.Vector3(1, 0, 0), 1)];
const stone = new THREE.MeshStandardMaterial({ color: "#8c8d8e", roughness: 0.9, clippingPlanes: planes });
const hollow = new THREE.MeshStandardMaterial({ color: "#2b2a2b", roughness: 1, side: THREE.BackSide, clippingPlanes: planes });
const head = new THREE.Group(); head.add(new THREE.Mesh(geo, stone), new THREE.Mesh(geo, hollow)); scene.add(head);
// closed lips cut to a square block: where, and how much each point takes part
const SQ = { w: 0.1, h: 0.082, y: MOUTH - 0.006, z: 0 };
const squared = new Float32Array(n);
{
  const p = poses[0]; let zs = 0, c = 0;
  for (let i = 0; i < n; i++) if (p[3 * i + 2] > 0.1 && cav[i] < 0.2 && Math.abs(p[3 * i]) < SQ.w && Math.abs(p[3 * i + 1] - SQ.y) < SQ.h) { zs += p[3 * i + 2]; c++; }
  SQ.z = zs / c + 0.012;
  for (let i = 0; i < n; i++) { const d = Math.max(Math.abs(p[3 * i]) - SQ.w, Math.abs(p[3 * i + 1] - SQ.y) - SQ.h); squared[i] = p[3 * i + 2] > 0.08 && cav[i] < 0.3 ? 1 - smooth(-0.004, 0.016, d) : 0; }
}
// the cut face: the head's outline down the middle, in each pose
const rows = Array.from({ length: 110 }, (_, i) => mix(-0.004, -1.5, i / 109));
const profile = poses.map((p) => { // where the plane x = 0 meets the head: the nearest and the furthest, row by row
  const f = rows.map(() => -9), b = rows.map(() => 9), X = 0.0013;
  for (let t = 0; t < all.length; t += 3) {
    const v = [all[t] * 3, all[t + 1] * 3, all[t + 2] * 3]; if (v[0] >= meta.n0 * 3) continue;
    const hit = []; for (let e = 0; e < 3; e++) { const a = v[e], c = v[(e + 1) % 3]; if ((p[a] < X) !== (p[c] < X)) { const u = (X - p[a]) / (p[c] - p[a]); hit.push([p[a + 1] + u * (p[c + 1] - p[a + 1]), p[a + 2] + u * (p[c + 2] - p[a + 2])]); } }
    if (hit.length < 2) continue; const [g, h] = hit, lo = Math.min(g[0], h[0]), hi = Math.max(g[0], h[0]);
    rows.forEach((y, i) => { if (y >= lo && y <= hi) { const z = mix(g[1], h[1], hi > lo ? (y - g[0]) / (h[0] - g[0]) : 0); f[i] = Math.max(f[i], z); b[i] = Math.min(b[i], z); } });
  }
  // between open lips the first stone met is inside the mouth: carry the face's line across instead
  let last = null; rows.forEach((y, i) => { if (y > MOUTH - 0.13 && y < MOUTH + 0.06 && f[i] < 0.11) return; if (last !== null && i - last > 1 && rows[last] < MOUTH + 0.1 && y > MOUTH - 0.2) for (let k = last + 1; k < i; k++) f[k] = mix(f[last], f[i], (k - last) / (i - last)); last = i; });
  return { f, b };
});
const face = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: "#77787b", roughness: 1, side: THREE.DoubleSide })); scene.add(face);
function cutFace(l, jaw) {
  const at = (k) => rows.map((y, i) => new THREE.Vector2(l[0] * profile[0][k][i] + l[1] * profile[1][k][i] + l[2] * profile[2][k][i], y)).filter((v) => Math.abs(v.x) < 2);
  const sh = new THREE.Shape([...at("f"), ...at("b").reverse()]), open = 1 - l[0], z = (v) => new THREE.Vector2(v.z, v.y), low = (x, y) => z(jawed(P(x, y), jaw));
  const gap = open > 0.05 ? mix(6.3, 7.1, open) : 6.05, turn = new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  const put = (mesh, shape) => { mesh.geometry.dispose(); mesh.geometry = new THREE.ShapeGeometry(shape).applyMatrix4(turn); mesh.geometry.computeVertexNormals(); };
  put(face, sh);
  const roof = sec.wall.filter((q) => q[1] > 1.2 && q[0] < 5.9).map((q) => z(P(...q)));
  put(air, new THREE.Shape([...roof, z(P(gap, 8.1)), low(gap, 7.45), low(5.9, 7.2), low(5.6, 5.2), low(4.2, 4.8), z(P(1.4, 3.6)), z(P(0.3, 1.2))]));
  put(cutUp, new THREE.Shape([[5.5, 9.3], [6.15, 7.95], [6.35, 8.0], [6.3, 9.3]].map((q) => z(P(...q)))));
  put(cutLow, new THREE.Shape([[5.45, 6.1], [5.95, 7.6], [6.12, 7.6], [6.2, 6.1]].map((q) => low(...q))));
}
const layer = (color, rough) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color, roughness: rough, side: THREE.DoubleSide })); scene.add(m); return m; };
const air = layer("#171413", 1), cutUp = layer("#d9d6cd", 0.6), cutLow = layer("#d9d6cd", 0.6);
/** the face's surface in front of (x, y), mouth closed */
function front(x, y) {
  const p = poses[0]; let z = -9;
  for (let t = 0; t < keep.length; t += 3) {
    const a = keep[t] * 3, b = keep[t + 1] * 3, c = keep[t + 2] * 3; if (p[a + 2] < 0.05 && p[b + 2] < 0.05) continue;
    const d = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (p[b + 1] - p[a + 1]); if (Math.abs(d) < 1e-12) continue;
    const u = ((x - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (y - p[a + 1])) / d, v = ((p[b] - p[a]) * (y - p[a + 1]) - (x - p[a]) * (p[b + 1] - p[a + 1])) / d;
    if (u >= 0 && v >= 0 && u + v <= 1) z = Math.max(z, p[a + 2] + u * (p[b + 2] - p[a + 2]) + v * (p[c + 2] - p[a + 2]));
  }
  return z;
}

// ------------------------------------------------------------------ the inside
const inside = [planes[0], planes[1]];
const flesh = new THREE.MeshStandardMaterial({ color: "#b9b3ab", roughness: 0.75 }), bone = new THREE.MeshStandardMaterial({ color: "#d9d6cd", roughness: 0.55, clippingPlanes: inside }), rock = new THREE.MeshStandardMaterial({ color: "#55565a", roughness: 1, side: THREE.DoubleSide, clippingPlanes: inside });
const N = 140;
/** a polyline as `count` points, evenly spaced */
function even(pts, count, close) {
  const q = close ? [...pts, pts[0]] : pts, len = [0]; for (let i = 1; i < q.length; i++) len.push(len[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const L = len.at(-1), o = []; let k = 1;
  for (let i = 0; i < count; i++) { const s = (L * i) / (close ? count : count - 1); while (k < q.length - 1 && len[k] < s) k++; const u = (s - len[k - 1]) / (len[k] - len[k - 1] || 1); o.push([mix(q[k - 1][0], q[k][0], u), mix(q[k - 1][1], q[k][1], u)]); }
  return o;
}
const CARVED = [ // the tongue as a slab, by place; the section's axes
  [[0.9, 5.4], [0.9, 6.2], [4.0, 6.2], [4.1, 5.9], [4.1, 5.7], [4.0, 5.4]],
  [[0.1, 3.6], [0.1, 9.75], [4.9, 9.75], [4.9, 8.85], [1.1, 8.85], [1.1, 3.6]],
  [[0.6, 6.2], [0.6, 7.1], [4.55, 7.1], [4.55, 9.95], [5.5, 9.95], [5.5, 6.2]],
].map((q) => even(q, N, true));
const REAL = sec.out.map((r) => r.map((s) => even(s.tongue.slice(6), N, true)));
const tongue = new THREE.Mesh(new THREE.BufferGeometry(), flesh); scene.add(tongue);
function solid(contour, half, edge) { // a section given breadth, its edges rounded
  const ring = [], R = [[-1, edge], [-0.97, edge * 0.45], [-0.85, 0], [0.85, 0], [0.97, edge * 0.45], [1, edge]], m = contour.length, idx = [];
  const nor = contour.map((p, i) => { const a = contour[(i + m - 1) % m], b = contour[(i + 1) % m], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
  let area = 0; contour.forEach((p, i) => { const b = contour[(i + 1) % m]; area += p[0] * b[1] - b[0] * p[1]; }); const s = area > 0 ? -1 : 1;
  for (const [side, inset] of R) contour.forEach((p, i) => ring.push(P(p[0] + s * nor[i][0] * inset, p[1] + s * nor[i][1] * inset, side * half)));
  for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < m; i++) { const a = r * m + i, b = r * m + ((i + 1) % m); idx.push(a, b, a + m, b, b + m, a + m); }
  const tri = THREE.ShapeUtils.triangulateShape(contour.map((p) => new THREE.Vector2(...p)), []);
  for (const t of tri) { idx.push(t[0], t[1], t[2]); const o = (R.length - 1) * m; idx.push(o + t[0], o + t[2], o + t[1]); }
  const g = new THREE.BufferGeometry().setFromPoints(ring); g.setIndex(idx); g.computeVertexNormals(); return g;
}
flesh.side = THREE.DoubleSide;
{ // palate and the back wall of the throat
  const w = sec.wall.filter((p) => p[1] > 4.4 && p[0] < 4.6), g = new THREE.BufferGeometry(), v = [], idx = [], S = 9;
  w.forEach(([x, y]) => { for (let k = 0; k < S; k++) { const t = (k / (S - 1)) * 2 - 1; v.push(P(x, y - 0.9 * t ** 4 * (x > 0 ? 1 : 0), t * 2)); } });
  for (let i = 0; i < w.length - 1; i++) for (let k = 0; k < S - 1; k++) { const a = i * S + k; idx.push(a, a + 1, a + S, a + 1, a + S + 1, a + S); }
  g.setFromPoints(v); g.setIndex(idx); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, rock));
}
const lowerTeeth = new THREE.Group(), upperTeeth = new THREE.Group(); scene.add(lowerTeeth, upperTeeth);
let fang;
for (const up of [true, false]) for (let i = -4; i <= 4; i++) {
  const th = i * 0.24, R = up ? 2.35 : 2.2, w = 0.5, h = up ? 0.85 : 0.8, g = new THREE.BoxGeometry(w * CM, h * CM, 0.28 * CM, 1, 1, 1), m = new THREE.Mesh(g, bone);
  m.position.copy(P(3.8 + R * Math.cos(th) * (up ? 1.02 : 1), up ? 8.45 : 7.2, R * Math.sin(th) * 0.95)); m.rotation.y = th;
  (up ? upperTeeth : lowerTeeth).add(m); if (!up && i === 0) fang = m;
}
fang.visible = false;
const point = new THREE.Mesh(new THREE.BufferGeometry(), bone); lowerTeeth.add(point);
const FANG = (c) => { const top = mix(0.25, 0.04, c), half = mix(0.25, 0.95, c), y0 = mix(6.8, 6.75, c), y1 = mix(7.6, 8.85, c), z = 6.05; return { outline: [[-half, y0], [-top, y1], [top, y1], [half, y0]], z }; };
function cutFang(c) { const { outline, z } = FANG(c), v = []; for (const d of [0, -0.3]) for (const [x, y] of outline) v.push(P(z + d, y, x)); point.geometry.dispose(); const g = new THREE.BufferGeometry().setFromPoints(v); g.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6, 1, 2, 6, 1, 6, 5]); point.geometry = g.toNonIndexed(); point.geometry.computeVertexNormals(); }
bone.side = THREE.DoubleSide;
const throat = new THREE.Mesh(new THREE.BufferGeometry(), rock); scene.add(throat);
const hole = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: "#050506" })); scene.add(hole);
const RING = (c) => Array.from({ length: 65 }, (_, i) => { const a = (i / 64) * 2 * Math.PI, arch = Math.sin(a) < 0 ? mix(0.35, 1, c) : 1; return P(-0.6, mix(7.0, 6.85, c) + mix(0.95, 1.12, c) * Math.sin(a) * arch - mix(0.25, 0, c) * Math.exp(-(((i - 16) / 3) ** 2)), mix(1.35, 1.12, c) * Math.cos(a)); });
const LIP = (c) => { // the red of the lips, and the square it is cut to
  const o = [], half = 0.125, M = 72;
  for (let i = 0; i <= M; i++) {
    const a = (i / M) * 2 * Math.PI, co = Math.cos(a), si = Math.sin(a), x = half * co, bow = si > 0 ? 0.04 * Math.abs(si) ** 0.8 * (1 - 0.25 * Math.exp(-((x / 0.02) ** 2))) : -0.052 * Math.abs(si) ** 0.8;
    const k = Math.max(Math.abs(co), Math.abs(si)), X = mix(x, (SQ.w * co) / k, c), Y = mix(MOUTH - 0.004 + bow, SQ.y + (SQ.h * si) / k, c);
    o.push(new THREE.Vector3(X, Y, 0));
  }
  return o;
};

// ------------------------------------------------------------------ the letters
const line = (pts, r) => { const gs = []; const c = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) if (pts[i].distanceTo(pts[i - 1]) > 1e-5) c.add(new THREE.LineCurve3(pts[i - 1], pts[i])); return new THREE.TubeGeometry(c, Math.max(24, pts.length * 3), r, 8, false); };
const cut = (pts, a, b) => pts.slice(Math.round(a * pts.length), Math.round(b * pts.length));
const blend = (a, b, c) => { const A = even(a, 60), B = even(b, 60); return A.map((p, i) => P(mix(p[0], B[i][0], c), mix(p[1], B[i][1], c))); };
const LETTERS = [
  { name: "g", tongue: 1, lips: [1, 2], view: 90, pts: (c) => blend(cut(sec.out[1][1].tongue, 0.1, 0.84), [[0.6, 3.6], [0.6, 9.3], [4.9, 9.3]], c) },
  { name: "n", tongue: 2, lips: [1, 2], view: 90, pts: (c) => blend(cut(sec.out[2][1].tongue, 0.3, 0.86), [[0.6, 6.65], [5.02, 6.65], [5.02, 9.95]], c) },
  { name: "m", tongue: 0, lips: [0], view: 0, pts: (c) => lipLine(c), body: true },
  { name: "s", tongue: 0, lips: [1], view: 0, pts: (c) => { const { outline, z } = FANG(c); return (c > 0.6 ? [outline[0], [0, outline[1][1]], outline[3]] : outline).map(([x, y]) => jawed(P(z + 0.06, y, x), JAW[1])); } },
  { name: "o", tongue: 0, lips: [2], view: 0, pts: (c) => RING(c).map((v) => v.setZ(v.z + 0.2 * CM)) },
];
const lipCache = new Map();
function lipLine(c) { const k = c.toFixed(2); if (!lipCache.has(k)) lipCache.set(k, LIP(c).map((v) => v.setZ(mix(front(v.x, v.y), SQ.z + 0.012, c) + 0.004))); return lipCache.get(k); }
for (const L of LETTERS) {
  L.mat = new THREE.MeshBasicMaterial({ color: "#ffd9a0", transparent: true, depthWrite: false, opacity: 0 });
  L.mesh = new THREE.Mesh(new THREE.BufferGeometry(), L.mat); L.mesh.renderOrder = 5; scene.add(L.mesh); L.was = false; L.lit = 0;
  L.sound = new Audio("mouth/" + L.name + ".m4a");
}

// ------------------------------------------------------------------ state
const S = { tongue: 0, lips: 0, yaw: 0, yawTo: null, carve: 1, light: true };
const now = { t: [1, 0, 0], l: [1, 0, 0], carve: -1 };
let asked = false;
function shape(force) {
  const key = [...now.t, ...now.l].map((v) => v.toFixed(3)).join() + S.carve; if (!force && key === shape.key) return; shape.key = key;
  const c = S.carve, jaw = now.l[1] * JAW[1] + now.l[2] * JAW[2];
  const pos = geo.attributes.position.array; for (let i = 0; i < pos.length; i++) pos[i] = now.l[0] * poses[0][i] + now.l[1] * poses[1][i] + now.l[2] * poses[2][i];
  const block = smooth(0.6, 1, now.l[0]) * S.carve; if (block > 0.001) for (let i = 0; i < n; i++) if (squared[i] > 0.001) { const z = pos[3 * i + 2], seam = Math.max(0, SQ.z - z); pos[3 * i + 2] = mix(z, SQ.z + 0.016 - 0.22 * Math.min(0.06, seam), squared[i] * block); }
  geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  const con = Array.from({ length: N }, (_, i) => { let x = 0, y = 0; for (let t = 0; t < 3; t++) { let rx = 0, ry = 0; for (let l = 0; l < 3; l++) { rx += now.l[l] * REAL[t][l][i][0]; ry += now.l[l] * REAL[t][l][i][1]; } const ang = (t === 0 ? 1 : 0.15) * jaw; const cv = jawed(P(CARVED[t][i][0], CARVED[t][i][1] - (t === 0 ? 1.1 * now.l[2] + 0.5 * now.l[1] : 0)), t === 0 ? ang * 0.6 : 0); x += now.t[t] * mix(rx, (cv.z - 0.185) / CM + 6.9, c); y += now.t[t] * mix(ry, (cv.y - MOUTH) / CM + 7.75, c); } return [x, y]; });
  cutFace(now.l, jaw);
  tongue.geometry.dispose(); tongue.geometry = solid(con, mix(1.75, 1.2, c) * (1 - 0.3 * now.t[0] * now.l[2]), mix(0.35, 0.12, c));
  const stand = mix(1, smooth(0.5, 1, now.l[1]), S.carve), base = P(6.05, 6.75).y; point.scale.y = Math.max(0.02, stand); point.position.y = base * (1 - point.scale.y); fang.visible = false;
  for (const [g, a] of [[lowerTeeth, jaw]]) { g.position.copy(HINGE).sub(HINGE.clone().applyAxisAngle(new THREE.Vector3(1, 0, 0), a)); g.rotation.x = a; }
  if (now.carve !== c) {
    now.carve = c; cutFang(c);
    throat.geometry.dispose(); throat.geometry = line(RING(c), 0.16 * CM);
    hole.position.copy(P(-0.65, mix(7.0, 6.85, c))); hole.scale.set(mix(1.35, 1.12, c) * CM, mix(0.95, 1.12, c) * CM, 1);
    for (const L of LETTERS) { L.mesh.geometry.dispose(); L.mesh.geometry = line(L.pts(c), (L.name === "m" ? 0.2 : L.name === "s" ? 0.1 : 0.15) * CM); }
  }
}
function frame(dt) {
  const k = 1 - Math.exp(-dt * 9); for (let i = 0; i < 3; i++) { now.t[i] += ((S.tongue === i ? 1 : 0) - now.t[i]) * k; now.l[i] += ((S.lips === i ? 1 : 0) - now.l[i]) * k; if (Math.abs((S.tongue === i ? 1 : 0) - now.t[i]) < 1e-3) now.t[i] = S.tongue === i ? 1 : 0; if (Math.abs((S.lips === i ? 1 : 0) - now.l[i]) < 1e-3) now.l[i] = S.lips === i ? 1 : 0; }
  if (S.yawTo !== null) { S.yaw += (S.yawTo - S.yaw) * (1 - Math.exp(-dt * 5)); if (Math.abs(S.yaw - S.yawTo) < 0.05) { S.yaw = S.yawTo; S.yawTo = null; } }
  shape();
  // the near half of the stone slides off as the head turns aside
  const a = Math.abs(S.yaw), open = mix(0.62, -0.002, smooth(38, 63, a)); planes[0].constant = S.yaw > 0 ? open : 1; planes[1].constant = S.yaw < 0 ? open : 1;
  const r = (S.yaw * Math.PI) / 180, phone = innerWidth < 700, d = (phone ? 2.9 : 2.35) * Math.max(1, 0.62 / camera.aspect * 0.9), target = new THREE.Vector3(0, -0.74, mix(0.1, 0.06, smooth(30, 80, a)));
  camera.position.set(target.x + d * Math.sin(r), target.y, target.z + d * Math.cos(r)); camera.lookAt(target);
  camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * (phone ? 0.12 : 0.05), innerWidth, innerHeight);
  key.position.set(camera.position.x - 2.5 * Math.cos(r), 2.2, camera.position.z + 2.5 * Math.sin(r)); rim.position.set(-camera.position.x, 1, -camera.position.z);
  const sg = Math.sign(S.yaw) || 1; for (const [m, x] of [[face, 0], [air, 0.004], [cutUp, 0.007], [cutLow, 0.007]]) { m.visible = a > 61.5; m.position.x = sg * x; }
  for (const L of LETTERS) {
    const pose = now.t[L.tongue] * L.lips.reduce((s, i) => s + now.l[i], 0), off = Math.abs(S.yaw - L.view), seen = smooth(22, 8, off), made = smooth(0.8, 0.99, pose), on = pose > 0.985 && off < 7;
    L.lit += ((S.light ? made * (0.16 + 0.84 * seen ** 2) : 0) - L.lit) * (1 - Math.exp(-dt * 8)); L.mat.opacity = L.lit; L.mat.color.setRGB(1 + 1.1 * seen, 0.82 + 0.8 * seen, 0.55 + 0.45 * seen); L.mesh.visible = L.lit > 0.01; if (L.view) L.mesh.position.x = Math.sign(S.yaw) * (mix(1.75, 1.2, S.carve) + 0.02) * CM;
    if (on && !L.was && asked) { L.sound.currentTime = 0; L.sound.play().catch(() => {}); } if (on !== L.was) { L.was = on; }
  }
  composer.render();
}
let last = performance.now();
(function loop(t) { const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; frame(dt); requestAnimationFrame(loop); })(last);
const size = () => { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; size(); addEventListener("resize", size);

// ------------------------------------------------------------------ hands
const q = (id) => [...document.querySelectorAll("#" + id + " button")], VIEWS = [0, 90, -90];
const show = () => { q("tongue").forEach((b, i) => b.setAttribute("aria-pressed", S.tongue === i)); q("lips").forEach((b, i) => b.setAttribute("aria-pressed", S.lips === i)); };
q("tongue").forEach((b, i) => (b.onclick = () => { asked = true; S.tongue = i; show(); })); q("lips").forEach((b, i) => (b.onclick = () => { asked = true; S.lips = i; show(); })); q("view").forEach((b, i) => (b.onclick = () => { asked = true; S.yawTo = VIEWS[i]; }));
q("answers").forEach((b, i) => (b.onclick = () => { const L = LETTERS[i]; asked = true; L.was = false; S.tongue = L.tongue; S.lips = L.lips[0]; S.yawTo = L.view; show(); }));
document.getElementById("carve").oninput = (e) => { S.carve = +e.target.value; };
const light = document.getElementById("light"); light.onclick = () => { S.light = !S.light; light.setAttribute("aria-pressed", S.light); };
let drag = null; const el = renderer.domElement;
el.onpointerdown = (e) => { asked = true; drag = { x: e.clientX, yaw: S.yaw }; S.yawTo = null; el.setPointerCapture(e.pointerId); };
el.onpointermove = (e) => { if (drag) S.yaw = Math.max(-110, Math.min(110, drag.yaw - ((e.clientX - drag.x) / innerWidth) * (innerWidth < 700 ? 200 : 260))); };
el.onpointerup = el.onpointercancel = () => (drag = null);
show();
window.Model = { S, now, frame, shape };
