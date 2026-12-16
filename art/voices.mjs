// The mountain's four voices: the same engine and the same mouths as the marks' (src/game/chimera.ts),
// held long and low, made into loops. node --experimental-strip-types voices.mjs  ->  out/voices/*.wav
// Lowered by the vocal folds, not by slowing the sound down: the vowel (its formants) stays where it is.
import fs from 'fs';
const ROOT = new URL('../', import.meta.url), W = new URL('src/chimera/wasm/', ROOT);
const bytes = fs.readFileSync(new URL('chimera.wasm', W));
const { initChimera } = await import(new URL('chimera.ts', W)); await initChimera(bytes);
const E = await import(new URL('engine.ts', W)), { CONTROL_KEYS } = await import(new URL('wire.ts', W));
const x = new WebAssembly.Instance(new WebAssembly.Module(bytes), {}).exports, SR = 48000;
const src = fs.readFileSync(new URL('src/game/chimera.ts', ROOT), 'utf8'), T = E.VOWEL_TARGETS.male;
const at = src.indexOf('const POSTURES');
export const P = new Function('T', src.slice(at, src.indexOf('];', at) + 2).replace('const POSTURES: Partial<HumanArtic>[] =', 'return'))(T);
const SOURCE = ['f0', 'glide', 'pressure', 'breathiness', 'tension', 'fry', 'roughness', 'vibratoDepth', 'vibratoRate', 'drift', 'voiced', 'brightness'];
const OUT = new URL('out/voices/', import.meta.url); fs.mkdirSync(OUT, { recursive: true });

