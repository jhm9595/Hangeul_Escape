// A grey model, second version: the mouth stays a mouth. Each letter is a line the mouth itself draws, soft as a
// brush's; the slider hardens the line (never the flesh) into the letter it became.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const [meta, buf, sec] = await Promise.all([fetch("mouth/head2.json").then((r) => r.json()), fetch("mouth/head2.bin").then((r) => r.arrayBuffer()), fetch("mouth/sections.json").then((r) => r.json())]);
const CM = 1 / 23.5, MOUTH = meta.mouth;
/** the engine's section (cm, face to +x) in the head: face to +Z */
const P = (x, y, side = 0) => new THREE.Vector3(side * CM, MOUTH + (y - 7.75) * CM, 0.185 + (x - 6.9) * CM);
const HINGE = new THREE.Vector3(0, meta.hinge[2], -meta.hinge[1]), JAW = [0, 4, 27].map((d) => (d * Math.PI) / 180);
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
// from the root's base up the back, over the top to the tip, back underneath
const BASE = [0.8, 3.6], FLOOR = [2.6, 4.1];
const TONGUE = {
  rest: [BASE, [0.1, 5.2], [0.2, 6.6], [0.9, 7.7], [2.2, 8.2], [3.6, 8.0], [4.7, 7.5], [5.4, 7.1], [5.6, 6.8], [5.0, 6.5], [4.3, 5.8], FLOOR],
  wide: [[0.8, 4.2], [0.4, 4.5], [0.5, 4.85], [0.9, 5.1], [1.4, 5.15], [1.9, 5.15], [2.4, 5.1], [2.7, 5.0], [2.8, 4.9], [2.6, 4.75], [2.2, 4.6], [1.6, 4.4]],
  back: [BASE, [0.05, 5.3], [-0.15, 7.2], [0.1, 8.9], [1.0, 9.85], [2.4, 9.8], [3.8, 9.5], [4.9, 9.05], [5.2, 8.7], [4.7, 8.2], [4.0, 6.5], FLOOR],
  tip: [BASE, [0.25, 5.0], [0.4, 6.1], [1.1, 6.75], [2.3, 6.85], [3.5, 6.9], [4.4, 7.35], [4.95, 8.6], [5.35, 9.6], [5.65, 8.6], [5.0, 6.2], FLOOR],
};
const spline = (q, closed, count) => new THREE.CatmullRomCurve3(q.map(([x, y]) => new THREE.Vector3(x, y, 0)), closed, "centripetal").getPoints(count).map((v) => [v.x, v.y]);
const flow = (q) => { const c = new THREE.CatmullRomCurve3(q.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, "centripetal"); return Array.from({ length: N }, (_, i) => { const v = c.getPoint(i / N); return [v.x, v.y]; }); };
const FLESH = [[TONGUE.rest, TONGUE.rest, TONGUE.wide], [TONGUE.back, TONGUE.back, TONGUE.back], [TONGUE.tip, TONGUE.tip, TONGUE.tip]].map((r) => r.map(flow));
const tongue = new THREE.Mesh(new THREE.BufferGeometry(), flesh); scene.add(tongue);
function solid(contour, half, edge) { // a section given breadth, its edges rounded
  const ring = [], R = [[-1, edge], [-0.97, edge * 0.45], [-0.85, 0], [0.85, 0], [0.97, edge * 0.45], [1, edge]], m = contour.length, idx = [];
  const nor = contour.map((p, i) => { const a = contour[(i + m - 1) % m], b = contour[(i + 1) % m], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
  let area = 0; contour.forEach((p, i) => { const b = contour[(i + 1) % m]; area += p[0] * b[1] - b[0] * p[1]; }); const s = area > 0 ? -1 : 1;
  for (const [side, inset] of R) contour.forEach((p, i) => ring.push(P(p[0] + s * nor[i][0] * inset, p[1] + s * nor[i][1] * inset, side * half * (1 - 0.45 * smooth(3.2, 5.8, p[0])))));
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
const tooth = (w, h, inner) => { // seen from in front; `inner`: the side that slants away from its neighbour
  const sh = new THREE.Shape(), a = -w / 2, b = w / 2, slant = inner ? 0.4 : 0.04;
  sh.moveTo(a, h); sh.bezierCurveTo(a, h * 0.7, a + slant * 0.25, h * 0.45, a + slant, 0.06); sh.quadraticCurveTo(a + slant + 0.05, 0, a + slant + 0.12, 0); sh.lineTo(b - 0.14, 0.01); sh.quadraticCurveTo(b - 0.02, 0.02, b - 0.02, 0.16); sh.lineTo(b, h); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelOffset: -0.05, bevelSegments: 3, curveSegments: 10 }); g.scale(CM, CM, CM); return g;
};
const GAP = { top: 8.85, bottom: 7.65, width: 0.95 }; // the breath's way out between the two front teeth
for (const up of [true, false]) for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
  const w = up ? [0.95, 0.75, 0.78, 0.75, 0.8][i] : [0.62, 0.66, 0.72, 0.72, 0.8][i], g = tooth(w, up ? 1.3 - 0.05 * i : 1.2, up && i === 0);
  const m = new THREE.Mesh(g, bone), R = up ? 2.5 : 2.35, th = side * (up ? [0.19, 0.53, 0.83, 1.13, 1.43][i] : [0.135, 0.41, 0.7, 1.0, 1.32][i]);
  m.scale.x = side; if (!up) m.scale.y = -1;
  m.position.copy(P(3.65 + R * Math.cos(th), up ? GAP.bottom : 7.42, R * Math.sin(th))); m.rotation.y = th; (up ? upperTeeth : lowerTeeth).add(m);
}
bone.side = THREE.DoubleSide;
const throat = new THREE.Mesh(new THREE.BufferGeometry(), rock); scene.add(throat);
const hole = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: "#050506" })); scene.add(hole);
const RING = (c) => Array.from({ length: 65 }, (_, i) => { const a = (i / 64) * 2 * Math.PI, r = 1 + (1 - c) * (0.05 * Math.sin(2 * a + 0.6) + 0.05 * Math.cos(3 * a)); return P(-0.6, 6.68 + 0.92 * r * Math.sin(a), mix(1.0, 0.92, c) * r * Math.cos(a)); });
const LIPS = { w: 0.098, h: 0.056, y: MOUTH - 0.006 };
const LIP = (c) => { // the edge of the lips, and the square it became
  const o = [], M = 96;
  for (let i = 0; i <= M; i++) {
    const a = (i / M) * 2 * Math.PI - Math.PI * 0.75, co = Math.cos(a), si = Math.sin(a), n = 2.7, sup = (Math.abs(co) ** n + Math.abs(si) ** n) ** (-1 / n), k = Math.max(Math.abs(co), Math.abs(si));
    const bow = si > 0 ? -0.007 * Math.exp(-((co / 0.16) ** 2)) : 0;
    o.push(new THREE.Vector3(mix(LIPS.w * co * sup, (0.09 * co) / k, c), LIPS.y + mix(LIPS.h * si * sup * (si < 0 ? 1.08 : 1) + bow, (0.09 * si) / k, c), 0));
  }
  return o;
};

