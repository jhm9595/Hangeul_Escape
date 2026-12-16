import fs from 'fs';
const W = new URL('../src/chimera/wasm/', import.meta.url);
const { initChimera } = await import(new URL('chimera.ts', W)); await initChimera(fs.readFileSync(new URL('chimera.wasm', W)));
const E = await import(new URL('engine.ts', W));
const s = E.lyricsToSyllables('오 아 우 어'); console.log(JSON.stringify(s));
const p = E.planSong([{ midi: 43, beats: 4, syl: s[0] }].map((n) => n), { body: { female: 0, child: 0 }, bpm: 60, t0: 0.2, vibrato: 0.5 });
console.log(JSON.stringify(p).slice(0, 3000));
console.log(E.DEFAULT_SOURCE);
