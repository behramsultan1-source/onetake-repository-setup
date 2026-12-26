// Verifies the walk cycle numerically: no foot sliding, legs within reach,
// no sole below the floor. Run: npm run check
import {
  FPS, DURATION_S, GROUND_Y, HEEL_X, TOE_X, ANKLE_H, poseAt, rot, add, SPEED,
} from "../src/walk";

const frames = FPS * DURATION_S;
let maxSlide = 0, maxReach = 0, minClear = Infinity, maxJump = 0;
const contacts = (pose: ReturnType<typeof poseAt>, which: "near" | "far") => {
  const f = pose[which].foot;
  return [HEEL_X, TOE_X].map((x) => add(f.ankle, rot({ x, y: ANKLE_H }, f.angle)));
};
for (let i = 0; i <= frames * 4; i++) { // 4x oversampled
  const t = i / (FPS * 4);
  const a = poseAt(t), b = poseAt(t + 1 / (FPS * 4));
  for (const w of ["near", "far"] as const) {
    const ca = contacts(a, w), cb = contacts(b, w);
    ca.forEach((p, j) => {
      minClear = Math.min(minClear, GROUND_Y - p.y);
      // a point on the ground in both samples must not move horizontally
      if (GROUND_Y - p.y < 0.01 && GROUND_Y - cb[j].y < 0.01)
        maxSlide = Math.max(maxSlide, Math.abs(cb[j].x - p.x));
    });
    maxReach = Math.max(maxReach, a[w].reach);
    maxJump = Math.max(maxJump, Math.hypot(b[w].foot.ankle.x - a[w].foot.ankle.x, b[w].foot.ankle.y - a[w].foot.ankle.y));
  }
}
console.log({ speedPxPerS: SPEED.toFixed(1), maxSlidePx: maxSlide.toFixed(4), maxReach: maxReach.toFixed(4),
  minSoleClearancePx: minClear.toFixed(3), maxAnkleStepPerSubframePx: maxJump.toFixed(2) });
const ok = maxSlide < 0.01 && maxReach < 0.999 && minClear > -0.01 && maxJump < 12;
console.log(ok ? "PASS" : "FAIL");
process.exit(ok ? 0 : 1);
