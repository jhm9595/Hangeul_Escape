/**
 * The game's use of the chimera engine: three marks as three postures of one mouth, its sound
 * (the engine's AudioWorklet) and its picture (the engine's own cross-section, live).
 */
import workletUrl from "../chimera/worklet/processor.ts?worker&url";
import { initChimera, chimeraModule } from "../chimera/wasm/chimera.ts";
import type { HumanArtic, VoiceSource } from "../chimera/wasm/types.ts";
import type { FromWorklet, TelemetryMessage, ToWorklet } from "../chimera/worklet/protocol.ts";

await initChimera();
// these read the engine as they load, so only after it is there
const { NEUTRAL, VOWEL_TARGETS, restTip } = await import("../chimera/wasm/engine.ts");
const { VoiceModel } = await import("../chimera/ui/analysis.ts");
const { AnatomyRenderer } = await import("../chimera/ui/render/anatomy.ts");
const { buildProfile } = await import("../chimera/ui/render/profile.ts");
const { Glow } = await import("../chimera/ui/render/vector.ts");

const BODY = { female: 0, child: 0 };
const T = VOWEL_TARGETS.male;
/**
 * Back, middle, front: the tongue's place in the mouth, as Haerye tells the three apart.
 * - back: no one is sure how it sounded. The engine's [ʌ] drawn further back, so it stays apart
 *   from ㅓ, which is [ʌ] itself (F2 about 1075 Hz against 1213).
 * - middle: the engine's [ɯ] has narrow, pushed-out lips (close to u's); here they are spread.
 * - front: the engine's [i].
 */
const POSTURES: Partial<HumanArtic>[] = [
  { ...T["ʌ"].artic, tbX: 1.65, tbY: 6.05 },
  { ...T["ɯ"].artic, tbX: 2.6, lipAp: 0.45, lipProt: 0, lipWidth: 0.9 },
  { ...T["i"].artic },
  // The four that a dot makes. Haerye: the first two are the dot's sound with the mouth pursed, then
  // open; the other two are the middle mark's, pursed, then open. The sounds are today's: fitted on
  // the engine's tract to what 16 Korean men measured (KSSS 2019 11(4):97, doi 10.13064/KSSS.2019.11.4.097),
  // F1/F2 370/700, 750/1190, 330/820, 530/910. English o, ɑ, u, ʌ are up to a third off.
  { jaw: 1.235, tbX: 1.345, tbY: 6.329, lipAp: 0.12, lipProt: 0.752, lipWidth: 0.028, root: 0.9, larynx: -0.226 },
  { jaw: 1.601, tbX: 1.639, tbY: 5.478, lipAp: 2.2, lipProt: 0, lipWidth: 1, root: -0.9, larynx: 0.459 },
  { jaw: -0.05, tbX: 2.255, tbY: 7.428, lipAp: 0.12, lipProt: 1.4, lipWidth: 0.003, root: 0.9, larynx: -0.083 },
  { jaw: 1.178, tbX: 1.309, tbY: 5.092, lipAp: 0.732, lipProt: 0.342, lipWidth: 0.285, root: -0.587, larynx: 0.586 },
];
/** how long the mouth takes from a base mark to the one the dot makes of it (s), and when it starts to sound:
 *  not before it is there, or each would be heard as two vowels */
const MORPH = 0.42, ONSET = 0.46;
/** evens out how loud the three come out (measured: the open mouth is about four times the middle one) */
const LOUDNESS = [0.75, 3, 1.65, 1.4, 1, 3.4, 0.95];
const full = (p: Partial<HumanArtic>): HumanArtic => {
  const a = { ...NEUTRAL, ...p }, tip = restTip(a.jaw, a.tbX, a.tbY);
  return { ...a, ttX: tip.x, ttY: tip.y };
};

let node: AudioWorkletNode | null = null;
let level: GainNode | null = null;
let latest: TelemetryMessage | null = null;
let model = new VoiceModel(BODY, 48000);
let posture: HumanArtic = full({});
let timers: ReturnType<typeof setTimeout>[] = [];
let attaching: Promise<void> | null = null;
const post = (m: ToWorklet) => node?.port.postMessage(m);

/** Build the voice in this audio context, into these nodes. Safe to call again. */
export function attach(ctx: AudioContext, outs: { node: AudioNode; gain: number }[]): Promise<void> {
  return (attaching ??= (async () => {
    await ctx.audioWorklet.addModule(workletUrl);
    const n = new AudioWorkletNode(ctx, "chimera", { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { module: chimeraModule() } });
    n.port.onmessage = (e: MessageEvent<FromWorklet>) => {
      if (e.data.type === "telemetry") latest = e.data;
      else if (e.data.type === "error") {
        console.error(e.data.message);
        node = latest = null;
      }
    };
    level = ctx.createGain();
    n.connect(level);
    for (const o of outs) {
      const g = ctx.createGain();
      g.gain.value = o.gain;
      level.connect(g).connect(o.node);
    }
    if (ctx.sampleRate !== 48000) {
      model.dispose();
      model = new VoiceModel(BODY, ctx.sampleRate);
    }
    node = n;
    post({ type: "artic", values: posture, tipFree: true });
    post({ type: "gate", level: 0 });
  })().catch((e) => {
    attaching = null;
    throw e;
  }));
}

