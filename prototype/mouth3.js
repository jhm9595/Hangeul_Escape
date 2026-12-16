// The mouth model as a small clay creature on a little island. Same puzzle as mouth2: tongue, lips and the side it is
// seen from must all be right; then the line its mouth draws lights up. Everything here is made in code.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** the section's units (cm of a mouth, front to +x) in the creature, whose head is a ball of radius 1 */
const KZ = 0.165, KY = 0.135, MY = -0.12;
const P = (x, y, side = 0) => V3(side * KZ, MY + (y - 7.75) * KY, 0.92 + (x - 6.9) * KZ);

// ------------------------------------------------------------------ scene
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, 0.1, 60);
{ // dusk
  const c = document.createElement("canvas"); c.width = 4; c.height = 256; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#54578c"); g.addColorStop(0.55, "#9a82ab"); g.addColorStop(1, "#e3ab9d"); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
scene.add(new THREE.HemisphereLight("#fbe9ff", "#a77f74", 1.35));
const key = new THREE.DirectionalLight("#ffe6c4", 2.3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 16 }); scene.add(key, key.target);
const rim = new THREE.DirectionalLight("#b9c4ff", 0.8); scene.add(rim);
const lamp = new THREE.PointLight("#ffb46a", 0.7, 2.2); lamp.position.copy(P(1, 7.5));
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.26, 0.4, 1.0)); composer.addPass(new OutputPass());

