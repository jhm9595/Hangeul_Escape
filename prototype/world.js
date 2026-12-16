/* The end of the first chapter: the sky, the earth's line and the human have become marks
   (intro.html, the birth), and stand in the four ways the sun was put. Touch one to hear it.
   Shares the page's globals. */
const MARKS = { 0: { base: 0 }, 3: { on: 1, base: 0, d: [0, -1] }, 4: { on: 2, base: 0, d: [1, 0] }, 5: { on: 1, base: 1, d: [0, 1] }, 6: { on: 2, base: 1, d: [-1, 0] } };
const COLORS = [[188, 212, 255], [223, 166, 92], [255, 143, 112]];
const VOICE = 1.5; // seconds a sound lasts

let w = null;
function reset() { w = { active: -1, said: -9, shown: 0, tint: [...COLORS[0]], age: 0 }; }
reset();

function voiceLevel() { const s = now - w.said; return s < 0 ? 0 : clamp(s / 0.12) * (1 - ease((s - VOICE + 0.3) / 0.5)); }
function speak(i) {
  wake();
  if (w.shown < 0.05) w.tint = [...COLORS[MARKS[i].base]];
  w.active = i;
  const wait = window.Chimera?.say(i, VOICE, i > 2 ? MARKS[i].base : -1) ?? -1;
  if (wait < 0 && i < 3) score?.say(i, VOICE);
  w.said = now + Math.max(0, wait);
}
function stepWorld(dt, age) {
  w.age = age;
  const want = w.active >= 0 && now - w.said < VOICE + 1.6 ? 1 : 0;
  w.shown += Math.sign(want - w.shown) * Math.min(Math.abs(want - w.shown), dt / (want ? 0.6 : 1.2));
  if (!want && w.shown <= 0 && w.active >= 0) { w.active = -1; window.Chimera?.rest(); }
  if (w.active >= 0) w.tint = w.tint.map((c, i) => mix(c, COLORS[MARKS[w.active].base][i], 1 - Math.exp(-dt * 9)));
}

const wholeSize = () => Math.min(U * 0.29, H * 0.25);
const faces = {};
for (const i of [3, 4, 5, 6]) { faces[i] = new Image(); faces[i].src = "land/f" + i + ".webp"; }
function drawWorld(age) {
  const R0 = wholeSize(), my = H * 0.48, g = R0 * 0.27, lw = lineW() * 0.9, a = 1 - ease(w.shown);
  if (a <= 0) return drawMouth(ease(w.shown));
  disc(cx, my, dotR() * 1.1, SKY, a * ease((age - 1.4) / 1));
  for (let n = 0; n < 4; n++) { // from where they were kept to their places round the dot, each before the face that gave it
    const i = PLACES[n].i, { on, d } = MARKS[i], k = ease((age - 0.12 * n) / 1.7), c = i === w.active ? voiceLevel() : 0, [tx, ty, tg] = tray(n);
    const x = mix(tx, cx + d[0] * R0, k), y = mix(ty, my + d[1] * R0, k), q = glyphAt(n, x, y, mix(tg, g, k));
    const f = ease((age - 2.2 - 0.35 * n) / 1.4), r = R0 * 0.52 * (1 + 0.04 * c);
    if (f > 0 && faces[i].complete) { ctx.globalAlpha = a * f * (0.42 + 0.5 * c); ctx.drawImage(faces[i], x - r, y - r, 2 * r, 2 * r); ctx.globalAlpha = 1; }
    stroke(q.line, on === 1 ? EARTH : MAN, lw * mix(0.7, 1, k), a);
    disc(...q.dot, dotR() * mix(0.72, 0.95 + 0.3 * c, k), SKY, a);
  }
  if (w.shown > 0) drawMouth(ease(w.shown));
}
function drawMouth(a) {
  const E = window.Chimera;
  if (!E) return;
  const fw = Math.min(W, 900), fh = H * 0.86, x = cx - fw / 2, y = H * 0.06, level = voiceLevel(), C = `rgb(${w.tint.map(Math.round).join(",")})`;
  const hex = "#" + w.tint.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("");
  ctx.globalAlpha = a; ctx.drawImage(E.mouth(fw, fh, Math.min(devicePixelRatio || 1, 2), frameDt, hex, a), x, y, fw, fh);
  const p = E.lips();
  ctx.strokeStyle = C; ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    const v = (Math.max(0, now - w.said) * 0.9 + i / 4) % 1;
    ctx.globalAlpha = a * level * 0.7 * Math.sin(Math.PI * v);
    ctx.beginPath(); ctx.arc(x + p.x, y + p.y, p.scale * (0.5 + 2.8 * v), -0.6, 0.6); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function worldDown(e) {
  if (w.age < 4) return;
  const R0 = wholeSize(), my = H * 0.48;
  for (let i = 3; i < 7; i++) if (Math.hypot(e.clientX - cx - MARKS[i].d[0] * R0, e.clientY - my - MARKS[i].d[1] * R0) < R0 * 0.45) return speak(i);
  if (Math.hypot(e.clientX - cx, e.clientY - my) < R0 * 0.4) speak(0);
}
function worldKey(e) {
  const i = { ArrowUp: 3, ArrowRight: 4, ArrowDown: 5, ArrowLeft: 6, Enter: 0 }[e.key];
  if (i === undefined || w.age < 4) return false;
  speak(i);
  return true;
}
