// One shared walk cycle. Every joint (hips, knees, ankles, shoulders, elbows,
// torso lean, head, tie) is a pure function of time derived from the same phase.
// Feet are placed in WORLD space (planted while in stance), and knees are solved
// with 2-bone IK, so a planted foot cannot slide.

export const FPS = 60;
export const DURATION_S = 5;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const GROUND_Y = 1560; // screen y of the floor line the worker walks on
export const STEP = 300; // px between consecutive foot plants
export const STRIDE = STEP * 2;
export const PERIOD = 1.1; // seconds per full stride (two steps)
export const SPEED = STRIDE / PERIOD; // px / s, exactly what a planted foot implies
export const STANCE = 0.6; // duty factor: fraction of the cycle a foot is on the ground

export const THIGH = 240;
export const SHIN = 235;
export const ANKLE_H = 28; // ankle joint height above the sole
export const HEEL_X = -22; // heel contact point relative to the ankle
export const TOE_X = 78; // toe contact point relative to the ankle
export const HIP_H = 438; // hip height above ankle level at the lowest point of the bob
export const BOB = 14;
export const PLANT_AHEAD = 0.55 * STEP; // how far ahead of the hip the ankle lands

export const TORSO = 290; // hip joint -> shoulder joint
export const UPPER_ARM = 150;
export const FOREARM = 135;

const HEEL_STRIKE_ANGLE = -12; // deg, toes up at contact
const TOE_OFF_ANGLE = 35; // deg, heel up at push-off
const LIFT = 52; // swing foot clearance
const START_PHASE = 0.18; // where in the cycle we are at t = 0

export type V = { x: number; y: number };

const rad = (d: number) => (d * Math.PI) / 180;
export const rot = (v: V, deg: number): V => {
  const a = rad(deg);
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
};
export const add = (a: V, b: V): V => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y });
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number) => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};
const smoother = (x: number) => {
  const k = clamp01(x);
  return k * k * k * (k * (k * 6 - 15) + 10);
};
const frac = (x: number) => x - Math.floor(x);

// Angle convention for limbs: degrees from straight down, positive = forward (+x).
export const limbDir = (deg: number): V => ({
  x: Math.sin(rad(deg)),
  y: Math.cos(rad(deg)),
});

/** Phase of the near leg in [0,1). 0 = near heel strike. */
export const phaseAt = (t: number) => frac(t / PERIOD + START_PHASE);

export const hipX = (t: number) => SPEED * t;

const hipHeight = (p: number) =>
  ANKLE_H + HIP_H + (BOB * (1 - Math.cos(4 * Math.PI * (p - 0.025)))) / 2;

export const hipAt = (t: number): V => ({
  x: hipX(t),
  y: GROUND_Y - hipHeight(phaseAt(t)),
});

// Ankle position when the foot pivots about a ground contact point.
const pivotAnkle = (pivot: V, localContact: V, angle: number): V =>
  sub(pivot, rot(localContact, angle));

const HEEL_L: V = { x: HEEL_X, y: ANKLE_H };
const TOE_L: V = { x: TOE_X, y: ANKLE_H };

export type FootPose = { ankle: V; angle: number; phase: number; planted: boolean };

/** World x of the ankle for stance number `cycle` of a foot. */
export const plantXOf = (cycle: number, offset: number) =>
  hipX((cycle - START_PHASE - offset) * PERIOD) + PLANT_AHEAD;

/** Latest heel strike of a foot: where (world x) and how long ago (s). */
export const lastStrike = (t: number, offset: number) => {
  const q = t / PERIOD + START_PHASE + offset;
  const k = Math.floor(q);
  return { x: plantXOf(k, offset), since: (q - k) * PERIOD };
};

/** World-space foot pose. offset 0 = near foot, 0.5 = far foot. */
export const footAt = (t: number, offset: number): FootPose => {
  const q = t / PERIOD + START_PHASE + offset;
  const k = Math.floor(q);
  const p = q - k;
  // Plant x of cycle k: the hip position at that cycle's heel strike, plus lead.
  const plantX = (cycle: number) => plantXOf(cycle, offset);
  const X = plantX(k);
  const heelStrike = (x: number) =>
    pivotAnkle({ x: x + HEEL_X, y: GROUND_Y }, HEEL_L, HEEL_STRIKE_ANGLE);

  if (p < 0.1) {
    // heel contact, foot rolls flat about the heel
    const angle = HEEL_STRIKE_ANGLE * (1 - smooth(p / 0.1));
    return {
      ankle: pivotAnkle({ x: X + HEEL_X, y: GROUND_Y }, HEEL_L, angle),
      angle,
      phase: p,
      planted: true,
    };
  }
  if (p < 0.42) {
    return { ankle: { x: X, y: GROUND_Y - ANKLE_H }, angle: 0, phase: p, planted: true };
  }
  if (p < STANCE) {
    // heel rises, foot rolls about the toe
    const angle = TOE_OFF_ANGLE * smooth((p - 0.42) / (STANCE - 0.42));
    return {
      ankle: pivotAnkle({ x: X + TOE_X, y: GROUND_Y }, TOE_L, angle),
      angle,
      phase: p,
      planted: true,
    };
  }
  // swing: from toe-off pose to the next heel strike, one stride ahead
  const s = (p - STANCE) / (1 - STANCE);
  const a0 = pivotAnkle({ x: X + TOE_X, y: GROUND_Y }, TOE_L, TOE_OFF_ANGLE);
  const a1 = heelStrike(plantX(k + 1));
  const lift = LIFT * Math.sin(Math.PI * Math.pow(s, 0.85));
  return {
    ankle: {
      x: lerp(a0.x, a1.x, smoother(s)),
      y: lerp(a0.y, a1.y, smooth(s)) - lift,
    },
    angle: lerp(TOE_OFF_ANGLE, HEEL_STRIKE_ANGLE, smooth(s * 1.15)),
    phase: p,
    planted: false,
  };
};