const planes = [new THREE.Plane(V3(-1, 0, 0), 2), new THREE.Plane(V3(0, 1, 0), 0)], LID = 0.3;
const clay = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.78, sheen: 0.5, sheenColor: new THREE.Color("#fff0e0"), sheenRoughness: 0.6, ...o });
const cutClay = (color, o) => clay(color, { clippingPlanes: planes, clipIntersection: true, clipShadows: true, side: THREE.DoubleSide, ...o });
const SKIN = "#f3d9ae", MUZZLE = "#fbeccd", CORAL = "#e9705f", TONGUE_C = "#f58f93", TOOTH = "#fffaf0", INNER = "#a8413f";
const add = (parent, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
const ball = new THREE.SphereGeometry(1, 40, 28);

// ------------------------------------------------------------------ the island
const isle = new THREE.Group(); isle.position.y = -1.62; scene.add(isle);
{
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const top = new THREE.SphereGeometry(2.25, 64, 32, 0, 7, 0, 0.62), p = top.attributes.position;
  add(isle, new THREE.CylinderGeometry(2.1, 1.75, 0.34, 64), clay("#b58a6a"), 0, -0.2, 0); add(isle, new THREE.SphereGeometry(1, 64, 24, 0, 7, 0, Math.PI / 2), clay("#8db77f"), 0, -0.06, 0, 2.16, 0.22, 2.16);
  add(isle, new THREE.SphereGeometry(1, 48, 20, 0, 7, Math.PI / 2, Math.PI / 2), clay("#94694f"), 0, -0.34, 0, 1.76, 0.75, 1.76);
  const on = (r, a) => [r * Math.cos(a), -0.06 + 0.22 * Math.sqrt(Math.max(0, 1 - (r / 2.16) ** 2)), r * Math.sin(a)];
  for (let i = 0; i < 46; i++) { const r = 1.05 + 0.95 * rnd(), a = rnd() * 6.283, [x, y, z] = on(r, a), h = 0.07 + 0.08 * rnd(); for (const k of [-1, 0, 1]) { const b = add(isle, new THREE.ConeGeometry(0.018, h, 6), clay("#6f9f66"), x + k * 0.025, y + h * 0.45, z); b.rotation.z = -k * 0.4; } }
  for (let i = 0; i < 12; i++) { const [x, y, z] = on(1.15 + 0.8 * rnd(), rnd() * 6.283), s = 0.035 + 0.03 * rnd(), c = ["#fff3df", "#ffd08a", "#f7a9b0", "#cdb7f0"][i % 4]; add(isle, new THREE.CylinderGeometry(0.008, 0.008, 0.12, 5), clay("#6f9f66"), x, y + 0.06, z); for (let k = 0; k < 5; k++) add(isle, ball, clay(c), x + s * Math.cos(k * 1.257), y + 0.13, z + s * Math.sin(k * 1.257), s * 0.75, s * 0.5, s * 0.75); add(isle, ball, clay("#ffcf5e"), x, y + 0.14, z, s * 0.55); }
  for (const [r, a, s, c] of [[1.55, 0.75, 1, "#e9705f"], [1.72, 0.95, 0.65, "#f2a25c"], [1.5, 2.35, 0.8, "#f2a25c"], [1.6, -0.7, 0.9, "#e9705f"], [1.66, -2.5, 0.8, "#e9705f"]]) { const [x, y, z] = on(r, a); add(isle, new THREE.CylinderGeometry(0.07 * s, 0.1 * s, 0.26 * s, 20), clay("#fff3df"), x, y + 0.12 * s, z); add(isle, new THREE.SphereGeometry(0.22 * s, 32, 16, 0, 7, 0, 1.6), clay(c), x, y + 0.22 * s, z); for (let k = 0; k < 6; k++) { const q = k * 1.05; add(isle, ball, clay("#fff3df"), x + 0.15 * s * Math.cos(q), y + 0.37 * s, z + 0.15 * s * Math.sin(q), 0.034 * s, 0.02 * s, 0.034 * s); } }
  for (const [r, a, s] of [[1.75, 1.9, 0.2], [1.6, 2.02, 0.12], [1.85, 0.35, 0.15], [1.8, -1.6, 0.2], [1.7, 3.4, 0.16]]) { const [x, y, z] = on(r, a); add(isle, new THREE.IcosahedronGeometry(1, 2), clay("#a9a4b8"), x, y + s * 0.35, z, s, s * 0.7, s * 0.9); }
}

// ------------------------------------------------------------------ the creature
const being = new THREE.Group(); scene.add(being); being.add(lamp);
const body = new THREE.Group(); being.add(body);
add(body, ball, clay(SKIN), 0, -1.12, -0.08, 0.62, 0.46, 0.56); add(body, ball, clay(MUZZLE), 0, -1.16, 0.18, 0.42, 0.34, 0.34);
for (const s of [-1, 1]) { add(body, ball, clay("#d9a878"), s * 0.28, -1.47, 0.2, 0.21, 0.13, 0.28); const h = add(body, ball, clay(SKIN), s * 0.6, -1.06, 0.14, 0.15, 0.27, 0.16); h.rotation.z = s * 0.7; }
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
const cSkin = new THREE.Color(SKIN), cMuz = new THREE.Color(MUZZLE);
function buildHead() {
  const p = skin.attributes.position, c = skin.attributes.color; let q = 0; const t = new THREE.Color();
  for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++, q++) { const v = skinAt(R0, (i / U) * 2 * Math.PI, j / W); p.setXYZ(q, v.x, v.y, v.z); t.copy(cMuz).lerp(cSkin, smooth(0.46, 0.5, Math.hypot(v.x / 1.25, v.y - MY) + (v.z < 0 ? 1 : 0))); c.setXYZ(q, t.r, t.g, t.b); }
  p.needsUpdate = c.needsUpdate = true; skin.computeVertexNormals();
}
// eyes, cheeks, nose, sprout
const eyes = [], leaves = [];
for (const s of [-1, 1]) {
  const e = new THREE.Group(), x = s * 0.42, y = 0.5; e.position.set(x, y, surf(x, y) - 0.005); e.lookAt(e.position.clone().multiplyScalar(2)); being.add(e); eyes.push(e);
  add(e, ball, cutClay("#3a2b31", { roughness: 0.25 }), 0, 0, 0, 0.105, 0.135, 0.05); add(e, ball, cutClay("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.5 }), 0.03, 0.045, 0.045, 0.03); add(e, ball, cutClay("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.3 }), -0.03, -0.04, 0.045, 0.015);
  const k = add(being, ball, cutClay("#f7b2a0"), s * 0.67, 0.02, surf(0.67, 0.02) - 0.02, 0.15, 0.1, 0.06); k.lookAt(k.position.clone().multiplyScalar(2)); k.castShadow = false;
  const leaf = add(being, ball, clay("#8cc47a"), s * 0.98, 0.62, -0.05, 0.36, 0.14, 0.06); leaf.rotation.z = s * 0.62; leaf.rotation.y = -s * 0.25; const vein = add(being, ball, clay("#a9d894"), s * 0.99, 0.625, 0.012, 0.28, 0.02, 0.02); vein.rotation.copy(leaf.rotation); leaves.push([leaf, s], [vein, s]);
  for (const [fx, fy] of [[0.5, 0.2], [0.58, 0.25], [0.6, 0.15]]) add(being, ball, cutClay("#d9a878"), s * fx, fy, surf(fx, fy) + 0.005, 0.018);
}
const nose = add(being, ball, cutClay("#d98a6b"), 0, 0.25, surf(0, 0.25) + 0.02, 0.075, 0.05, 0.06);
const sprout = new THREE.Group(); sprout.position.set(0, 0.97, 0); being.add(sprout);
add(sprout, new THREE.CylinderGeometry(0.022, 0.03, 0.26, 10), clay("#6f9f66"), 0, 0.12, 0); for (const s of [-1, 1]) { const l = add(sprout, ball, clay("#8cc47a"), s * 0.14, 0.27, 0, 0.17, 0.045, 0.1); l.rotation.z = s * 0.45; }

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
  const g = solid(CAVE.map(([x, y]) => [2.6 + (x - 2.6) * 1.05, 7 + (y - 7) * 1.05]), 2.6, 0.02); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: INNER, roughness: 0.9, side: THREE.DoubleSide, clippingPlanes: planes, clipIntersection: true })); m.userData.cave = true; being.add(m);
  // open in front, where the lips are
  const p = g.attributes.position, idx = [...g.index.array], keep = []; for (let t = 0; t < idx.length; t += 3) { const z = (p.getZ(idx[t]) + p.getZ(idx[t + 1]) + p.getZ(idx[t + 2])) / 3; if (z < 0.74) keep.push(idx[t], idx[t + 1], idx[t + 2]); } g.setIndex(keep);
}
const layer = (mat) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.receiveShadow = true; being.add(m); return m; };
const face = layer(clay("#fde7c6", { side: THREE.DoubleSide })), lipCut = layer(clay(CORAL, { side: THREE.DoubleSide })), teethCut = layer(clay(TOOTH, { side: THREE.DoubleSide })), behind = layer(new THREE.MeshStandardMaterial({ color: INNER, roughness: 0.9, side: THREE.DoubleSide }));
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
function toothGeo(w, h, slant) { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.01, -h * 0.35, slant * 0.35, -h * 0.6, slant, -h * 0.93); s.quadraticCurveTo(slant + 0.02, -h, slant + 0.05, -h); s.lineTo(w - 0.07, -h); s.quadraticCurveTo(w, -h, w, -h * 0.8); s.lineTo(w, 0.05); s.lineTo(0, 0.05); const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 4, curveSegments: 14 }); return g; }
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
  { name: "s", tongue: 0, lips: [1], view: 0, r: 0.027, pts: (c) => Array.from({ length: 81 }, (_, i) => { const t = i / 40 - 1, u = Math.abs(t); return V3(Math.sign(t) * mix(GAP.w * (0.22 * u + 0.78 * u ** 1.9), 0.2 * u, c), MY + 0.155 - GAP.h * u, 0.965); }) },
  { name: "o", tongue: 0, lips: [2], view: 0, r: 0.034, closed: true, pts: (c) => ringPts(96, (a) => { const r = TH.r * (1 + (1 - c) * (0.05 * Math.sin(2 * a + 0.6) + 0.04 * Math.cos(3 * a))); return V3(r * Math.cos(a), TH.y + r * Math.sin(a), TH.z + 0.07); }) },
];
for (const L of LETTERS) {
  L.mat = new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, depthWrite: false, opacity: 0 }); L.mesh = new THREE.Mesh(new THREE.BufferGeometry(), L.mat); L.mesh.renderOrder = 5; being.add(L.mesh); L.was = false; L.lit = 0; L.sound = new Audio("mouth/" + L.name + ".m4a");
}
// sparkles
const MOTES = 60, motes = [], moteGeo = new THREE.OctahedronGeometry(0.03), moteMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.25, 0.75) });
for (let i = 0; i < MOTES; i++) { const m = new THREE.Mesh(moteGeo, moteMat); m.visible = false; being.add(m); motes.push({ m, t: 9, v: V3(), life: 1 }); }
let moteI = 0; const burst = (L) => { const pts = L.pts(S.carve), x = L.mesh.position.x; for (let k = 0; k < 26; k++) { const o = motes[moteI++ % MOTES], p = pts[Math.floor(Math.random() * pts.length)]; o.m.position.set(p.x + x, p.y, p.z); const s = L.view ? V3(Math.sign(x) * 0.5, 0, 0) : V3(0, 0, 0.5); o.v.set((Math.random() - 0.5) * 0.9, 0.3 + Math.random() * 0.7, (Math.random() - 0.5) * 0.9).add(s); o.t = 0; o.life = 0.7 + Math.random() * 0.6; } };

