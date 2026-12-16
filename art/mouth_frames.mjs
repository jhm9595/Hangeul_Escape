// The engine's own section of the mouth for a few sounds (cm), and those sounds. -> out/mouth/*.wav, prototype/mouth.json
import fs from 'fs';
const V = await import('./voices.mjs');
const W = new URL('../src/chimera/wasm/', import.meta.url), E = await import(new URL('engine.ts', W)), wire = await import(new URL('wire.ts', W));
const m = E.airwayModel({ female: 0, child: 0 }, 48000), T = E.VOWEL_TARGETS.male;
const rest = { ...E.NEUTRAL, ...T['ɯ'].artic, lipProt: 0, lipWidth: 0.9, lipAp: 0.45 };
const at = (a, free) => { const b = { ...rest, ...a }; if (free) { const t = E.restTip(b.jaw, b.tbX, b.tbY); b.ttX = t.x; b.ttY = t.y; } return E.airwayFrame(m, b); };
for (const ipa of ['kɯ', 'nɯ', 'mɯ', 'sɯ']) {
  const p = E.planUtterance(E.tokenizeIpa('ˈ' + ipa), { body: { female: 0, child: 0 }, t0: 0.2, rate: 0.6, f0: 118, intonation: 'statement' });
  console.log(ipa, 'end', p.end); for (const g of p.gestures.slice(0, 7)) console.log('  ', g.label, g.t0.toFixed(2), g.t1.toFixed(2), JSON.stringify(g.targets));
}
console.log(JSON.stringify(rest));
const f = at({}, true); console.log(Object.entries(f).map(([k, v]) => k + (Array.isArray(v) ? '[' + v.length + '] ' + (v[0].x !== undefined ? [v[0], v[v.length >> 1], v.at(-1)].map((q) => q.x.toFixed(1) + ',' + q.y.toFixed(1)).join(' ') : '') : ' ' + JSON.stringify(v))).join('\n'));
// ---- sounds: each consonant with the flat mark's vowel (spread lips)
const x = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(new URL('chimera.wasm', W))), {}).exports, SR = 48000;
fs.mkdirSync(new URL('out/mouth/', import.meta.url), { recursive: true });
const spread = { lipAp: 0.45, lipProt: 0, lipWidth: 0.9, tbX: 2.6 };
[['g', 'k'], ['n', 'n'], ['m', 'm'], ['s', 's'], ['o', '']].forEach(([name, c]) => {
  const p = E.planUtterance(E.tokenizeIpa('ˈ' + c + 'ɯ'), { body: { female: 0, child: 0 }, t0: 0.2, rate: 0.5, f0: 118, intonation: 'statement' });
  const gs = p.gestures.map((v) => (v.label === 'ɯ' ? { ...v, targets: { ...v.targets, ...spread } } : v)), sec = p.end + 0.5;
  const h = x.engine_new(SR), o = new Float32Array(Math.ceil(sec * SR / 128) * 128);
  x.engine_schedule(h, wire.writeGestures(x.memory.buffer, x.engine_records(h), gs, 4000), 0.03, 1);
  for (let i = 0; i < o.length; i += 128) o.set(new Float32Array(x.memory.buffer, x.engine_render(h, 128), 128), i);
  x.engine_free(h);
  let pk = 0; for (const v of o) pk = Math.max(pk, Math.abs(v));
  const b = Buffer.alloc(44 + o.length * 2); b.write('RIFF'); b.writeUInt32LE(36 + o.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(o.length * 2, 40);
  o.forEach((v, i) => b.writeInt16LE(Math.round(v * 0.6 / pk * 32767), 44 + 2 * i));
  fs.writeFileSync(new URL('out/mouth/' + name + '.wav', import.meta.url), b);
  console.log(name, 'sec', sec.toFixed(2), 'vowel end', p.end.toFixed(2), 'peak', pk.toFixed(3));
});
// ---- sections: tongue (at rest, back up, tip up) by lips (closed, parted, wide)
const jaw = [0.2, 0.9, 1.5], tongue = [{ tbX: 2.5, tbY: 7.1, root: 0.2 }, { tbX: 2.3, tbY: 8.35, root: 0.784 }, { tbX: 3.2, tbY: 7.2, ttX: 6.25, ttY: 9.68 }];
const q = (a) => a.map((v) => [+v.x.toFixed(3), +v.y.toFixed(3)]);
const out = tongue.map((t, i) => jaw.map((j, n) => {
  const fr = at({ ...t, jaw: j, lipAp: [-0.25, 0.8, 2][n], ...(i === 0 ? { tbY: 7.1 - 1.3 * j } : {}) }, i !== 2);
  return { tongue: q(fr.tongue), upperTeeth: q(fr.upperTeeth), lowerTeeth: q(fr.lowerTeeth), inner: q(fr.inner) };
}));
const wall = q(at({}, true).outer);
fs.writeFileSync(new URL('../prototype/mouth/sections.json', import.meta.url), JSON.stringify({ out, wall, velum: q(at({}, true).velum), velumDown: q(at({ velum: 0.45 }, true).velum) }));
const svg = out.flatMap((r, i) => r.map((s, j) => `<g transform="translate(${j * 14 + 3},${i * 14 + 13}) scale(1,-1)">` + [[s.tongue, '#d44'], [s.inner, '#4a4'], [wall, '#333'], [s.upperTeeth, '#06c'], [s.lowerTeeth, '#06c']].map(([p, c]) => `<polyline fill="none" stroke="${c}" stroke-width=".12" points="${p.map((v) => v.join()).join(' ')}"/>`).join('') + '</g>')).join('');
fs.writeFileSync(new URL('../prototype/mouth/sections.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="900" viewBox="0 0 42 45"><rect width="42" height="45" fill="#fff"/>${svg}</svg>`);