export function render(p, sec, f0, extra = {}) {
  const h = x.engine_new(SR), full = { ...E.NEUTRAL, ...p }, t = E.restTip(full.jaw, full.tbX, full.tbY), q = { ...full, ttX: t.x, ttY: t.y };
  const vals = (f) => f(new Float64Array(x.memory.buffer, x.engine_values(h), 32).fill(NaN));
  vals((v) => CONTROL_KEYS.slice(0, 17).forEach((k, i) => { if (q[k] !== undefined) v[i] = q[k]; })); x.engine_set_artic(h, 1);
  vals((v) => { for (const [k, w] of Object.entries({ f0, ...extra })) v[SOURCE.indexOf(k)] = w; }); x.engine_set_source(h);
  const out = new Float32Array(Math.ceil(sec * SR / 128) * 128);
  for (let i = 0; i < out.length; i += 128) { if (i === 128 * 150) x.engine_set_gate(h, 1); out.set(new Float32Array(x.memory.buffer, x.engine_render(h, 128), 128), i); }
  x.engine_free(h); return out;
}
const rmsOf = (o, a, b) => { let s = 0; for (let k = a; k < b; k++) s += o[k] ** 2; return Math.sqrt(s / (b - a)); };
export function formants(sig, sr = 8000, order = 10) {
  const n = sig.length, w = sig.map((v, i) => (v - (i ? 0.9 * sig[i - 1] : 0)) * (0.54 - 0.46 * Math.cos(2 * Math.PI * i / (n - 1))));
  const r = Array.from({ length: order + 1 }, (_, k) => { let a = 0; for (let i = k; i < n; i++) a += w[i] * w[i - k]; return a; });
  let a = [1], e = r[0];
  for (let i = 1; i <= order; i++) { let acc = r[i]; for (let j = 1; j < i; j++) acc += a[j] * r[i - j]; const k = -acc / e, b = [...a, 0]; for (let j = 1; j <= i; j++) b[j] = (a[j] ?? 0) + k * (a[i - j] ?? 0); a = b; e *= 1 - k * k; }
  let z = Array.from({ length: order }, (_, i) => { const t = 2 * Math.PI * i / order + 0.4; return [0.9 * Math.cos(t), 0.9 * Math.sin(t)]; });
  const mul = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]], div = (p, q) => { const d = q[0] ** 2 + q[1] ** 2; return [(p[0] * q[0] + p[1] * q[1]) / d, (p[1] * q[0] - p[0] * q[1]) / d]; };
  for (let it = 0; it < 300; it++) z = z.map((zi, i) => { let v = [1, 0]; for (let k = 1; k <= order; k++) { v = mul(v, zi); v[0] += a[k]; } let d = [1, 0]; z.forEach((zj, j) => { if (j !== i) d = mul(d, [zi[0] - zj[0], zi[1] - zj[1]]); }); const q = div(v, d); return [zi[0] - q[0], zi[1] - q[1]]; });
  return z.filter((q) => q[1] > 0.01).map((q) => [Math.atan2(q[1], q[0]) * sr / 2 / Math.PI, -Math.log(Math.hypot(...q)) * sr / Math.PI]).filter((q) => q[1] < 500 && q[0] > 150).sort((p, q) => p[0] - q[0]);
}
export function measure(o, st) {
  const lp = [], all = [], H = Array.from({ length: 121 }, (_, k) => { const m = k - 60, c = 3600 / SR; return (m ? Math.sin(2 * Math.PI * c * m) / (Math.PI * m) : 2 * c) * (0.54 - 0.46 * Math.cos(2 * Math.PI * k / 120)); });
  for (let k = st; k < st + SR * 0.6; k += 6) { let a = 0; for (let q = 0; q < 121; q++) a += H[q] * o[k + q - 60]; lp.push(a); }
  for (let f = 0; f < 10; f++) all.push(formants(lp.slice(f * 350, f * 350 + 520)));
  return [0, 1, 2].map((k) => { const v = all.map((q) => q[k]?.[0]).filter(Boolean).sort((a, b) => a - b); return Math.round(v[v.length >> 1]); });
}
function wav(name, L, R) {
  const n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF'); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + 4 * i); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + 4 * i); }
  fs.writeFileSync(new URL(name + '.wav', OUT), b);
}
// ㅗ is sung: the engine's own plan for the syllable, on our mouth, with the voice's own liveliness (chosen by
// ear, o_sung.mjs no. 2). The other three are held postures.
const wire = await import(new URL('wire.ts', W));
export function sung(text, label, mouth, midi, sec) {
  const p = E.planSong([{ midi, beats: sec, syl: E.lyricsToSyllables(text)[0] }], { body: { female: 0, child: 0 }, bpm: 60, t0: 0.2, vibrato: 0.45 });
  const keys = ['jaw', 'tbX', 'tbY', 'root', 'lipAp', 'lipProt', 'lipWidth', 'larynx'];
  const gestures = p.gestures.map((v) => (v.label === label ? { ...v, targets: { ...v.targets, ...Object.fromEntries(keys.map((k) => [k, mouth[k]])) } } : v));
  const h = x.engine_new(SR), out = new Float32Array(Math.ceil(sec * SR / 128) * 128);
  x.engine_schedule(h, wire.writeGestures(x.memory.buffer, x.engine_records(h), gestures, 4000), 0.03, 1);
  for (let k = 0; k < out.length; k += 128) out.set(new Float32Array(x.memory.buffer, x.engine_render(h, 128), 128), k);
  x.engine_free(h);
  return out;
}
const LEN = 6, FADE = 1.2; // each on a note of its own: A2 (sung), A2, D2, E2
if (process.argv[1].endsWith('voices.mjs')) for (const [n, i, F0] of [['ㅗ', 3, 110], ['ㅏ', 4, 110], ['ㅜ', 5, 73.4], ['ㅓ', 6, 82.4]]) {
  const sec = LEN + FADE + 1.6, now = render(P[i], 2, 122);
  const low = i === 3 ? sung('오', 'o', P[3], 45, sec + 0.4) : render(P[i], sec, F0, { vibratoDepth: 0.1, drift: 0.3 });
  const second = i === 3 ? null : render(P[i], sec, F0 * 1.005, { vibratoDepth: 0.1, drift: 0.4 }); // the same mouth twice: wider, no less itself
  const st = Math.round(SR * 1.1), m = LEN * SR, f = Math.round(FADE * SR);
  const loop = (o) => { const v = new Float32Array(m); for (let k = 0; k < m; k++) { v[k] = o[st + k]; if (k < f) { const u = k / f; v[k] = o[st + k] * Math.sin(u * Math.PI / 2) + o[st + m + k] * Math.cos(u * Math.PI / 2); } } return v; };
  const a = loop(low), b = second ? loop(second) : null, g = 0.13 / rmsOf(a, 0, m);
  wav('v' + i, a.map((v, k) => g * (b ? 0.8 * v + 0.35 * b[k] : v)), a.map((v, k) => g * (b ? 0.8 * v + 0.35 * b[(k + 900) % m] : v)));
  console.log(n, 'mark', measure(now, SR * 1).join('/'), ' mountain', measure(a, SR * 2).join('/'));
}
