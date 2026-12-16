// The first puzzle: five marks cut in stone hang over a haetae. Each is a line its mouth can draw; found, it flies up.
// Built on the haetae model (mouth4): a haetae on a stone turntable. Nothing is pressed: three cranks turn it, move its tongue
// and open its mouth. The picture is drawn small and shown large, so every dot is a square. All made in code.
import * as THREE from "three";

const mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180;
/** the section's units (cm of a mouth, front to +x) in the creature, whose head is a ball of radius 1 */
const KZ = 0.165, KY = 0.135, MY = -0.12;
const P = (x, y, side = 0) => V3(side * KZ, MY + (y - 7.75) * KY, 0.92 + (x - 6.9) * KZ);

// ------------------------------------------------------------------ scene
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1); renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, 4, 60);
{ // dusk
  const c = document.createElement("canvas"); c.width = 4; c.height = 256; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#3f4480"); g.addColorStop(0.5, "#8b74a8"); g.addColorStop(0.85, "#eba898"); g.addColorStop(1, "#f6c9a0"); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
scene.add(new THREE.HemisphereLight("#fff4ff", "#b08a96", 1.4));
const key = new THREE.DirectionalLight("#fff0d8", 1.6); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 3; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03;
Object.assign(key.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 1, far: 18 }); key.position.set(-3, 5.2, 4.6); key.target.position.set(0, -1, 0); scene.add(key, key.target);
const lamp = new THREE.PointLight("#ffb46a", 0.7, 2.2); lamp.position.copy(P(1, 7.5));
const GRAD = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat); GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true;

const planes = [new THREE.Plane(V3(-1, 0, 0), 2), new THREE.Plane(V3(0, 1, 0), 0)], LID = 0.3;
const clay = (color, { roughness, sheen, ...o } = {}) => new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...o });
const cutClay = (color, o) => clay(color, { clippingPlanes: planes, clipIntersection: true, clipShadows: true, side: THREE.DoubleSide, ...o });
const SKIN = "#35a79f", SCALE = "#268a8c", MUZZLE = "#f8e8c0", CORAL = "#d5483f", TONGUE_C = "#f58f93", TOOTH = "#fffaf0", INNER = "#8f2f3a", GOLD = "#f6c64a", FLAME = ["#f59a3c", "#e8573a"];
const add = (parent, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
const ball = new THREE.SphereGeometry(1, 40, 28), box = new THREE.BoxGeometry(1, 1, 1);
// far away: a moon and two hills
{ const far = (c) => new THREE.MeshBasicMaterial({ color: c }); add(scene, new THREE.CircleGeometry(1, 40), far("#fff1c9"), -4.9, 0.6, -14, 0.95).castShadow = false;
  for (const [x, y, s, c] of [[-4.2, -8.6, 6.4, "#57508a"], [4.6, -9.6, 7.2, "#4b4a80"], [0.5, -11.2, 8.2, "#3f4174"]]) add(scene, new THREE.CircleGeometry(1, 48), far(c), x, y, -12 + s * 0.1, s).castShadow = false; }

// ------------------------------------------------------------------ the turntable and the machine under it
const stage = new THREE.Group(); scene.add(stage);
const STONE = "#bdb7c9", STONE2 = "#8e88a0", RING_N = 48, RING_R = 1.72;
add(stage, new THREE.CylinderGeometry(1.5, 1.6, 0.32, 40), clay(STONE), 0, -1.78, 0); add(stage, new THREE.CylinderGeometry(RING_R, RING_R, 0.14, 48), clay(STONE2), 0, -1.99, 0);
for (let i = 0; i < RING_N; i++) { const a = (i / RING_N) * 2 * Math.PI, t = add(stage, box, clay(STONE2), (RING_R + 0.04) * Math.sin(a), -1.99, (RING_R + 0.04) * Math.cos(a), 0.11, 0.14, 0.12); t.rotation.y = a; }
for (const [a, r, s] of [[0.5, 1.25, 0.2], [2.2, 1.3, 0.16], [3.6, 1.2, 0.22], [5.1, 1.3, 0.15], [-0.4, 1.35, 0.12]]) add(stage, ball, clay("#7fb46f"), r * Math.sin(a), -1.62, r * Math.cos(a), s, 0.05, s * 0.8);
const WOOD = "#96623f", WOOD2 = "#b9824f", WOOD3 = "#6f4630", FRONT = 1.6, GZ = FRONT + 0.02;
add(scene, box, clay(WOOD), 0, -2.83, 0, 4.5, 1.5, FRONT * 2); add(scene, box, clay(WOOD2), 0, -2.1, 0, 4.64, 0.1, FRONT * 2 + 0.14); add(scene, box, clay(WOOD3), 0, -3.55, 0, 4.64, 0.1, FRONT * 2 + 0.14);
for (const x of [-0.875, 0.875]) add(scene, box, clay(WOOD3), x, -2.83, FRONT, 0.05, 1.4, 0.03);
function gearGeo(R, n, depth, holes) {
  const s = new THREE.Shape(), r1 = R * 0.8, q = (2 * Math.PI) / n; let first = true;
  for (let i = 0; i < n; i++) for (const [r, d] of [[r1, -0.3], [R, -0.17], [R, 0.17], [r1, 0.3]]) { const a = i * q + d * q, x = r * Math.cos(a), y = r * Math.sin(a); if (first) { s.moveTo(x, y); first = false; } else s.lineTo(x, y); }
  for (let i = 0; i < holes; i++) { const a = ((i + 0.5) / holes) * 2 * Math.PI, h = new THREE.Path(); h.absarc(R * 0.47 * Math.cos(a), R * 0.47 * Math.sin(a), R * 0.15, 0, 7, true); s.holes.push(h); }
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
}
const BIG = { R: 0.46, n: 12 }, SMALL = { R: 0.23, n: 6 }, REACH = 0.9 * (BIG.R + SMALL.R), CY = -2.9;
/** a crank: the wheel a hand turns, the small wheel it drives. a is the crank's angle, to where it is going by itself */
const cranks = [["tongue", -1.75, TONGUE_C, -150, 150], ["head", 0, SKIN, -400, 400], ["lips", 1.75, CORAL, 0, 300]].map(([name, x, color, lo, hi]) => {
  const big = add(scene, gearGeo(BIG.R, BIG.n, 0.1, 6), clay("#eab04a"), x, CY, GZ), small = add(scene, gearGeo(SMALL.R, SMALL.n, 0.1, 0), clay("#c9773f"), x, CY + REACH, GZ);
  add(big, ball, clay(color), 0, 0, 0.12, 0.13, 0.13, 0.07); add(big, ball, clay("#fff3d6"), BIG.R * 0.47, 0, 0.19, 0.075); add(big, new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), clay(WOOD3), BIG.R * 0.47, 0, 0.13).rotation.x = Math.PI / 2;
  add(small, ball, clay(WOOD3), 0, 0, 0.11, 0.07, 0.07, 0.04);
  return { name, x, big, small, a: 0, to: null, lo: lo * RAD, hi: hi * RAD };
});
const G = Object.fromEntries(cranks.map((c) => [c.name, c]));
// the two pulleys: a rope from each small wheel over a wheel on a post, and a weight that shows how far it is wound
const PY = 0.42, LOW = -1.72, HIGH = -0.05, ropeMat = clay("#f3e2c0");
for (const c of [G.tongue, G.lips]) {
  const s = Math.sign(c.x), x = c.x; add(scene, box, clay(WOOD3), x, (PY - 2.05) / 2 + 0.05, FRONT - 0.12, 0.1, PY + 2.25, 0.1); add(scene, box, clay(WOOD3), x, PY, FRONT - 0.04, 0.08, 0.08, 0.2);
  c.wheel = add(scene, gearGeo(0.17, 8, 0.07, 0), clay("#c9773f"), x, PY, GZ); add(c.wheel, ball, clay(WOOD3), 0, 0, 0.08, 0.05, 0.05, 0.03);
  add(scene, box, ropeMat, x - s * 0.15, (PY + CY + REACH) / 2, GZ + 0.04, 0.035, PY - CY - REACH, 0.035);
  c.rope = add(scene, box, ropeMat, x + s * 0.15, 0, GZ + 0.04, 0.035, 1, 0.035); c.weight = new THREE.Group(); c.weight.position.set(x + s * 0.15, 0, GZ + 0.04); scene.add(c.weight);
  add(c.weight, ball, clay(c === G.tongue ? TONGUE_C : CORAL), 0, 0, 0, 0.12, 0.13, 0.12); add(c.weight, ball, clay(GOLD), 0, 0.13, 0, 0.05);
}

