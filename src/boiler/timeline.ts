// Boiler-filter explainer: one timeline shared by the video and the sound-effects generator.
export const FPS = 60;
/** Hook: second card ("Aybdor — quvurdagi suv!") appears when the voice says it. */
export const HOOK_SWITCH = 2.6;
export const W = 1080;
export const H = 1920;

export type SceneId = "hook" | "problem" | "mesh" | "self" | "mag" | "sand" | "heat" | "compare" | "cta";
export const SCENES: { id: SceneId; from: number; dur: number }[] = [
  { id: "hook", from: 0, dur: 276 },
  { id: "problem", from: 276, dur: 450 },
  { id: "mesh", from: 726, dur: 306 },
  { id: "self", from: 1032, dur: 354 },
  { id: "mag", from: 1386, dur: 390 },
  { id: "sand", from: 1776, dur: 342 },
  { id: "heat", from: 2118, dur: 498 },
  { id: "compare", from: 2616, dur: 444 },
  { id: "cta", from: 3060, dur: 372 },
];
export const TOTAL = SCENES[SCENES.length - 1].from + SCENES[SCENES.length - 1].dur;
export const sceneStart = (id: SceneId) => SCENES.find((s) => s.id === id)!.from / FPS;

/** Local (in-scene) seconds at which things pop in — reused by the SFX track. */
export const FILTER_CHIPS = [1.7, 2.7];
export const PROBLEM_TAGS = [0.7, 1.2, 1.7];
export const PROBLEM_CHIPS = [3.7, 4.5, 5.3];
export const FLUSH_T = 3.0; // self-cleaning filter: valve opens (local s)
export const HEAT_STAT = 3.2;
export const COMPARE_BARS = 1.0;

/** Subtitles (global seconds). */
/** Subtitles (global seconds). s/e = when the voice-over actually speaks the line (drives the karaoke). */
export const CUES: { from: number; to: number; s?: number; e?: number; text: string }[] = [
  { from: 0.05, to: 2.6, s: 0.0, e: 2.11, text: "Kotyolingiz tez-tez buzilyaptimi?" },
  { from: 2.6, to: 4.6, s: 2.71, e: 4.19, text: "Aybdor — quvurdagi suv!" },
  { from: 4.6, to: 8.1, s: 4.77, e: 7.83, text: "Suv bilan birga zang, qum va nakip kotyolga kiradi." },
  { from: 8.1, to: 12.1, s: 8.24, e: 11.92, text: "Ular ichida toʻplanib, gazni koʻp yoqtiradi va qismlarni buzadi." },
  { from: 12.1, to: 14.9, s: 12.22, e: 14.7, text: "Setkali filtr yirik zarralarni ushlab qoladi." },
  { from: 14.9, to: 17.2, s: 15.1, e: 16.87, text: "Nasos va klapanlar himoyada." },
  { from: 17.2, to: 20.0, s: 17.39, e: 19.88, text: "Tiqilmaydigan filtr axlatni pastga yigʻadi." },
  { from: 20.0, to: 23.1, s: 20.19, e: 22.81, text: "Bitta kran bilan yuviladi — bosim tushmaydi." },
  { from: 23.1, to: 27.2, s: 23.24, e: 26.98, text: "Magnitli filtr zang va metall shlamni tortib oladi." },
  { from: 27.2, to: 29.6, s: 27.41, e: 29.4, text: "Issiqlik almashtirgich toza qoladi." },
  { from: 29.6, to: 32.2, s: 29.78, e: 31.69, text: "Qum filtri qumni pastga choʻktiradi." },
  { from: 32.2, to: 35.3, s: 32.46, e: 35.2, text: "Nasos yeyilmaydi, kotyol ichi tirnalmaydi." },
  { from: 35.3, to: 39.0, s: 35.48, e: 38.85, text: "Nakipga qarshi filtr issiqlikni suvga toʻliq oʻtkazadi." },
  { from: 39.0, to: 43.6, s: 39.24, e: 43.26, text: "1 mm nakip gaz sarfini ~10% gacha oshirishi mumkin." },
  { from: 43.6, to: 47.2, s: 43.76, e: 46.62, text: "Filtrsiz: tez-tez taʼmir va katta gaz puli." },
  { from: 47.2, to: 51.0, s: 47.42, e: 50.62, text: "Filtr bilan: kotyol yillar davomida tejamkor ishlaydi." },
  { from: 51.0, to: 53.6, s: 51.2, e: 53.26, text: "Kotyolingizga bugunoq filtr qoʻying!" },
  { from: 53.6, to: 57.2, s: 53.84, e: 56.1, text: "Saqlab qoʻying va doʻstlaringizga yuboring." },
];

/** Sound-effect cue sheet (global seconds). */
export const SFX = (() => {
  const s = (id: SceneId) => sceneStart(id);
  const filterScenes: SceneId[] = ["mesh", "self", "mag", "sand"];
  return {
    whoosh: SCENES.slice(1).map((sc) => sc.from / FPS),
    impact: [0.15, HOOK_SWITCH, s("cta") + 0.1],
    pop: [
      ...PROBLEM_TAGS.map((x) => s("problem") + x),
      ...PROBLEM_CHIPS.map((x) => s("problem") + x),
      ...filterScenes.flatMap((id) => FILTER_CHIPS.map((x) => s(id) + x)),
      s("heat") + HEAT_STAT,
      s("cta") + 1.2, s("cta") + 1.5,
    ],
    flush: [s("self") + FLUSH_T],
    ding: [s("heat") + 0.1, s("compare") + 0.6 + 1.0, s("cta") + 0.4],
    alarm: [0, HOOK_SWITCH - 0.1] as [number, number],
  };
})();
