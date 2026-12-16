// Candidates for the mountain's ㅗ, to be chosen by ear. Prints what each measures, with and without the
// treble lift the game puts on the held voices. Writes out/voices/o_*.wav
import fs from 'fs';
const V = await import('./voices.mjs');
const ROOT = new URL('../', import.meta.url), W = new URL('src/chimera/wasm/', ROOT);
const E = await import(new URL('engine.ts', W));
const m = E.airwayModel({ female: 0, child: 0 }, 48000), SR = 48000;
const full = (a) => { const b = { ...E.NEUTRAL, ...a }, t = E.restTip(b.jaw, b.tbX, b.tbY); return { ...b, ttX: t.x, ttY: t.y }; };
const F = (a) => E.airwayTransfer(m, full(a)).formants;
const base = { jaw: 1.235, tbX: 1.345, tbY: 6.329, lipAp: 0.12, lipProt: 0.752, lipWidth: 0.028, root: 0.9, larynx: -0.226 };
const B = { jaw: [0.3, 1.6], tbX: [1.1, 2.2], tbY: [5.2, 7.2], lipAp: [0.12, 0.7], lipProt: [0.5, 1.3], lipWidth: [0, 0.25], root: [-0.9, 0.9], larynx: [-1.2, 0.8] };
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, g = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.283 * rnd());
function fit(target) {
  const cost = (a) => { const f = F(a); let c = 0; [0, 1].forEach((i) => (c += (Math.log(f[i] / target[i]) * 100) ** 2)); for (const k in B) c += 0.5 * ((a[k] - base[k]) / (B[k][1] - B[k][0])) ** 2; return c; };
  let best = { ...base }, bc = cost(best);
  for (let i = 0; i < 1200; i++) { const s = 0.3 * Math.exp(-i / 300) + 0.004, a = { ...best }; for (const k in B) if (rnd() < 0.45) a[k] = Math.min(B[k][1], Math.max(B[k][0], a[k] + g() * s * (B[k][1] - B[k][0]))); const c = cost(a); if (c < bc) { best = a; bc = c; } }
  return best;
}
const shelf = (o) => { // the game's: high shelf, 700 Hz, +7 dB
  const A = 10 ** (7 / 40), w = 2 * Math.PI * 700 / SR, c = Math.cos(w), al = Math.sin(w) / 2 * Math.SQRT2, q = 2 * Math.sqrt(A) * al;
  const b = [A * ((A + 1) + (A - 1) * c + q), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - q)], a = [(A + 1) - (A - 1) * c + q, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - q];
  const y = new Float32Array(o.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < o.length; i++) { const v = (b[0] * o[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2) / a[0]; x2 = x1; x1 = o[i]; y2 = y1; y1 = v; y[i] = v; } return y;
};
const level = (o, lo, hi) => { const N = 16384, st = 2 * SR; let s = 0; for (let f = lo; f < hi; f += 12) { let re = 0, im = 0; for (let n = 0; n < N; n++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * n / N); re += o[st + n] * w * Math.cos(2 * Math.PI * f * n / SR); im += o[st + n] * w * Math.sin(2 * Math.PI * f * n / SR); } s += re * re + im * im; } return 10 * Math.log10(s); };
const wav = (name, o) => { const n = o.length, b = Buffer.alloc(44 + n * 2); b.write('RIFF'); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, o[i])) * 32767), 44 + 2 * i); fs.writeFileSync(new URL('out/voices/' + name + '.wav', import.meta.url), b); };
const list = [['a', base, 122], ['b', base, 98], ['c', [400, 760], 110], ['d', [430, 800], 110], ['e', [340, 620], 110], ['f', [480, 880], 110]];
const out = {};
for (const [n, p, f0] of list) {
  const q = Array.isArray(p) ? fit(p) : p, o = V.render(q, 5.4, f0, { vibratoDepth: 0.1, drift: 0.3 }), st = Math.round(0.35 * SR), cut = o.slice(st, st + Math.round(4.2 * SR));
  let r = 0; for (let k = SR; k < 3 * SR; k++) r += cut[k] ** 2; const gn = 0.13 / Math.sqrt(r / (2 * SR));
  for (let k = 0; k < cut.length; k++) cut[k] *= gn * Math.min(1, k / 9000) * Math.min(1, (cut.length - k) / 24000);
  wav('o_' + n, cut); out[n] = q;
  const sh = shelf(cut);
  console.log(n, 'f0', f0, 'sound', V.measure(cut, SR * 2).join('/'), '| F2-F1 level', (level(cut, 560, 900) - level(cut, 260, 520)).toFixed(1), 'dB, with the lift', (level(sh, 560, 900) - level(sh, 260, 520)).toFixed(1), 'dB, measures', V.measure(sh, SR * 2).join('/'));
}
fs.writeFileSync(new URL('out/voices/o.json', import.meta.url), JSON.stringify(out, null, 1));
