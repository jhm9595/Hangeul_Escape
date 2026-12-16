// Where the harmonics must fall for each vowel's second formant to be heard: levels at several low pitches.
const V = await import('./voices.mjs');
const SR = 48000;
const lev = (o, lo, hi) => { // energy in a band, every bin of it
  const N = 32768, st = 48000 * 1.6 | 0, re = new Float64Array(N), im = new Float64Array(N);
  for (let n = 0; n < N; n++) re[n] = (o[st + n] ?? 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * n / N));
  for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= N; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < N; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const p = i + k, q = p + len / 2, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr]; } } }
  let s = 0; const hz = 48000 / N; for (let k = Math.round(lo / hz); k <= hi / hz; k++) s += re[k] ** 2 + im[k] ** 2; return 10 * Math.log10(s);
};
for (const [n, i, f1, f2] of [['ㅗ', 3, 370, 710], ['ㅏ', 4, 760, 1220], ['ㅜ', 5, 330, 810], ['ㅓ', 6, 525, 910]]) {
  console.log(n, [122, 118, 110, 104, 98, 94, 90, 87, 82.4, 78, 73.4].map((f0) => { const o = V.render(V.P[i], 3, f0, { vibratoDepth: 0.06, drift: 0.2 }), b = (f) => lev(o, f - 90, f + 90); return f0 + ':' + (lev(o, f2 - 110, f2 + 110) - lev(o, f1 - 110, f1 + 110)).toFixed(0); }).join('  '));
}