// ------------------------------------------------------------------ state
const S = { tongue: 0, lips: 0, yaw: -18, yawTo: 0, carve: 0 }, now = { t: [1, 0, 0], l: [1, 0, 0], vt: [0, 0, 0], vl: [0, 0, 0] };
let asked = false, hop = 9, clock = 0, carved = -1, key0 = "";
function shape() {
  const k = [...now.t, ...now.l].map((v) => v.toFixed(3)).join(); if (k !== key0) {
    key0 = k; const w = (f) => now.l[0] * f(RIM[0], 0) + now.l[1] * f(RIM[1], 1) + now.l[2] * f(RIM[2], 2);
    R0 = { w: Math.max(0.05, w((r) => r.w)), h: Math.max(0.006, w((r) => r.h)), n: w((r) => r.n), t: Math.max(0.04, w((r) => r.t)), y: w((r, i) => MC[i]) };
    buildHead(); buildLips(); buildCut();
    const con = Array.from({ length: N }, (_, i) => { let x = 0, y = 0; for (let t = 0; t < 3; t++) for (let l = 0; l < 3; l++) { const q = now.t[t] * now.l[l]; x += q * FLESH[t][l][i][0]; y += q * FLESH[t][l][i][1]; } return [x, y]; });
    tongue.geometry.dispose(); tongue.geometry = solid(con, 1.5, 0.75, true);
    teeth[0].position.set(0, teethY(1), 0.85); teeth[1].position.set(0, teethY(-1) + 0.07 * now.l[2], 0.8); teeth[0].scale.y = 1 - 0.62 * Math.max(0, now.l[2]); teeth[1].scale.y = 1 - 0.45 * Math.max(0, now.l[2]); teeth.forEach((g) => (g.visible = now.l[0] < 0.6));
  }
  if (carved !== S.carve) { carved = S.carve; for (const L of LETTERS) { L.mesh.geometry.dispose(); L.mesh.geometry = line(L.pts(carved), L.r, L.closed, carved); } }
}
const spring = (x, v, to, dt) => { for (let i = 0; i < 3; i++) { v[i] += ((to === i ? 1 : 0) - x[i]) * 190 * dt - v[i] * 19 * dt; x[i] += v[i] * dt; if (Math.abs(v[i]) < 0.004 && Math.abs(x[i] - (to === i ? 1 : 0)) < 0.002) { x[i] = to === i ? 1 : 0; v[i] = 0; } } };
function frame(dt) {
  clock += dt; for (let k = 0; k < 3; k++) { spring(now.t, now.vt, S.tongue, dt / 3); spring(now.l, now.vl, S.lips, dt / 3); }
  if (S.yawTo !== null) { S.yaw += (S.yawTo - S.yaw) * (1 - Math.exp(-dt * 5)); if (Math.abs(S.yaw - S.yawTo) < 0.05) { S.yaw = S.yawTo; S.yawTo = null; } }
  shape();
  const a = Math.abs(S.yaw), sg = Math.sign(S.yaw) || 1, open = mix(1.3, -0.012, smooth(38, 63, a)); planes[0].normal.set(-sg, 0, 0); planes[0].constant = open; planes[1].constant = -(LID + being.position.y);
  for (const [m, x] of [[face, 0], [lipCut, 0.006], [teethCut, 0.012], [behind, -0.3]]) { m.visible = a > 61.5; m.position.x = sg * x; } hole.visible = ring.visible = a < 55;
  const r = (S.yaw * Math.PI) / 180, phone = innerWidth / innerHeight < 0.8, near = smooth(26, 6, a), d = (phone ? mix(13, 11, near) : mix(10.4, 9.7, near)), up = 0.7, ty = phone ? -0.3 : -0.14;
  camera.position.set(d * Math.sin(r), ty + up, d * Math.cos(r)); camera.lookAt(0, ty, 0); camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * (phone ? 0.1 : 0.065), innerWidth, innerHeight);
  key.position.set(5 * Math.sin(r - 0.6), 5, 5 * Math.cos(r - 0.6)); rim.position.set(-4 * Math.sin(r), 2, -4 * Math.cos(r));
  // alive: breath, blink, a hop when it is right
  hop += dt; const h = hop < 0.7 ? Math.sin((hop / 0.7) * Math.PI) : 0, br = Math.sin(clock * 2.1) * 0.008; being.position.y = 0.16 * h; being.scale.set(1 - 0.03 * h - br, 1 + 0.05 * h + br, 1 - 0.03 * h - br);
  leaves.forEach(([m, s], i) => (m.rotation.z = s * (0.62 + 0.08 * Math.sin(clock * 1.9) + 0.35 * h)));
  sprout.rotation.z = Math.sin(clock * 1.7) * 0.12 + 0.3 * h * Math.sin(hop * 22); const bl = clock % 3.7, lid = bl < 0.14 ? Math.abs(bl - 0.07) / 0.07 : 1; eyes.forEach((e) => (e.scale.y = hop < 1.1 ? 0.35 : Math.max(0.08, lid)));
  for (const L of LETTERS) {
    const pose = now.t[L.tongue] * L.lips.reduce((s, i) => s + now.l[i], 0), off = Math.abs(S.yaw - L.view), seen = smooth(22, 8, off), made = smooth(0.8, 0.98, pose), on = pose > 0.97 && off < 7;
    L.lit += (made * (0.1 * seen + 0.9 * seen ** 2) - L.lit) * (1 - Math.exp(-dt * 8)); L.mat.opacity = L.lit; L.mat.color.setRGB(1.35 + 0.15 * Math.sin(clock * 4), 1.16 + 0.1 * Math.sin(clock * 4), 0.72); L.mesh.visible = L.lit > 0.01; if (L.view) L.mesh.position.x = sg * 1.62 * KZ;
    if (on && !L.was && asked) { hop = 0; burst(L); L.sound.currentTime = 0; L.sound.play().catch(() => {}); } L.was = on;
  }
  for (const o of motes) { if (o.t > o.life) { o.m.visible = false; continue; } o.t += dt; o.m.visible = true; o.v.y -= dt * 0.9; o.m.position.addScaledVector(o.v, dt); o.m.rotation.y += dt * 5; o.m.scale.setScalar(Math.max(0.01, 1 - o.t / o.life)); }
  composer.render();
}
let last = performance.now();
(function loop(t) { const dt = Math.min(0.04, Math.max(0, (t - last) / 1000) || 0); last = t; frame(dt); requestAnimationFrame(loop); })(last);
const size = () => { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; size(); addEventListener("resize", size);

// ------------------------------------------------------------------ hands
const q = (id) => [...document.querySelectorAll("#" + id + " button")], VIEWS = [0, 90, -90];
const show = () => { q("tongue").forEach((b, i) => b.setAttribute("aria-pressed", S.tongue === i)); q("lips").forEach((b, i) => b.setAttribute("aria-pressed", S.lips === i)); };
q("tongue").forEach((b, i) => (b.onclick = () => { asked = true; S.tongue = i; show(); })); q("lips").forEach((b, i) => (b.onclick = () => { asked = true; S.lips = i; show(); })); q("view").forEach((b, i) => (b.onclick = () => { asked = true; S.yawTo = VIEWS[i]; }));
q("answers").forEach((b, i) => (b.onclick = () => { const L = LETTERS[i]; asked = true; L.was = false; S.tongue = L.tongue; S.lips = L.lips[0]; S.yawTo = L.view; show(); }));
document.getElementById("carve").oninput = (e) => { S.carve = +e.target.value; };
// drag turns it; a tap on the tongue moves the tongue, on the face the lips
let drag = null; const el = renderer.domElement, ray = new THREE.Raycaster();
el.onpointerdown = (e) => { asked = true; drag = { x: e.clientX, y: e.clientY, yaw: S.yaw, moved: false }; el.setPointerCapture(e.pointerId); };
el.onpointermove = (e) => { if (!drag) return; if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return; drag.moved = true; S.yawTo = null; S.yaw = Math.max(-110, Math.min(110, drag.yaw - ((e.clientX - drag.x) / innerWidth) * (innerWidth < 700 ? 200 : 260))); };
el.onpointerup = (e) => {
  if (drag && !drag.moved) {
    ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera);
    const hit = ray.intersectObjects([tongue, headMesh, lips, face], false).find((h) => h.object.visible && (h.object === tongue || h.object === face || planes.some((q) => q.distanceToPoint(h.point) >= 0)));
    if (hit) { if (hit.object === tongue) S.tongue = (S.tongue + 1) % 3; else S.lips = (S.lips + 1) % 3; show(); }
  }
  drag = null;
};
el.onpointercancel = () => (drag = null);
show();
window.Model = { S, now, frame };