/** Put the mouth in a mark's posture, silent. */
export function pose(i: number): void {
  timers.forEach(clearTimeout);
  posture = full(POSTURES[i]);
  post({ type: "gate", level: 0 });
  post({ type: "artic", values: posture, tipFree: true });
}

/**
 * Let a mark sound for `dur` seconds. With `from`, the mouth is seen to move from that mark's
 * posture first, silent, and sounds once there. Returns the seconds until it sounds, or -1 if
 * there is no voice (yet).
 */
export function say(i: number, dur: number, from = -1): number {
  const to = full(POSTURES[i]), base = from >= 0 ? full(POSTURES[from]) : to;
  posture = to;
  hummed = -1;
  if (!node) return -1;
  timers.forEach(clearTimeout);
  timers = [];
  const wait = from >= 0 ? ONSET : 0;
  const at = (s: number, f: () => void) => timers.push(setTimeout(f, s * 1000));
  const src = (v: Partial<VoiceSource>) => post({ type: "source", values: v });
  if (from >= 0) {
    post({ type: "gate", level: 0 });
    for (let s = 0; s <= MORPH; s += 0.02) {
      at(s, () => {
        const u = s / MORPH, k = u * u * (3 - 2 * u);
        const values = Object.fromEntries((Object.keys(to) as (keyof HumanArtic)[]).map((key) => [key, base[key] + (to[key] - base[key]) * k]));
        post({ type: "artic", values: values as Partial<HumanArtic>, tipFree: true });
      });
    }
  }
  at(from >= 0 ? MORPH + 0.02 : 0, () => post({ type: "artic", values: to, tipFree: true }));
  at(wait, () => {
    if (level) level.gain.setTargetAtTime(LOUDNESS[i], level.context.currentTime, 0.04);
    src({ f0: 124 });
    post({ type: "gate", level: 1 });
  });
  at(wait + 0.12, () => src({ f0: 130 }));
  at(wait + dur * 0.6, () => src({ f0: 112 }));
  at(wait + dur - 0.3, () => post({ type: "gate", level: 0 }));
  return wait;
}

/** Move the mouth from one mark's posture to another's, without a sound. */
export function mime(i: number, from: number): void {
  timers.forEach(clearTimeout);
  timers = [];
  post({ type: "gate", level: 0 });
  const base = full(POSTURES[from]), to = full(POSTURES[i]);
  posture = to;
  for (let s = 0; s <= MORPH + 0.02; s += 0.02) {
    const u = Math.min(1, s / MORPH), k = u * u * (3 - 2 * u);
    timers.push(setTimeout(() => {
      const values = Object.fromEntries((Object.keys(to) as (keyof HumanArtic)[]).map((key) => [key, base[key] + (to[key] - base[key]) * k]));
      post({ type: "artic", values: values as Partial<HumanArtic>, tipFree: true });
    }, (0.35 + s) * 1000));
  }
  post({ type: "artic", values: base, tipFree: true });
}

let hummed = -1;
/**
 * A mark's sound held, as loud as `vol` (0..1), the mouth `open` (0..1) of the way from rest to it.
 * Call it every frame; it ends with rest().
 */
export function hum(i: number, vol: number, open: number): void {
  const to = full(POSTURES[i]), base = full({});
  // the sound stays the vowel; only a little of the way there is shown
  const k = 0.6 + 0.4 * Math.min(1, open);
  posture = Object.fromEntries((Object.keys(to) as (keyof HumanArtic)[]).map((key) => [key, base[key] + (to[key] - base[key]) * k])) as unknown as HumanArtic;
  if (!node || !level) return;
  post({ type: "artic", values: posture, tipFree: true });
  level.gain.setTargetAtTime(LOUDNESS[i] * vol, level.context.currentTime, 0.08);
  if (hummed !== i) {
    timers.forEach(clearTimeout);
    hummed = i;
    post({ type: "source", values: { f0: 112 } });
    post({ type: "gate", level: 1 });
  }
}

/** Let the mouth rest, silent. */
export function rest(): void {
  hummed = -1;
  timers.forEach(clearTimeout);
  posture = full({});
  post({ type: "gate", level: 0 });
  post({ type: "artic", values: posture, tipFree: true });
}