// ------------------------------------------------------------------ the haetae
const being = new THREE.Group(); stage.add(being); being.add(lamp);
const body = new THREE.Group(); being.add(body);
add(body, ball, clay(SKIN), 0, -1.12, -0.08, 0.62, 0.46, 0.56); add(body, ball, clay(MUZZLE), 0, -1.16, 0.18, 0.42, 0.34, 0.34);
for (const s of [-1, 1]) { add(body, ball, clay(MUZZLE), s * 0.28, -1.47, 0.2, 0.21, 0.13, 0.28); const h = add(body, ball, clay(SKIN), s * 0.6, -1.06, 0.14, 0.15, 0.27, 0.16); h.rotation.z = s * 0.7; add(body, ball, clay(MUZZLE), s * 0.69, -1.25, 0.2, 0.13, 0.1, 0.15); }
for (let i = 0; i < 14; i++) { const a = (i % 7) * 0.5 + 1.65 + (i > 6 ? 0.25 : 0), y = i > 6 ? -1.22 : -0.98, r = i > 6 ? 0.6 : 0.56; add(body, ball, clay(SCALE), r * Math.cos(a) * 1.02, y, -0.08 - r * Math.sin(a) * 0.93, 0.09, 0.07, 0.09); }
const collar = add(body, new THREE.TorusGeometry(0.47, 0.055, 8, 28), clay("#d5483f"), 0, -0.9, 0.02); collar.rotation.x = Math.PI / 2;
const bell = new THREE.Group(); bell.position.set(0, -0.9, 0.5); body.add(bell); add(bell, ball, clay(GOLD), 0, -0.1, 0.02, 0.1); add(bell, box, clay("#8a5a20"), 0, -0.14, 0.11, 0.1, 0.02, 0.02);
const tail = new THREE.Group(); tail.position.set(0, -1.25, -0.55); body.add(tail);
for (let i = 0; i < 6; i++) add(tail, ball, clay(SKIN), 0, i * 0.15, -0.12 - 0.3 * Math.sin(i * 0.62), 0.12 - i * 0.008);
for (const [y, z, s, k] of [[0.92, -0.18, 0.17, 0], [1.1, -0.1, 0.13, 1], [0.98, -0.34, 0.12, 1], [1.24, -0.02, 0.08, 0]]) add(tail, ball, clay(FLAME[k]), 0, y, z, s);
// the head: one skin from the edge of the mouth to the back
const U = 140, W = 80, skin = new THREE.BufferGeometry(); skin.setAttribute("position", new THREE.BufferAttribute(new Float32Array((U + 1) * (W + 1) * 3), 3)); skin.setAttribute("color", new THREE.BufferAttribute(new Float32Array((U + 1) * (W + 1) * 3), 3));
{ const idx = []; for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i; idx.push(a, a + U + 1, a + 1, a + 1, a + U + 1, a + U + 2); } skin.setIndex(idx); }
const headMesh = new THREE.Mesh(skin, cutClay("#ffffff", { vertexColors: true })); headMesh.castShadow = headMesh.receiveShadow = true; being.add(headMesh);
const SHAPE = V3(1.1, 1, 1.0);
/** the edge of the mouth by how it is held: half width, half height, how square; lips' thickness */
const RIM = [{ w: 0.12, h: 0.012, n: 2.4, t: 0.135 }, { w: 0.37, h: 0.2, n: 2.6, t: 0.065 }, { w: 0.33, h: 0.31, n: 2.2, t: 0.07 }];
const MC = [0, -0.03, -0.1]; // where the mouth's middle is, up and down
let R0 = { w: 0.12, h: 0.012, n: 2.4, t: 0.135, y: 0 };
function rimAt(R, a) { const co = Math.cos(a), si = Math.sin(a), k = (Math.abs(co) ** R.n + Math.abs(si) ** R.n) ** (-1 / R.n); return [R.w * co * k, MY + R.y + R.h * si * k]; }
/** the head's surface in front of (x, y) */
const surf = (x, y) => Math.sqrt(Math.max(0.05, 1 - (x / SHAPE.x) ** 2 - (y / SHAPE.y) ** 2)) * SHAPE.z;
function skinAt(R, a, v) { // v 0 at the mouth, 1 at the back
  const [rx, ry] = rimAt(R, a), d0 = V3(rx / SHAPE.x, ry / SHAPE.y, surf(rx, ry) / SHAPE.z).normalize(), m = V3(0, MY, Math.sqrt(1 - MY * MY)).normalize();
  const th0 = Math.acos(Math.min(1, d0.dot(m))), e1 = V3(1, 0, 0), e2 = V3().crossVectors(m, e1).normalize().multiplyScalar(1);
  const x = d0.dot(e1), y = d0.dot(e2), p0 = Math.atan2(y, x), p1 = Math.atan2(Math.sin(a), Math.cos(a)), dp = Math.atan2(Math.sin(p1 - p0), Math.cos(p1 - p0)), ph = p0 + dp * smooth(0, 0.22, v), th = mix(th0, Math.PI, v ** 1.25);
  return m.clone().multiplyScalar(Math.cos(th)).addScaledVector(e1, Math.sin(th) * Math.cos(ph)).addScaledVector(e2, Math.sin(th) * Math.sin(ph)).multiply(SHAPE);
}
const cSkin = new THREE.Color(SKIN), cMuz = new THREE.Color(MUZZLE), cScale = new THREE.Color(SCALE);
function buildHead() {
  const p = skin.attributes.position, c = skin.attributes.color; let q = 0; const t = new THREE.Color();
  for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++, q++) {
    const v = skinAt(R0, (i / U) * 2 * Math.PI, j / W); p.setXYZ(q, v.x, v.y, v.z); const far = smooth(0.46, 0.5, Math.hypot(v.x / 1.25, v.y - MY) + (v.z < 0 ? 1 : 0)); t.copy(cMuz).lerp(cSkin, far);
    if (far === 1 && v.z < 0.25) { const row = Math.floor((v.y + 2) * 5.5), a = Math.atan2(v.x, -v.z) * 5 + (row % 2) * 1.57; if (Math.sin(a) > 0.2 && ((v.y + 2) * 5.5) % 1 > 0.35) t.copy(cScale); }
    c.setXYZ(q, t.r, t.g, t.b);
  }
  p.needsUpdate = c.needsUpdate = true; skin.computeVertexNormals();
}
// eyes, brows, nose, ears, mane, horn
const eyes = [], leaves = [];
for (let k = 0; k < 13; k++) { const a = mix(-2.45, 2.45, k / 12), w = add(being, ball, cutClay(FLAME[k % 2]), 1.12 * Math.sin(a), 1.0 * Math.cos(a), -0.3, 0.25, 0.25, 0.2); w.userData.mane = true; if (k < 12) { const b = mix(-2.3, 2.3, k / 11); add(being, ball, cutClay(FLAME[(k + 1) % 2]), 0.95 * Math.sin(b), 0.88 * Math.cos(b), -0.62, 0.24, 0.24, 0.2); } }
for (const s of [-1, 1]) {
  const e = new THREE.Group(), x = s * 0.42, y = 0.48; e.position.set(x, y, surf(x, y) + 0.015); e.lookAt(e.position.clone().multiplyScalar(2)); being.add(e); eyes.push(e);
  add(e, ball, cutClay("#ffd84a"), 0, 0, 0, 0.17, 0.18, 0.09); add(e, ball, cutClay("#2a2030"), s * -0.02, -0.01, 0.06, 0.08, 0.09, 0.05); add(e, ball, cutClay("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.5 }), 0.02, 0.04, 0.1, 0.03);
  const brow = add(being, ball, cutClay("#fff3d6"), s * 0.43, 0.8, surf(0.43, 0.8) + 0.03, 0.19, 0.055, 0.07); brow.rotation.z = -s * 0.22; brow.castShadow = false; add(being, ball, cutClay("#fff3d6"), s * 0.63, 0.74, surf(0.63, 0.74) + 0.03, 0.075);
  const k = add(being, ball, cutClay("#f39a8c"), s * 0.7, 0.05, surf(0.7, 0.05) - 0.02, 0.14, 0.09, 0.06); k.lookAt(k.position.clone().multiplyScalar(2)); k.castShadow = false;
  const ear = add(being, ball, clay(SKIN), s * 0.74, 0.86, 0.02, 0.2, 0.25, 0.1), inner = add(being, ball, clay("#f39a8c"), s * 0.74, 0.85, 0.08, 0.11, 0.15, 0.06); leaves.push([ear, s], [inner, s]);
}
const nose = add(being, ball, cutClay("#3b2f3a"), 0, 0.24, surf(0, 0.24) + 0.03, 0.1, 0.06, 0.06);
const sprout = new THREE.Group(); sprout.position.set(0, 0.93, 0.28); sprout.rotation.x = 0.28; being.add(sprout);
add(sprout, new THREE.ConeGeometry(0.12, 0.44, 10), clay(GOLD), 0, 0.2, 0); add(sprout, new THREE.TorusGeometry(0.1, 0.035, 6, 14), clay("#fff3d6"), 0, 0.03, 0).rotation.x = Math.PI / 2;

// ------------------------------------------------------------------ inside the mouth
const N = 120;
const flow = (q) => { const c = new THREE.CatmullRomCurve3(q.map(([x, y]) => V3(x, y, 0)), true, "centripetal"); return Array.from({ length: N }, (_, i) => { const v = c.getPoint(i / N); return [v.x, v.y]; }); };
const spline = (q, n) => new THREE.CatmullRomCurve3(q.map(([x, y]) => V3(x, y, 0)), false, "centripetal").getPoints(n).map((v) => [v.x, v.y]);
const BASE = [0.6, 4.0], FLOOR = [2.6, 4.3];
const T = {
  rest: [BASE, [0.1, 5.2], [0.2, 6.5], [0.9, 7.5], [2.2, 7.9], [3.6, 7.6], [4.7, 7.1], [5.3, 6.8], [5.5, 6.55], [5.0, 6.3], [4.3, 5.7], FLOOR],
  wide: [[0.8, 4.0], [0.4, 4.4], [0.5, 4.85], [0.9, 5.1], [1.6, 5.15], [2.4, 5.1], [3.2, 5.0], [3.8, 4.95], [4.0, 4.8], [3.7, 4.65], [3.0, 4.5], [2.0, 4.2]],
  back: [BASE, [0.05, 5.3], [-0.15, 7.2], [0.1, 8.9], [1.0, 9.85], [2.4, 9.8], [3.8, 9.5], [4.9, 9.05], [5.2, 8.7], [4.7, 8.2], [4.0, 6.5], FLOOR],
  tip: [BASE, [0.25, 5.0], [0.4, 6.1], [1.1, 6.75], [2.3, 6.85], [3.5, 6.9], [4.4, 7.35], [4.95, 8.6], [5.35, 9.5], [5.75, 8.6], [5.0, 6.2], FLOOR],
};
const FLESH = [[T.rest, T.rest, T.wide], [T.back, T.back, T.back], [T.tip, T.tip, T.tip]].map((r) => r.map(flow));
const CAVE = ((q) => { const c = new THREE.CatmullRomCurve3(q.map(([x, y]) => V3(x, y, 0)), true, 'centripetal'); return Array.from({ length: N }, (_, i) => { const v = c.getPointAt(i / N); return [v.x, v.y]; }); })([[6.5, 7.4], [6.2, 8.6], [5.7, 9.6], [4.6, 10.4], [3, 10.75], [1.2, 10.5], [-0.2, 9.8], [-1.1, 8.4], [-1.3, 6.6], [-1.1, 4.6], [-0.3, 3.4], [1.2, 3.2], [2.8, 3.6], [4.4, 4.4], [5.6, 5.5], [6.3, 6.5]]);
function solid(contour, half, edge, taper) {
  const ring = [], m = contour.length, idx = [], R = []; for (let k = 0; k <= 12; k++) { const t = -1 + k / 6, a = Math.abs(t); R.push([Math.sign(t) * (1 - (1 - a) ** 1.8), edge * (1 - Math.sqrt(1 - a ** 3.2))]); }
  const nor = contour.map((p, i) => { const a = contour[(i + m - 1) % m], b = contour[(i + 1) % m], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
  let area = 0; contour.forEach((p, i) => { const b = contour[(i + 1) % m]; area += p[0] * b[1] - b[0] * p[1]; }); const s = area > 0 ? -1 : 1;
  for (const [side, inset] of R) contour.forEach((p, i) => ring.push(P(p[0] + s * nor[i][0] * inset, p[1] + s * nor[i][1] * inset, side * half * (taper ? 1 - 0.4 * smooth(3.2, 5.8, p[0]) : 1))));
  for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < m; i++) { const a = r * m + i, b = r * m + ((i + 1) % m); idx.push(a, b, a + m, b, b + m, a + m); }
  for (const t of THREE.ShapeUtils.triangulateShape(contour.map((p) => new THREE.Vector2(...p)), [])) { const o = (R.length - 1) * m; idx.push(...t, o + t[0], o + t[2], o + t[1]); }
  const g = new THREE.BufferGeometry().setFromPoints(ring); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const tongue = new THREE.Mesh(new THREE.BufferGeometry(), clay(TONGUE_C, { side: THREE.DoubleSide, roughness: 0.55 })); tongue.castShadow = tongue.receiveShadow = true; being.add(tongue);
{ // the hollow: seen from inside; only its far walls are drawn
  const g = solid(CAVE.map(([x, y]) => [2.6 + (x - 2.6) * 1.05, 7 + (y - 7) * 1.05]), 2.6, 0.02); const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ color: INNER, gradientMap: GRAD, side: THREE.DoubleSide, clippingPlanes: planes, clipIntersection: true })); m.userData.cave = true; being.add(m);
  // open in front, where the lips are
  const p = g.attributes.position, idx = [...g.index.array], keep = []; for (let t = 0; t < idx.length; t += 3) { const z = (p.getZ(idx[t]) + p.getZ(idx[t + 1]) + p.getZ(idx[t + 2])) / 3; if (z < 0.74) keep.push(idx[t], idx[t + 1], idx[t + 2]); } g.setIndex(keep);
}
const layer = (mat) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.receiveShadow = true; being.add(m); return m; };
const face = layer(clay("#fde7c6", { side: THREE.DoubleSide })), lipCut = layer(clay(CORAL, { side: THREE.DoubleSide })), teethCut = layer(clay(TOOTH, { side: THREE.DoubleSide })), behind = layer(new THREE.MeshToonMaterial({ color: INNER, gradientMap: GRAD, side: THREE.DoubleSide }));
const turn = new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1), flat = (mesh, shapes) => { mesh.geometry.dispose(); mesh.geometry = new THREE.ShapeGeometry(shapes, 20).applyMatrix4(turn); mesh.geometry.computeVertexNormals(); };
function buildCut() { // the head cut down its middle, like a fruit
  const out = []; for (let k = 0; k <= 90; k++) { const t = skinAt(R0, Math.PI / 2, k / 90); out.push(new THREE.Vector2(t.z, t.y)); } for (let k = 89; k >= 0; k--) { const t = skinAt(R0, -Math.PI / 2, k / 90); out.push(new THREE.Vector2(t.z, t.y)); }
  const top = out[0], low = out.at(-1), inner = CAVE.map(([x, y]) => P(x, y)).map((v) => new THREE.Vector2(v.z, v.y));
  flat(face, [new THREE.Shape([...out, ...inner.slice(4, N - 3).reverse()])]);
  { const b = new THREE.Shape([[0.6, 0.13], [0.9, 0.0], [0.93, -0.2], [0.9, -0.42], [0.6, -0.52]].map(([z, y]) => new THREE.Vector2(z, y))); flat(behind, [b]); }
  const disc = (v, s) => { const h = new THREE.Shape(); h.absellipse(v.x + R0.t * 0.1, v.y + s * R0.t * 0.1, R0.t, R0.t, 0, 7); return h; }; flat(lipCut, [disc(top, 1), disc(low, -1)]);
  const open = 1 - now.l[0]; const tooth = (z, y, d) => { const h = new THREE.Shape(), w = 0.055, l = 0.2; h.moveTo(z - w, y); h.lineTo(z - w * 0.6, y + d * l); h.quadraticCurveTo(z, y + d * (l + 0.03), z + w * 0.6, y + d * l); h.lineTo(z + w, y); return h; };
  flat(teethCut, open > 0.3 ? [tooth(0.83, teethY(1), -1), tooth(0.8, teethY(-1), 1)] : []);
}
const teethY = (up) => (MY + R0.y + up * (R0.h + 0.02));
// lips: a soft ring
const LU = 96, LV = 16, lipGeo = new THREE.BufferGeometry(); lipGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array((LU + 1) * (LV + 1) * 3), 3));
{ const idx = []; for (let i = 0; i < LU; i++) for (let j = 0; j < LV; j++) { const a = i * (LV + 1) + j; idx.push(a, a + 1, a + LV + 1, a + 1, a + LV + 2, a + LV + 1); } lipGeo.setIndex(idx); }
const lips = new THREE.Mesh(lipGeo, cutClay(CORAL, { roughness: 0.5 })); lips.castShadow = true; being.add(lips);
function buildLips() {
  const p = lipGeo.attributes.position; let q = 0;
  for (let i = 0; i <= LU; i++) {
    const a = (i / LU) * 2 * Math.PI, [x, y] = rimAt(R0, a), [x1, y1] = rimAt(R0, a + 0.01), l = Math.hypot(x1 - x, y1 - y) || 1, n = [(y1 - y) / l, -(x1 - x) / l], c = V3(x, y, surf(x, y));
    for (let j = 0; j <= LV; j++) { const b = (j / LV) * 2 * Math.PI; p.setXYZ(q++, c.x + n[0] * R0.t * Math.cos(b), c.y + n[1] * R0.t * Math.cos(b), c.z + R0.t * 0.75 * Math.sin(b)); }
  }
  p.needsUpdate = true; lipGeo.computeVertexNormals();
}
// teeth: two above with the breath's gap between them, two small ones below
const teeth = [new THREE.Group(), new THREE.Group()]; being.add(...teeth);
const GAP = { h: 0.27, w: 0.15 };
function toothGeo(w, h, slant) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(slant * 0.05, -h * 0.55); s.bezierCurveTo(slant * 0.08, -h * 0.78, slant * 0.45, -h * 0.92, slant, -h * 0.97); s.quadraticCurveTo(slant + 0.02, -h, slant + 0.05, -h); s.lineTo(w - 0.07, -h); s.quadraticCurveTo(w, -h, w, -h * 0.8); s.lineTo(w, 0.05); s.lineTo(0, 0.05); const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 4, curveSegments: 14 }); return g; }
const toothMat = cutClay(TOOTH, { roughness: 0.35 });
for (const s of [-1, 1]) { const u = add(teeth[0], toothGeo(0.3, GAP.h, GAP.w), toothMat); u.scale.x = s; const d = add(teeth[1], toothGeo(0.2, 0.17, 0.015), toothMat); d.scale.set(s, -1, 1); }
// throat: a round way in, lit from within
const TH = { y: MY - 0.13, z: -0.24, r: 0.2 }, hole = add(being, new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: "#4a1822" }), 0, TH.y, TH.z - 0.004, TH.r); hole.castShadow = false;
const ring = add(being, new THREE.TorusGeometry(TH.r, 0.045, 16, 60), cutClay("#c9595a"), 0, TH.y, TH.z);