// ------------------------------------------------------------------ the letters
/** a stroke: thick where the brush presses, thin where it leaves */
function line(pts, r, closed) {
  const c = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) if (pts[i].distanceTo(pts[i - 1]) > 1e-5) c.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
  const seg = 140, g = new THREE.TubeGeometry(c, seg, r, 10, false), v = g.attributes.position, w = (t) => (closed ? 1 + 0.16 * Math.sin(2 * Math.PI * t + 0.5) : (0.72 + 0.5 * Math.exp(-(((t - 0.06) / 0.1) ** 2)) + 0.25 * Math.sin(Math.PI * t)) * smooth(0, 0.03, t) * (0.25 + 0.75 * smooth(1, 0.86, t)));
  for (let i = 0; i <= seg; i++) { const m = c.getPointAt(i / seg), k = mix(w(i / seg), 1, g.hard ?? 0); for (let j = 0; j <= 10; j++) { const q = i * 11 + j; v.setXYZ(q, m.x + (v.getX(q) - m.x) * k, m.y + (v.getY(q) - m.y) * k, m.z + (v.getZ(q) - m.z) * k); } }
  return g;
}
const blend = (a, b, c) => { const A = even(a, 80), B = even(b, 80); return A.map((p, i) => P(mix(p[0], B[i][0], c), mix(p[1], B[i][1], c))); };
const T = TONGUE, inset = (q, dy) => q.map(([x, y]) => [x, y + dy]);
const brush = { // where the mouth's own line runs
  g: spline([[5.05, 8.85], T.back[6], T.back[5], T.back[4], T.back[3], T.back[2], T.back[1], [0.35, 4.3]].map(([x, y]) => [x + 0.25 * (x < 1 ? 1 : 0), y - 0.3 * (x > 0.6 ? 1 : 0)]), false, 90),
  n: spline([[5.3, 9.5], [5.1, 8.5], [4.75, 7.3], T.tip[5], T.tip[4], T.tip[3]].map(([x, y]) => [x, y - 0.25 * (x < 4.7 ? 1 : 0)]), false, 90),
};
const LETTERS = [
  { name: "g", tongue: 1, lips: [1, 2], view: 90, r: 0.2, pts: (c) => blend(brush.g, [[4.9, 9.3], [0.6, 9.3], [0.6, 4.6]], c) },
  { name: "n", tongue: 2, lips: [1, 2], view: 90, r: 0.2, pts: (c) => blend(brush.n, [[5.02, 9.9], [5.02, 6.65], [0.9, 6.65]], c) },
  { name: "m", tongue: 0, lips: [0], view: 0, r: 0.16, closed: true, pts: (c) => lipLine(c) },
  { name: "s", tongue: 0, lips: [1], view: 0, r: 0.1, pts: (c) => { const w = GAP.width / 2, L = []; for (let i = 0; i <= 60; i++) { const t = i / 30 - 1, u = Math.abs(t), soft = w * (0.25 * u + 0.75 * u ** 2.2); L.push(P(6.5, GAP.bottom + (GAP.top - GAP.bottom) * (1 - u), Math.sign(t) * mix(soft, 0.75 * u, c))); } return L; } },
  { name: "o", tongue: 0, lips: [2], view: 0, r: 0.14, closed: true, pts: (c) => RING(c).map((v) => v.setZ(v.z + 0.2 * CM)) },
];
const lipCache = new Map();
function lipLine(c) { const k = c.toFixed(2); if (!lipCache.has(k)) lipCache.set(k, LIP(c).map((v) => v.setZ(front(v.x, v.y) + 0.004))); return lipCache.get(k); }
for (const L of LETTERS) {
  L.mat = new THREE.MeshBasicMaterial({ color: "#ffd9a0", transparent: true, depthWrite: false, opacity: 0 });
  L.mesh = new THREE.Mesh(new THREE.BufferGeometry(), L.mat); L.mesh.renderOrder = 5; scene.add(L.mesh); L.was = false; L.lit = 0;
  L.sound = new Audio("mouth/" + L.name + ".m4a");
}

