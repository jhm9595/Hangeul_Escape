// The engine's own singing and speaking of 오, with its own voice (nothing of its liveliness turned down):
// candidates for the mountain's ㅗ. Writes out/voices/s_*.wav
import fs from 'fs';
const V = await import('./voices.mjs');
const W = new URL('../src/chimera/wasm/', import.meta.url), E = await import(new URL('engine.ts', W)), wire = await import(new URL('wire.ts', W));
const x = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(new URL('chimera.wasm', W))), {}).exports, SR = 48000, body = { female: 0, child: 0 };
const SOURCE = ['f0', 'glide', 'pressure', 'breathiness', 'tension', 'fry', 'roughness', 'vibratoDepth', 'vibratoRate', 'drift', 'voiced', 'brightness'];
const keys = ['jaw', 'tbX', 'tbY', 'root', 'lipAp', 'lipProt', 'lipWidth', 'larynx'];
// our Korean mouth in place of the engine's (English) one, wherever its plan shapes the vowel
const korean = (g, q) => g.map((v) => (v.label === 'o' ? { ...v, targets: { ...v.targets, ...Object.fromEntries(keys.map((k) => [k, q[k]])) } } : v));
export function perform(gestures, sec, src = {}) {
  const h = x.engine_new(SR);
  const vals = new Float64Array(x.memory.buffer, x.engine_values(h), 32).fill(NaN);
  for (const [k, v] of Object.entries(src)) vals[SOURCE.indexOf(k)] = v;
  x.engine_set_source(h);
  const n = wire.writeGestures(x.memory.buffer, x.engine_records(h), gestures, 4000);
  x.engine_schedule(h, n, 0.03, 1);
  const out = new Float32Array(Math.ceil(sec * SR / 128) * 128);
  for (let i = 0; i < out.length; i += 128) out.set(new Float32Array(x.memory.buffer, x.engine_render(h, 128), 128), i);
  x.engine_free(h);
  return out;
}
const syl = E.lyricsToSyllables('오')[0];
const sing = (midi, sec, q, src) => { const p = E.planSong([{ midi, beats: sec, syl }], { body, bpm: 60, t0: 0.2, vibrato: 0.45 }); return perform(q ? korean(p.gestures, q) : p.gestures, sec + 0.9, src); };
const speak = (f0, q, src) => { const seg = { ...E.tokenizeIpa('ˈo')[0], stress: 1 }; const p = E.planUtterance([seg], { body, t0: 0.2, rate: 0.28, f0, intonation: 'statement' }); return perform(q ? korean(p.gestures, q) : p.gestures, p.end + 0.6, src); };
const O = V.P[3];
const set = [['1', sing(45, 3.2, null)], ['2', sing(45, 3.2, O)], ['3', sing(45, 3.2, O, { brightness: 0.6, tension: 0.6 })], ['4', sing(50, 3.2, O)], ['5', speak(120, O)], ['6', speak(120, null)]];
for (const [n, o] of set) {
  let p = 0;
  for (const v of o) p = Math.max(p, Math.abs(v));
  for (let i = 0; i < o.length; i++) o[i] *= 0.55 / p;
  const b = Buffer.alloc(44 + o.length * 2);
  b.write('RIFF'); b.writeUInt32LE(36 + o.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(o.length * 2, 40);
  o.forEach((v, i) => b.writeInt16LE(Math.round(v * 32767), 44 + 2 * i));
  fs.writeFileSync(new URL('out/voices/s_' + n + '.wav', import.meta.url), b);
  console.log(n, 'sec', (o.length / SR).toFixed(1), 'peak', p.toFixed(3), 'formants', V.measure(o, Math.round(SR * 0.8)).join('/'));
}