// ------------------------------------------------------------------ the letters
function line(pts, r, closed, hard) {
  const c = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) if (pts[i].distanceTo(pts[i - 1]) > 1e-5) c.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
  const seg = 160, g = new THREE.TubeGeometry(c, seg, r, 12, false), v = g.attributes.position, cap = (t) => Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, t / 0.035)) ** 2));
  const w = (t) => (closed ? 1 : (0.8 + 0.35 * Math.exp(-(((t - 0.07) / 0.1) ** 2)) + 0.15 * Math.sin(Math.PI * t)) * cap(t) * mix(0.35 + 0.65 * smooth(1, 0.8, t), 1, hard) * cap(1 - t));
  for (let i = 0; i <= seg; i++) { const m = c.getPointAt(i / seg), k = w(i / seg); for (let j = 0; j <= 12; j++) { const q = i * 13 + j; v.setXYZ(q, m.x + (v.getX(q) - m.x) * k, m.y + (v.getY(q) - m.y) * k, m.z + (v.getZ(q) - m.z) * k); } }
  return g;
}
function even(q, count) { const len = [0]; for (let i = 1; i < q.length; i++) len.push(len[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const L = len.at(-1), o = []; let k = 1; for (let i = 0; i < count; i++) { const s = (L * i) / (count - 1); while (k < q.length - 1 && len[k] < s) k++; const u = (s - len[k - 1]) / (len[k] - len[k - 1] || 1); o.push([mix(q[k - 1][0], q[k][0], u), mix(q[k - 1][1], q[k][1], u)]); } return o; }
const blend = (a, b, c) => { const A = even(a, 80), B = even(b, 80); return A.map((p, i) => P(mix(p[0], B[i][0], c), mix(p[1], B[i][1], c))); };
const gLine = spline([[5.05, 8.8], T.back[6], T.back[5], T.back[4], T.back[3], T.back[2], T.back[1], [0.35, 4.4]].map(([x, y]) => [x + 0.35 * (x < 1 ? 1 : 0), y - 0.4 * (x > 0.6 ? 1 : 0)]), 90);
const nLine = spline([[5.35, 9.35], [5.2, 8.5], [4.85, 7.3], T.tip[5], T.tip[4], T.tip[3]].map(([x, y]) => [x, y - 0.4 * (x < 4.8 ? 1 : 0)]), 90);
const ringPts = (n, f) => Array.from({ length: n + 1 }, (_, i) => f((i / n) * 2 * Math.PI));
const LETTERS = [
  { name: "g", tongue: 1, lips: [1, 2], view: 90, r: 0.058, pts: (c) => blend(gLine, [[5.0, 9.3], [0.6, 9.3], [0.6, 4.6]], c) },
  { name: "n", tongue: 2, lips: [1, 2], view: 90, r: 0.058, pts: (c) => blend(nLine, [[5.1, 9.6], [5.1, 6.45], [0.9, 6.45]], c) },
  { name: "m", tongue: 0, lips: [0], view: 0, r: 0.032, closed: true, pts: (c) => ringPts(96, (a0) => { const a = a0 + 2.36, co = Math.cos(a), si = Math.sin(a), n = 2.9, k = (Math.abs(co) ** n + Math.abs(si) ** n) ** (-1 / n), q = 1 / Math.max(Math.abs(co), Math.abs(si)); const x = mix(0.262 * co * k, 0.23 * co * q, c), y = MY + mix(0.168 * si * k, 0.21 * si * q, c); return V3(x, y, surf(x, y) + 0.045); }) },
  { name: "s", tongue: 0, lips: [1], view: 0, r: 0.027, pts: (c) => Array.from({ length: 81 }, (_, i) => { const t = i / 40 - 1, u = Math.abs(t); return V3(Math.sign(t) * mix(GAP.w * (0.07 * u + 0.93 * u ** 5), 0.2 * u, c), MY + 0.155 - GAP.h * u, 0.965); }) },
  { name: "o", tongue: 0, lips: [2], view: 0, r: 0.034, closed: true, pts: (c) => ringPts(96, (a) => { const r = TH.r * (1 + (1 - c) * (0.05 * Math.sin(2 * a + 0.6) + 0.04 * Math.cos(3 * a))); return V3(r * Math.cos(a), TH.y + r * Math.sin(a), TH.z + 0.07); }) },
];
for (const L of LETTERS) {
  L.mat = new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, depthWrite: false, opacity: 0 }); L.mesh = new THREE.Mesh(new THREE.BufferGeometry(), L.mat); L.mesh.renderOrder = 5; L.under = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: "#2a2030", transparent: true, depthWrite: false, opacity: 0 })); L.under.renderOrder = 4; being.add(L.under, L.mesh); L.was = false; L.lit = 0; L.sound = new Audio("mouth/say/" + L.name + ".m4a");
}
// sparkles
const MOTES = 60, motes = [], moteGeo = new THREE.OctahedronGeometry(0.03), moteMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 0.6) });
for (let i = 0; i < MOTES; i++) { const m = new THREE.Mesh(moteGeo, moteMat); m.visible = false; being.add(m); motes.push({ m, t: 9, v: V3(), life: 1 }); }
let moteI = 0; const burst = (L) => { const pts = L.pts(S.carve), x = L.mesh.position.x; for (let k = 0; k < 26; k++) { const o = motes[moteI++ % MOTES], p = pts[Math.floor(Math.random() * pts.length)]; o.m.position.set(p.x + x, p.y, p.z); const s = L.view ? V3(Math.sign(x) * 0.5, 0, 0) : V3(0, 0, 0.5); o.v.set((Math.random() - 0.5) * 0.9, 0.3 + Math.random() * 0.7, (Math.random() - 0.5) * 0.9).add(s); o.t = 0; o.life = 0.7 + Math.random() * 0.6; } };