// ------------------------------------------------------------------ the picture
const renderer = new AnatomyRenderer();
const glow = new Glow();
const canvas = document.createElement("canvas");
const ctx2d = canvas.getContext("2d")!;
let size = "";
/** the part of the body shown (cm): face, mouth and throat */
const FRAME = { x0: -7.5, x1: 10.8, y0: -1.5, y1: 18.5 };
const artic = (): HumanArtic => (latest ? VoiceModel.articFromArray(latest.t.artic) : posture);

/** Set the size of the picture. */
export function place(w: number, h: number, dpr: number): void {
  const key = `${w},${h},${dpr}`;
  if (key === size) return;
  size = key;
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  renderer.resize(w, h, FRAME);
}

type P2 = [number, number];
/** The face's edge now, in the picture's px: from the lips up to the brow, and from the throat up to the lips. */
export function outline(): { upper: P2[]; lower: P2[] } {
  const a = artic(), g = buildProfile(model, model.frame(a), a), at = (p: { x: number; y: number }): P2 => [renderer.X(p), renderer.Y(p)];
  const brow = g.skinUpper.findIndex((p) => p.y > FRAME.y1 - 0.6);
  return { upper: g.skinUpper.slice(0, brow < 0 ? undefined : brow + 1).map(at), lower: g.skinLower.filter((p) => p.y > FRAME.y0).map(at) };
}

const icons = new Map<number, P2[][]>();
/** A mark's mouth as a small carving: lips, palate and tongue as lines in a unit square. */
export function icon(i: number): P2[][] {
  let v = icons.get(i);
  if (!v) {
    const a = full(POSTURES[i]), f = model.frame(a), g = buildProfile(model, f, a);
    const box = { x: -1.6, y: 1.6, s: 12.4 };
    const at = (p: { x: number; y: number }): P2 => [(p.x - box.x) / box.s, 1 - (p.y - box.y) / box.s];
    v = [f.upperLip, f.lowerLip, f.tongue, g.outerWall].map((line) => line.map(at));
    icons.set(i, v);
  }
  return v;
}

/** The live mouth as a transparent w × h picture, revealed from the throat up (0..1). */
export function mouth(w: number, h: number, dpr: number, dt: number, tongue: string, reveal: number): HTMLCanvasElement {
  const c = ctx2d;
  place(w, h, dpr);
  const a = artic();
  renderer.face.update(latest, dt);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  renderer.draw(c, model, model.frame(a), a, latest, { pressure: true, particles: true, grid: false, calipers: false },
    { hover: null, drag: null, dt, formants: [], slots: [], info: [], game: { tongue } });
  glow.apply(canvas, c, dpr);
  // the light climbs from the throat, and the cut ends of the drawing fade out
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.globalCompositeOperation = "destination-in";
  c.globalAlpha = 1;
  const edge = h * (1 - 1.35 * reveal), climb = c.createLinearGradient(0, edge, 0, edge + h * 0.35);
  climb.addColorStop(0, "#0000");
  climb.addColorStop(1, "#000");
  c.fillStyle = climb;
  c.fillRect(0, 0, w, h);
  const ends = c.createLinearGradient(0, 0, 0, h);
  ends.addColorStop(0, "#0000");
  ends.addColorStop(0.14, "#000");
  ends.addColorStop(0.86, "#000");
  ends.addColorStop(1, "#0000");
  c.fillStyle = ends;
  c.fillRect(0, 0, w, h);
  // and the back of the head goes dark, so the eye stays on the mouth
  const x0 = renderer.X({ x: -6.2, y: 0 }), x1 = renderer.X({ x: -3.4, y: 0 }), side = c.createLinearGradient(x0, 0, x1, 0);
  side.addColorStop(0, "#0000");
  side.addColorStop(1, "#000");
  c.fillStyle = side;
  c.fillRect(0, 0, w, h);
  return canvas;
}

/** Where the lips are in that picture (px), to send sound out from, and its scale (px per cm). */
export function lips(): { x: number; y: number; scale: number } {
  const f = model.frame(artic());
  const p = { x: (f.upperLip[6].x + f.lowerLip[6].x) / 2 + 0.6, y: (f.upperLip[6].y + f.lowerLip[6].y) / 2 };
  return { x: renderer.X(p), y: renderer.Y(p), scale: renderer.pxPerCm };
}

/** What the engine reports now. */
export const status = () => ({ live: !!node, rms: latest?.t.outRms ?? 0, load: latest?.load ?? 0, tbX: latest?.t.artic[1] ?? NaN, f0: latest?.t.f0 ?? 0 });

(window as unknown as { Chimera: unknown }).Chimera = { attach, say, hum, pose, mime, rest, place, outline, icon, mouth, lips, status };