/** 2-bone IK; knee bends forward (+x). Returns knee and the reach ratio. */
export const solveKnee = (hip: V, ankle: V) => {
  const dx = ankle.x - hip.x;
  const dy = ankle.y - hip.y;
  const dRaw = Math.hypot(dx, dy);
  const d = Math.min(dRaw, (THIGH + SHIN) * 0.9995);
  const base = Math.atan2(dy, dx);
  const cosA = (THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d);
  const alpha = Math.acos(Math.max(-1, Math.min(1, cosA)));
  return {
    knee: {
      x: hip.x + THIGH * Math.cos(base - alpha),
      y: hip.y + THIGH * Math.sin(base - alpha),
    },
    reach: dRaw / (THIGH + SHIN),
  };
};

export type Pose = ReturnType<typeof poseAt>;

/** Full skeleton in world space for time t (seconds). */
export const poseAt = (t: number) => {
  const p = phaseAt(t);
  const w = 2 * Math.PI * p;
  const hip = hipAt(t);
  const near = footAt(t, 0);
  const far = footAt(t, 0.5);
  const nearKnee = solveKnee(hip, near.ankle);
  const farKnee = solveKnee(hip, far.ankle);

  // torso: slight forward lean that breathes twice per stride with the steps
  const lean = 5 + 1.2 * Math.sin(2 * w - 0.6);
  const shoulder = add(hip, rot({ x: 0, y: -TORSO }, lean));

  // near arm carries the stack: elbow ~90deg, only a damped echo of the walk
  const nearUpper = 10 + 2.5 * Math.sin(2 * w + 1.0);
  const nearFore = nearUpper + 82 - 2.0 * Math.sin(2 * w + 0.4);
  const nearElbow = add(shoulder, scale(limbDir(nearUpper), UPPER_ARM));
  const nearWrist = add(nearElbow, scale(limbDir(nearFore), FOREARM));

  // far arm swings opposite the far leg (i.e. with the near leg)
  const swing = Math.cos(w);
  const farShoulder = add(shoulder, { x: -6, y: 2 });
  const farUpper = 4 + 20 * swing;
  const farFore = farUpper + 18 + 14 * (1 + swing) * 0.5;
  const farElbow = add(farShoulder, scale(limbDir(farUpper), UPPER_ARM));
  const farWrist = add(farElbow, scale(limbDir(farFore), FOREARM));

  return {
    t,
    phase: p,
    hip,
    lean,
    headTilt: -lean * 0.6 + 1.5 * Math.sin(2 * w + 2.2),
    tieSwing: 3.5 * Math.sin(2 * w - 1.4),
    shoulder,
    near: { foot: near, knee: nearKnee.knee, reach: nearKnee.reach },
    far: { foot: far, knee: farKnee.knee, reach: farKnee.reach },
    nearArm: { shoulder, elbow: nearElbow, wrist: nearWrist, foreDeg: nearFore },
    farArm: { shoulder: farShoulder, elbow: farElbow, wrist: farWrist, foreDeg: farFore },
  };
};

export function scale(v: V, k: number): V {
  return { x: v.x * k, y: v.y * k };
}

// ---- stack of papers carried on the near forearm --------------------------
export const SHEETS = 6; // "DOCS: 6"
export const SHEET_T = 5.5; // edge thickness per sheet
export const SHEET_W = 168; // paper length seen from the side
export const STACK_TOP_FACE = 12; // visible top face (camera looks slightly down)
export const STACK_ALONG = 0.52; // where on the forearm the stack is centred
export const STACK_LIFT = 19; // forearm radius: stack bottom sits on the sleeve

/** Frame of the stack: origin at the stack bottom centre, x along the forearm. */
export const stackFrame = (pose: Pose) => {
  const { elbow, foreDeg } = pose.nearArm;
  const along = add(elbow, scale(limbDir(foreDeg), FOREARM * STACK_ALONG));
  const angle = 90 - foreDeg; // screen rotation of the forearm direction
  const origin = add(along, rot({ x: 0, y: -STACK_LIFT }, angle));
  return { origin, angle };
};

/** Stack-local centre of sheet i's top edge (0 = bottom sheet). */
export const sheetLocal = (i: number, dx: number): V => ({
  x: dx,
  y: -(i + 1) * SHEET_T,
});

export const SLIP_T = 2.7; // seconds: top sheet slips off

// hologram-only beats
export const BREAK_T = 3.0; // the slipped sheet shatters into particles
export const RETURN_T = 3.3; // particles start streaming back to the stack
export const REFORM_T = 4.2; // sheet fully re-formed on top of the stack

/** The last `n` heel strikes of a foot (most recent first), for footprints. */
export const recentStrikes = (t: number, offset: number, n: number) => {
  const q = t / PERIOD + START_PHASE + offset;
  const k = Math.floor(q);
  return Array.from({ length: n }, (_, j) => ({
    x: plantXOf(k - j, offset),
    since: (q - k + j) * PERIOD,
  }));
};

/** Approximate world centre of the head (for HUD targets). */
export const headCentre = (pose: Pose): V => add(pose.hip, rot({ x: 30, y: -372 }, pose.lean));