// ------------------------------------------------------------------ the board above: five marks cut in stone, in no order a reader knows
const board = new THREE.Group(); board.position.set(0, 2.12, 0.5); scene.add(board);
add(board, box, clay(WOOD), 0, 0, 0, 3.72, 0.8, 0.12); for (const y of [-0.43, 0.43]) add(board, box, clay(WOOD3), 0, y, 0.02, 3.86, 0.08, 0.2); for (const x of [-1.5, 1.5]) add(board, box, ropeMat, x, 1.2, 0, 0.04, 1.6, 0.04);
const tiles = ["s", "g", "o", "n", "m"].map((name, i) => {
  const L = LETTERS.find((l) => l.name === name), t = new THREE.Group(); t.position.set((i - 2) * 0.7, 0, 0.08); board.add(t); L.slab = add(t, box, clay(STONE), 0, 0, 0, 0.6, 0.6, 0.08);
  // the mark as it is seen when the mouth is to the left, or from the front
  const raw = L.pts(1).map((p) => (L.view ? [-p.z, p.y] : [p.x, p.y])), xs = raw.map((p) => p[0]), ys = raw.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = 0.34 / Math.max(x1 - x0, y1 - y0);
  L.glyph = new THREE.Mesh(line(raw.map(([x, y]) => V3((x - (x0 + x1) / 2) * k, (y - (y0 + y1) / 2) * k, 0.06)), 0.028, L.closed, 1), new THREE.MeshBasicMaterial({ color: "#5d5874" })); t.add(L.glyph);
  L.tile = t; L.found = false; L.pop = 0; return L;
});
board.traverse((m) => (m.castShadow = false));
const orb = add(scene, ball, new THREE.MeshBasicMaterial({ color: "#ffe27a" }), 0, 0, 0, 0.09); orb.visible = false; orb.castShadow = false;
let flying = null, fin = -1, finI = 0;
const say = (L) => { L.pop = 1; L.sound.currentTime = 0; L.sound.play().catch(() => {}); };
function launch(L) { if (L.found || flying) return; const pts = L.pts(S.carve), c = V3(); pts.forEach((p) => c.add(p)); c.multiplyScalar(1 / pts.length); c.x += L.mesh.position.x; being.localToWorld(c); flying = { L, t: 0, from: c, to: L.tile.getWorldPosition(V3()) }; }
function boardStep(dt) {
  if (flying) {
    const f = flying; f.t += dt / 0.8; const t = Math.min(1, f.t); orb.visible = true; orb.position.lerpVectors(f.from, f.to, t * t * (3 - 2 * t)); orb.position.y += 0.5 * Math.sin(Math.PI * t); orb.position.z += 0.8 * Math.sin(Math.PI * t);
    if (t >= 1) { orb.visible = false; f.L.found = true; f.L.pop = 1; f.L.glyph.material.color.set("#ffd75a"); flying = null; if (tiles.every((l) => l.found)) { fin = 0; finI = 0; } }
  }
  if (fin >= 0) { fin += dt; while (finI < 5 && fin > 1.3 + finI * 0.8) { say(tiles[finI++]); hop = 0; } if (finI >= 5) fin = -1; } // all five: the board is read aloud, left to right
  for (const L of tiles) { L.pop = Math.max(0, L.pop - dt * 2.2); L.tile.scale.setScalar(1 + 0.22 * Math.sin(Math.PI * L.pop)); }
}

