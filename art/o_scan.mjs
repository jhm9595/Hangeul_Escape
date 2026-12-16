// The ㅗ for a low voice: posture and pitch together, measured on the sound itself.
import fs from 'fs';
const V = await import('./voices.mjs');
const W = new URL('../src/chimera/wasm/', import.meta.url), E = await import(new URL('engine.ts', W));
const m = E.airwayModel({ female: 0, child: 0 }, 48000), SR = 48000;
const full = (a) => { const b = { ...E.NEUTRAL, ...a }, t = E.restTip(b.jaw, b.tbX, b.tbY); return { ...b, ttX: t.x, ttY: t.y }; };
const F = (a) => E.airwayTransfer(m, full(a)).formants;
const base = { ...V.P[3] };
const B = { jaw: [0.3, 1.6], tbX: [1.1, 2.2], tbY: [5.2, 7.2], lipAp: [0.12, 0.7], lipProt: [0.5, 1.3], lipWidth: [0, 0.25], root: [-0.9, 0.9], larynx: [-1.2, 0.8] };
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, g = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.283 * rnd());
function fit(t) { const cost = (a) => { const f = F(a); let c = 0; [0, 1].forEach((i) => (c += (Math.log(f[i] / t[i]) * 100) ** 2)); for (const k in B) c += 0.5 * ((a[k] - base[k]) / (B[k][1] - B[k][0])) ** 2; return c; }; let best = { ...base }, bc = cost(best); for (let i = 0; i < 1200; i++) { const s = 0.3 * Math.exp(-i / 300) + 0.004, a = { ...best }; for (const k in B) if (rnd() < 0.45) a[k] = Math.min(B[k][1], Math.max(B[k][0], a[k] + g() * s * (B[k][1] - B[k][0]))); const c = cost(a); if (c < bc) { best = a; bc = c; } } return best; }
const lev = (o, lo, hi) => { // energy in a band, every bin of it
  const N = 32768, st = 48000 * 1.6 | 0, re = new Float64Array(N), im = new Float64Array(N);
  for (let n = 0; n < N; n++) re[n] = (o[st + n] ?? 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * n / N));
  for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= N; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < N; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const p = i + k, q = p + len / 2, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr]; } } }
  let s = 0; const hz = 48000 / N; for (let k = Math.round(lo / hz); k <= hi / hz; k++) s += re[k] ** 2 + im[k] ** 2; return 10 * Math.log10(s);
};
const show = (n, q, f0s) => { for (const f0 of f0s) { const o = V.render(q, 3.2, f0, { vibratoDepth: 0.06, drift: 0.2 }); console.log(n, f0, 'sound', V.measure(o, SR * 2).join('/'), 'F2-F1', (lev(o, 610, 800) - lev(o, 290, 460)).toFixed(1)); } };

for (const t of [[392, 728], [396, 722], [402, 728]]) { const q = fit(t); console.log(JSON.stringify(Object.fromEntries(Object.entries(q).map(([k, v]) => [k, +v.toFixed(3)])))); show('true ' + t.join('/'), q, [98]); }
