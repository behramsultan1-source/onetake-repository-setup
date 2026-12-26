// Deterministic soundtrack + SFX for BoilerFilters → public/boiler-sfx.wav
import { writeFileSync } from "fs";
import { SFX, TOTAL, FPS, sceneStart } from "../src/boiler/timeline";

const SR = 44100;
const N = Math.ceil((TOTAL / FPS) * SR);
const L = new Float32Array(N), R = new Float32Array(N);
let seed = 12345;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const add = (i: number, v: number, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan); R[i] += v * (1 + pan); } };

// music: 112 bpm kick / hat / bass from the end of the hook
const BPM = 112, beat = 60 / BPM, start = sceneStart("problem") - 0.05, end = TOTAL / FPS - 0.3;
const bassNotes = [55, 55, 65.4, 49];
for (let b = 0; start + b * beat < end; b++) {
  const t0 = start + b * beat;
  const i0 = Math.round(t0 * SR);
  for (let k = 0; k < SR * 0.28; k++) { const t = k / SR; const f = 45 + 90 * Math.exp(-t * 30); add(i0 + k, 0.42 * Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 11)); }
  const ih = Math.round((t0 + beat / 2) * SR);
  let lp = 0;
  for (let k = 0; k < SR * 0.06; k++) { const n = rnd(); lp += 0.5 * (n - lp); add(ih + k, 0.09 * (n - lp) * Math.exp(-k / SR * 60), 0.3); }
  const f = bassNotes[Math.floor(b / 8) % 4];
  for (let k = 0; k < SR * beat * 0.9; k++) { const t = k / SR; const s = Math.sin(2 * Math.PI * f * t); add(i0 + k, 0.12 * Math.tanh(3 * s) * Math.exp(-t * 3)); }
}
// alarm
for (let k = Math.round(SFX.alarm[0] * SR); k < SFX.alarm[1] * SR; k++) {
  const t = k / SR; const f = Math.floor(t * 4) % 2 ? 660 : 880;
  add(k, 0.13 * Math.sign(Math.sin(2 * Math.PI * f * t)) * (0.6 + 0.4 * Math.sin(t * 50)));
}
// whoosh: band-swept noise
for (const t0 of SFX.whoosh) {
  const i0 = Math.round((t0 - 0.22) * SR), len = SR * 0.45; let a = 0, b2 = 0;
  for (let k = 0; k < len; k++) { const u = k / len; const c = 0.02 + 0.25 * Math.sin(Math.PI * u); a += c * (rnd() - a); b2 += c * (a - b2); add(i0 + k, 0.55 * (a - b2) * Math.sin(Math.PI * u) ** 2, (u - 0.5) * 1.2); }
}
// impact
for (const t0 of SFX.impact) {
  const i0 = Math.round(t0 * SR);
  for (let k = 0; k < SR * 0.5; k++) { const t = k / SR; add(i0 + k, 0.55 * Math.sin(2 * Math.PI * (40 + 120 * Math.exp(-t * 18)) * t) * Math.exp(-t * 6) + 0.15 * rnd() * Math.exp(-t * 40)); }
}
// pop
for (const t0 of SFX.pop) {
  const i0 = Math.round(t0 * SR);
  for (let k = 0; k < SR * 0.09; k++) { const t = k / SR; add(i0 + k, 0.25 * Math.sin(2 * Math.PI * (500 + 900 * t / 0.09) * t) * Math.exp(-t * 40)); }
}
// flush: gurgling low noise
for (const t0 of SFX.flush) {
  const i0 = Math.round(t0 * SR); let a = 0;
  for (let k = 0; k < SR * 1.3; k++) { const t = k / SR; a += 0.03 * (rnd() - a); add(i0 + k, 2.2 * a * (0.6 + 0.4 * Math.sin(t * 60)) * Math.min(1, t * 8) * Math.exp(-t * 1.5)); }
}
// ding
for (const t0 of SFX.ding) {
  const i0 = Math.round(t0 * SR);
  for (let k = 0; k < SR * 1.0; k++) { const t = k / SR; add(i0 + k, 0.12 * (Math.sin(2 * Math.PI * 1318 * t) + 0.5 * Math.sin(2 * Math.PI * 1975 * t)) * Math.exp(-t * 4)); }
}
// normalise + fade, write 16-bit WAV
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.89 / peak;
const buf = Buffer.alloc(44 + N * 4);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVEfmt ", 8);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const fade = Math.min(1, (N - i) / (SR * 0.4));
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g * fade)) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g * fade)) * 32767), 46 + i * 4);
}
writeFileSync("public/boiler-sfx.wav", buf);
console.log("wrote public/boiler-sfx.wav", (N / SR).toFixed(2), "s");