// ------------------------------------------------------------------ state
const S = { yaw: 0, carve: 0, tw: [1, 0, 0], lw: [1, 0, 0] }, now = { t: [1, 0, 0], l: [1, 0, 0], vt: [0, 0, 0], vl: [0, 0, 0] };
let asked = false, hop = 9, clock = 0, carved = -1, key0 = "", held = null;
function shape() {
  const k = [...now.t, ...now.l].map((v) => v.toFixed(3)).join(); if (k !== key0) {
    key0 = k; const w = (f) => now.l[0] * f(RIM[0], 0) + now.l[1] * f(RIM[1], 1) + now.l[2] * f(RIM[2], 2);
    R0 = { w: Math.max(0.05, w((r) => r.w)), h: Math.max(0.006, w((r) => r.h)), n: w((r) => r.n), t: Math.max(0.04, w((r) => r.t)), y: w((r, i) => MC[i]) };
    buildHead(); buildLips(); buildCut();
    const con = Array.from({ length: N }, (_, i) => { let x = 0, y = 0; for (let t = 0; t < 3; t++) for (let l = 0; l < 3; l++) { const q = now.t[t] * now.l[l]; x += q * FLESH[t][l][i][0]; y += q * FLESH[t][l][i][1]; } return [x, y]; });
    tongue.geometry.dispose(); tongue.geometry = solid(con, 1.5, 0.75, true);
    teeth[0].position.set(0, teethY(1), 0.85); teeth[1].position.set(0, teethY(-1) + 0.07 * now.l[2], 0.8); teeth[0].scale.y = 1 - 0.62 * Math.max(0, now.l[2]); teeth[1].scale.y = 1 - 0.45 * Math.max(0, now.l[2]); teeth.forEach((g) => (g.visible = now.l[0] < 0.6));
  }
  if (carved !== S.carve) { carved = S.carve; for (const L of LETTERS) { L.mesh.geometry.dispose(); L.mesh.geometry = line(L.pts(carved), L.r, L.closed, carved); L.under.geometry.dispose(); L.under.geometry = line(L.pts(carved), L.r + 0.022, L.closed, carved); } }
}
const spring = (x, v, to, dt) => { for (let i = 0; i < 3; i++) { v[i] += (to[i] - x[i]) * 190 * dt - v[i] * 22 * dt; x[i] += v[i] * dt; if (Math.abs(v[i]) < 0.004 && Math.abs(x[i] - to[i]) < 0.002) { x[i] = to[i]; v[i] = 0; } } };
const TURN = SMALL.n / RING_N * (BIG.n / SMALL.n), STEP = 150 * RAD; // the table's turn for one of the crank's
function machine(dt) {
  for (const c of cranks) {
    if (c.to !== null && held !== c) { c.a += (c.to - c.a) * (1 - Math.exp(-dt * 8)); if (Math.abs(c.to - c.a) < 0.002) { c.a = c.to; c.to = null; } }
    c.big.rotation.z = c.a; c.small.rotation.z = -(BIG.n / SMALL.n) * c.a + (Math.PI / 2) * (1 + BIG.n / SMALL.n) + Math.PI + Math.PI / SMALL.n;
  }
  S.yaw = (-G.head.a * TURN) / RAD; const u = G.tongue.a / STEP, v = G.lips.a / STEP;
  S.tw = [1 - Math.abs(u), Math.max(0, -u), Math.max(0, u)]; S.lw = [Math.max(0, 1 - v), 1 - Math.abs(v - 1), Math.max(0, v - 1)];
  for (const [c, f] of [[G.tongue, (u + 1) / 2], [G.lips, v / 2]]) { const y = mix(LOW, HIGH, f); c.weight.position.y = y; c.weight.rotation.z = 0.06 * Math.sin(clock * 2 + c.x); c.rope.position.y = (PY + y) / 2; c.rope.scale.y = PY - y; c.wheel.rotation.z = -Math.sign(c.x) * c.a * 1.6; }
}
function frame(dt) {
  clock += dt; machine(dt); for (let k = 0; k < 3; k++) { spring(now.t, now.vt, S.tw, dt / 3); spring(now.l, now.vl, S.lw, dt / 3); }
  shape();
  const a = Math.abs(S.yaw), sg = Math.sign(S.yaw) || 1, open = mix(1.3, -0.012, smooth(38, 63, a)), r = S.yaw * RAD; stage.rotation.y = -r;
  planes[0].normal.set(-sg * Math.cos(r), 0, -sg * Math.sin(r)); planes[0].constant = open; planes[1].constant = -(LID + being.position.y);
  for (const [m, x] of [[face, 0], [lipCut, 0.006], [teethCut, 0.012], [behind, -0.3]]) { m.visible = a > 61.5; m.position.x = sg * x; } hole.visible = ring.visible = a < 55;
  // alive: breath, blink, a hop when it is right
  hop += dt; const h = hop < 0.7 ? Math.sin((hop / 0.7) * Math.PI) : 0, br = Math.sin(clock * 2.1) * 0.008; being.position.y = 0.16 * h; being.scale.set(1 - 0.03 * h - br, 1 + 0.05 * h + br, 1 - 0.03 * h - br);
  leaves.forEach(([m, s]) => (m.rotation.z = -s * (0.3 + 0.06 * Math.sin(clock * 1.9) + 0.35 * h)));
  sprout.rotation.z = 0.22 * h * Math.sin(hop * 22); tail.rotation.x = 0.1 * Math.sin(clock * 2.3) - 0.3 * h; bell.rotation.z = 0.5 * h * Math.sin(hop * 24);
  const bl = clock % 3.7, lid = bl < 0.14 ? Math.abs(bl - 0.07) / 0.07 : 1; eyes.forEach((e) => e.scale.set(1 + 0.12 * h, hop < 1.1 ? 1 + 0.12 * h : Math.max(0.08, lid), 1)); // glad: eyes wide, never narrowed
  for (const L of LETTERS) {
    const pose = now.t[L.tongue] * L.lips.reduce((s, i) => s + now.l[i], 0), off = Math.abs(a - L.view), seen = smooth(22, 8, off), made = smooth(0.8, 0.98, pose), on = pose > 0.97 && off < 7 && (!L.view || S.yaw > 0); // a side mark only with the mouth to the left, as it is cut
    L.lit += (made * (0.1 * seen + 0.9 * seen ** 2) - L.lit) * (1 - Math.exp(-dt * 8)); L.mat.opacity = L.lit; L.mat.color.setRGB(1, 0.93 + 0.07 * Math.sin(clock * 5), 0.42 + 0.2 * Math.sin(clock * 5)); L.mesh.visible = L.lit > 0.01; if (L.view) L.mesh.position.x = sg * 1.62 * KZ; L.under.position.x = L.mesh.position.x - sg * 0.01 * L.view / 90; L.under.position.z = L.view ? 0 : -0.01; L.under.visible = L.mesh.visible; L.under.material.opacity = smooth(0.3, 0.9, L.lit);
    if (on && !L.was && asked) { hop = 0; burst(L); L.sound.currentTime = 0; L.sound.play().catch(() => {}); } L.was = on; if (on && asked) launch(L);
  }
  for (const o of motes) { if (o.t > o.life) { o.m.visible = false; continue; } o.t += dt; o.m.visible = true; o.v.y -= dt * 0.9; o.m.position.addScaledVector(o.v, dt); o.m.rotation.y += dt * 5; o.m.scale.setScalar(Math.max(0.01, 1 - o.t / o.life)); }
  boardStep(dt); renderer.setRenderTarget(small); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}