// ------------------------------------------------------------------ state
const S = { tongue: 0, lips: 0, yaw: 0, yawTo: null, carve: 0, light: true };
const now = { t: [1, 0, 0], l: [1, 0, 0], carve: -1 };
let asked = false;
function shape(force) {
  const key = [...now.t, ...now.l].map((v) => v.toFixed(3)).join() + S.carve; if (!force && key === shape.key) return; shape.key = key;
  const c = S.carve, jaw = now.l[1] * JAW[1] + now.l[2] * JAW[2];
  const pos = geo.attributes.position.array; for (let i = 0; i < pos.length; i++) pos[i] = now.l[0] * poses[0][i] + now.l[1] * poses[1][i] + now.l[2] * poses[2][i];
  geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  const con = Array.from({ length: N }, (_, i) => { let x = 0, y = 0; for (let t = 0; t < 3; t++) for (let l = 0; l < 3; l++) { x += now.t[t] * now.l[l] * FLESH[t][l][i][0]; y += now.t[t] * now.l[l] * FLESH[t][l][i][1]; } return [x, y]; });
  cutFace(now.l, jaw);
  tongue.geometry.dispose(); tongue.geometry = solid(con, 1.55 * (1 - 0.15 * now.t[0] * now.l[2]), 0.45);
  for (const [g, a] of [[lowerTeeth, jaw]]) { g.position.copy(HINGE).sub(HINGE.clone().applyAxisAngle(new THREE.Vector3(1, 0, 0), a)); g.rotation.x = a; }
  if (now.carve !== c) {
    now.carve = c;
    throat.geometry.dispose(); throat.geometry = line(RING(0), 0.16 * CM, true);
    hole.position.copy(P(-0.65, 6.68)); hole.scale.set(0.98 * CM, 0.92 * CM, 1);
    for (const L of LETTERS) { L.mesh.geometry.dispose(); L.mesh.geometry = line(L.pts(c), L.r * CM, L.closed); }
  }
}
function frame(dt) {
  const k = 1 - Math.exp(-dt * 9); for (let i = 0; i < 3; i++) { now.t[i] += ((S.tongue === i ? 1 : 0) - now.t[i]) * k; now.l[i] += ((S.lips === i ? 1 : 0) - now.l[i]) * k; if (Math.abs((S.tongue === i ? 1 : 0) - now.t[i]) < 1e-3) now.t[i] = S.tongue === i ? 1 : 0; if (Math.abs((S.lips === i ? 1 : 0) - now.l[i]) < 1e-3) now.l[i] = S.lips === i ? 1 : 0; }
  if (S.yawTo !== null) { S.yaw += (S.yawTo - S.yaw) * (1 - Math.exp(-dt * 5)); if (Math.abs(S.yaw - S.yawTo) < 0.05) { S.yaw = S.yawTo; S.yawTo = null; } }
  shape();
  // the near half of the stone slides off as the head turns aside
  const a = Math.abs(S.yaw), open = mix(0.62, -0.002, smooth(38, 63, a)); planes[0].constant = S.yaw > 0 ? open : 1; planes[1].constant = S.yaw < 0 ? open : 1;
  const r = (S.yaw * Math.PI) / 180, phone = innerWidth < 700, d = (phone ? mix(1.75, 2.5, smooth(10, 80, a)) : mix(1.55, 2.1, smooth(10, 80, a))) * Math.max(1, 0.62 / camera.aspect * 0.9), target = new THREE.Vector3(0, -0.74, mix(0.1, 0.06, smooth(30, 80, a)));
  camera.position.set(target.x + d * Math.sin(r), target.y, target.z + d * Math.cos(r)); camera.lookAt(target);
  camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * (phone ? 0.12 : 0.05), innerWidth, innerHeight);
  key.position.set(camera.position.x - 2.5 * Math.cos(r), 2.2, camera.position.z + 2.5 * Math.sin(r)); rim.position.set(-camera.position.x, 1, -camera.position.z);
  const sg = Math.sign(S.yaw) || 1; for (const [m, x] of [[face, 0], [air, 0.004], [cutUp, 0.007], [cutLow, 0.007]]) { m.visible = a > 61.5; m.position.x = sg * x; }
  for (const L of LETTERS) {
    const pose = now.t[L.tongue] * L.lips.reduce((s, i) => s + now.l[i], 0), off = Math.abs(S.yaw - L.view), seen = smooth(22, 8, off), made = smooth(0.8, 0.99, pose), on = pose > 0.985 && off < 7;
    L.lit += ((S.light ? made * (0.16 + 0.84 * seen ** 2) : 0) - L.lit) * (1 - Math.exp(-dt * 8)); L.mat.opacity = L.lit; L.mat.color.setRGB(1 + 1.1 * seen, 0.82 + 0.8 * seen, 0.55 + 0.45 * seen); L.mesh.visible = L.lit > 0.01; if (L.view) L.mesh.position.x = Math.sign(S.yaw) * 1.6 * CM;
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