// ------------------------------------------------------------------ dots: drawn small, edged in the dark, shown large
const small = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) });
const post = new THREE.ShaderMaterial({
  uniforms: { tC: { value: small.texture }, tD: { value: small.depthTexture }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2(camera.near, camera.far) } }, depthTest: false,
  vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
  fragmentShader: `uniform sampler2D tC, tD; uniform vec2 px, nf; varying vec2 vUv;
    float lin(vec2 uv) { float z = texture2D(tD, uv).x * 2. - 1.; return 2. * nf.x * nf.y / (nf.y + nf.x - z * (nf.y - nf.x)); }
    float bayer(vec2 p) { vec2 q = mod(floor(p), 4.); float v = mod(q.x + q.y * 2., 4.) * 4. + mod(q.x * 3. + q.y, 4.); return (v + .5) / 16.; }
    void main() {
      vec3 c = texture2D(tC, vUv).rgb; float d = lin(vUv), raw = texture2D(tD, vUv).x;
      float e = max(max(lin(vUv + vec2(px.x, 0.)), lin(vUv - vec2(px.x, 0.))), max(lin(vUv + vec2(0., px.y)), lin(vUv - vec2(0., px.y)))) - d;
      if (e > .16 && raw < .99999) c *= vec3(.3, .26, .4);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
});
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
const LOOK = -0.66, T11 = Math.tan(11 * RAD);
const size = () => {
  const asp = innerWidth / innerHeight, d = Math.max(3.36 / T11, 2.45 / (T11 * asp)), k = Math.min(2, devicePixelRatio), w = Math.ceil(innerWidth * k), h = Math.ceil(innerHeight * k);
  renderer.setSize(w, h, false); small.setSize(w, h); post.uniforms.px.value.set((1.4 * k) / w, (1.4 * k) / h); camera.aspect = asp; camera.position.set(0, LOOK + 1.25, d); camera.lookAt(0, LOOK, 0); camera.updateProjectionMatrix();
}; size(); addEventListener("resize", size);
let last = performance.now();
(function loop(t) { const dt = Math.min(0.04, Math.max(0, (t - last) / 1000) || 0); last = t; frame(dt); requestAnimationFrame(loop); })(last);

// ------------------------------------------------------------------ hands: a crank is taken and turned around its middle
const el = renderer.domElement, ray = new THREE.Raycaster();
const at = (e) => { ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera); const o = ray.ray.origin, d = ray.ray.direction, t = (GZ + 0.05 - o.z) / d.z; return [o.x + d.x * t, o.y + d.y * t]; };
const over = (e) => { const [x, y] = at(e); return cranks.find((c) => Math.hypot(x - c.x, y - CY) < BIG.R * 1.2) || null; };
const rest = (c) => { // let go: the tongue and the lips settle in a notch, the table only when it is nearly straight
  if (c === G.head) { const yaw = (-c.a * TURN) / RAD, n = [-90, 0, 90].find((v) => Math.abs(v - yaw) < 12); if (n !== undefined) c.to = (-n * RAD) / TURN; } else c.to = Math.round(c.a / STEP) * STEP;
};
el.onpointerdown = (e) => { asked = true; const c = over(e); if (!c) { const hit = ray.intersectObjects(tiles.map((l) => l.slab), false)[0], L = hit && tiles.find((l) => l.slab === hit.object); if (L && L.found) say(L); return; } const [x, y] = at(e); held = c; c.to = null; c.grip = Math.atan2(y - CY, x - c.x); try { el.setPointerCapture(e.pointerId); } catch {} el.style.cursor = "grabbing"; };
el.onpointermove = (e) => {
  if (!held) { el.style.cursor = over(e) ? "grab" : "default"; return; }
  const [x, y] = at(e), g = Math.atan2(y - CY, x - held.x), d = Math.atan2(Math.sin(g - held.grip), Math.cos(g - held.grip)); held.grip = g; held.a = Math.max(held.lo, Math.min(held.hi, held.a + d));
};
el.onpointerup = el.onpointercancel = () => { if (held) rest(held); held = null; el.style.cursor = "default"; };
// keys, for hands that cannot drag: Q W the tongue, A S the head, Z X the lips
addEventListener("keydown", (e) => { const k = "qwaszx".indexOf(e.key.toLowerCase()); if (k < 0) return; asked = true; const c = [G.tongue, G.head, G.lips][k >> 1], s = k % 2 ? 1 : -1; c.to = Math.max(c.lo, Math.min(c.hi, (c.to ?? c.a) + s * (c === G.head ? (90 * RAD) / TURN : STEP))); });
document.querySelectorAll("#answers button").forEach((b, i) => (b.onclick = () => { const L = LETTERS[i]; asked = true; L.was = false; G.tongue.to = [0, -1, 1][L.tongue] * STEP; G.lips.to = L.lips[0] * STEP; G.head.to = (-L.view * RAD) / TURN; }));
document.getElementById("carve").oninput = (e) => { S.carve = +e.target.value; };
G.head.a = (35 * RAD) / TURN; if (!location.search.includes("debug")) document.getElementById("panel").style.display = "none";
window.Model = { tiles,  S, now, frame, G, cranks };
