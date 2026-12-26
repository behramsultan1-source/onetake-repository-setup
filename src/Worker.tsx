import React, { createContext, useContext } from "react";
import { random } from "remotion";
import {
  ANKLE_H, Pose, SHEETS, SHEET_T, SHEET_W, SLIP_T, STACK_TOP_FACE, V,
  sheetLocal, stackFrame, add, rot, limbDir, scale,
} from "./walk";

export const DEFAULT_PALETTE = {
  skin: "#e7b08b",
  skinShade: "#c98f6c",
  hair: "#3b2a20",
  shirt: "#d6e6f5",
  shirtShade: "#b4c9df",
  shirtFar: "#a9bfd6",
  armEdge: "#9fb6cf",
  armEdgeFar: "#8ea4bd",
  cuff: "#c3d6ea",
  cuffFar: "#97adc5",
  collar: "#eef5fc",
  tie: "#a3263a",
  tieShade: "#7c1a2b",
  tieHi: "#ffffff33",
  pants: "#394150",
  pantsFar: "#2a303c",
  crease: "#00000022",
  belt: "#1f1f24",
  buckle: "#b8a66a",
  shoe: "#17171b",
  shoeFar: "#0f0f12",
  shoeLine: "#3a3a44",
  sole: "#4a3a30",
  eye: "#2b2020",
  earLine: "#a87458",
  mouth: "#9c5b4a",
  paper: "#fbfaf6",
  paperAlt: "#f1efe8",
  paperEdge: "#d9d5ca",
  ink: "#9aa3b0",
  pin: "#c9a24a",
  pinHi: "#f3dd94",
};
export type Palette = typeof DEFAULT_PALETTE;

/** How a style dresses the worker. Every visual piece is wrapped in <Piece>, so a
 * style can give each its own filter (paper edges, rim light) and transform (jitter). */
export type WorkerLook = {
  palette?: Partial<Palette>;
  piece?: (key: string) => { filter?: string; transform?: string; className?: string } | undefined;
  capsuleArms?: boolean; // draw sleeves as outlined capsules instead of round-capped strokes
  pins?: boolean; // brass split pins at the joints
  head?: (C: Palette) => React.ReactNode; // replace the head (drawn in head-local coords, facing right)
  thick?: number; // limb thickness multiplier
};
const LookCtx = createContext<{ C: Palette; look: WorkerLook }>({ C: DEFAULT_PALETTE, look: {} });
const usePalette = () => useContext(LookCtx).C;

const Piece: React.FC<{ k: string; children: React.ReactNode }> = ({ k, children }) => {
  const { look } = useContext(LookCtx);
  const p = look.piece?.(k);
  return <g filter={p?.filter} transform={p?.transform} className={p?.className}>{children}</g>;
};

const Pin: React.FC<{ at: V }> = ({ at }) => {
  const { C, look } = useContext(LookCtx);
  if (!look.pins) return null;
  return (
    <g>
      <circle cx={at.x + 1.5} cy={at.y + 2} r={7.5} fill="#00000040" />
      <circle cx={at.x} cy={at.y} r={7} fill={C.pin} />
      <circle cx={at.x - 2} cy={at.y - 2} r={2.6} fill={C.pinHi} />
      <line x1={at.x - 4} y1={at.y + 3} x2={at.x + 4} y2={at.y - 3} stroke="#7a5d22" strokeWidth={1.2} />
    </g>
  );
};

const deg = (r: number) => (r * 180) / Math.PI;

/** Tapered limb segment with round joints. */
const Capsule: React.FC<{ a: V; b: V; wa: number; wb: number; fill: string }> = ({ a, b, wa, wb, fill }) => {
  const d = { x: b.x - a.x, y: b.y - a.y };
  const len = Math.hypot(d.x, d.y) || 1;
  const n = { x: -d.y / len, y: d.x / len };
  const pts = [
    add(a, scale(n, wa / 2)), add(b, scale(n, wb / 2)),
    add(b, scale(n, -wb / 2)), add(a, scale(n, -wa / 2)),
  ];
  return (
    <g fill={fill}>
      <polygon points={pts.map((p) => `${p.x},${p.y}`).join(" ")} />
      <circle cx={a.x} cy={a.y} r={wa / 2} />
      <circle cx={b.x} cy={b.y} r={wb / 2} />
    </g>
  );
};

const Shoe: React.FC<{ ankle: V; angle: number; far?: boolean }> = ({ ankle, angle, far }) => {
  const C = usePalette();
  return (
    <g transform={`translate(${ankle.x} ${ankle.y}) rotate(${angle})`}>
      <path
        d={`M -32 ${ANKLE_H - 8} Q -34 -12 -14 -16 L 24 -10 Q 62 -2 82 6
            Q 100 12 98 ${ANKLE_H - 6} L 96 ${ANKLE_H - 4} L -30 ${ANKLE_H - 4} Z`}
        fill={far ? C.shoeFar : C.shoe}
      />
      <rect x={-32} y={ANKLE_H - 6} width={130} height={6} rx={3} fill={C.sole} />
      <path d="M 18 -8 Q 34 -4 44 2" stroke={C.shoeLine} strokeWidth={3} fill="none" />
    </g>
  );
};

const Leg: React.FC<{ hip: V; knee: V; ankle: V; angle: number; far?: boolean }> = ({ hip, knee, ankle, angle, far }) => {
  const { C, look } = useContext(LookCtx);
  const k = look.thick ?? 1;
  const pants = far ? C.pantsFar : C.pants;
  const side = far ? "far" : "near";
  // the hem sits just above the ankle along the shin direction
  const shin = { x: ankle.x - knee.x, y: ankle.y - knee.y };
  const L = Math.hypot(shin.x, shin.y);
  const hem = add(knee, scale(shin, (L - 6) / L));
  return (
    <g>
      <Piece k={`shoe-${side}`}><Shoe ankle={ankle} angle={angle} far={far} /></Piece>
      <Piece k={`shin-${side}`}>
        <Capsule a={knee} b={hem} wa={52 * k} wb={46 * k} fill={pants} />
        <line x1={knee.x + 6} y1={knee.y} x2={hem.x + 6} y2={hem.y} stroke={C.crease} strokeWidth={2} />
      </Piece>
      <Piece k={`thigh-${side}`}><Capsule a={hip} b={knee} wa={66 * k} wb={54 * k} fill={pants} /></Piece>
      <Pin at={hip} />
      <Pin at={knee} />
      <Pin at={ankle} />
    </g>
  );
};

const seg = (a: V, b: V, width: number, col: string) => (
  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={col} strokeWidth={width} strokeLinecap="round" />
);

const Arm: React.FC<{ s: V; e: V; w: V; far?: boolean }> = ({ s, e, w, far }) => {
  const { C, look } = useContext(LookCtx);
  const fill = far ? C.shirtFar : C.shirt;
  const edge = far ? C.armEdgeFar : C.armEdge;
  const side = far ? "far" : "near";
  return (
    <g>
      <Piece k={`upper-${side}`}>
        {look.capsuleArms ? <Capsule a={s} b={e} wa={44 * (look.thick ?? 1)} wb={36 * (look.thick ?? 1)} fill={fill} /> : <>{seg(s, e, 46, edge)}{seg(s, e, 40, fill)}</>}
      </Piece>
      <Piece k={`fore-${side}`}>
        {look.capsuleArms ? <Capsule a={e} b={w} wa={36 * (look.thick ?? 1)} wb={30 * (look.thick ?? 1)} fill={fill} /> : <>{seg(e, w, 38, edge)}{seg(e, w, 32, fill)}</>}
        <circle cx={w.x} cy={w.y} r={16} fill={far ? C.cuffFar : C.cuff} />
      </Piece>
      <Pin at={s} />
      <Pin at={e} />
    </g>
  );
};

const Hand: React.FC<{ at: V; angle: number; far?: boolean }> = ({ at, angle, far }) => {
  const C = usePalette();
  return (
    <Piece k={`hand-${far ? "far" : "near"}`}>
      <g transform={`translate(${at.x} ${at.y}) rotate(${angle})`}>
        <ellipse cx={14} cy={0} rx={22} ry={15} fill={far ? C.skinShade : C.skin} />
        <ellipse cx={28} cy={6} rx={10} ry={8} fill={far ? C.skinShade : C.skin} />
      </g>
    </Piece>
  );
};

/** Torso, belt, collar, tie, neck and head, drawn in the torso's local frame. */
const Torso: React.FC<{ pose: Pose }> = ({ pose }) => {
  const { C, look } = useContext(LookCtx);
  const { hip, lean, headTilt, tieSwing } = pose;
  return (
    <g transform={`translate(${hip.x} ${hip.y}) rotate(${lean})`}>
      <Piece k="seat"><ellipse cx={0} cy={0} rx={52} ry={40} fill={C.pants} /></Piece>
      <Piece k="neck"><rect x={-6} y={-338} width={40} height={60} rx={14} fill={C.skinShade} /></Piece>
      <Piece k="torso">
        <path
          d="M -50 -24 Q -62 -150 -52 -262 Q -44 -306 -10 -312 L 30 -308
             Q 56 -292 60 -236 Q 64 -170 54 -96 Q 50 -50 46 -24 Z"
          fill={C.shirt}
        />
        <path d="M -50 -24 Q -62 -150 -52 -262 Q -48 -150 -36 -30 Z" fill={C.shirtShade} />
        <path d="M 10 -120 Q 30 -90 26 -40" stroke={C.shirtShade} strokeWidth={4} fill="none" />
        <path d="M -20 -200 Q 0 -170 -4 -130" stroke={C.shirtShade} strokeWidth={3} fill="none" />
        <path d="M -54 -34 L 48 -34 L 47 -14 L -52 -14 Z" fill={C.belt} />
        <rect x={36} y={-36} width={14} height={24} rx={3} fill={C.buckle} />
        <path d="M -2 -312 L 32 -310 L 40 -290 L 18 -296 Z" fill={C.collar} />
      </Piece>
      {/* tie: hangs off the chest and lags the steps a little */}
      <Piece k="tie">
        <g transform={`translate(44 -294) rotate(${-lean * 0.7 + tieSwing})`}>
          <path d="M -6 0 L 7 0 L 9 12 L -5 12 Z" fill={C.tieShade} />
          <path d="M -5 12 L 9 12 L 17 168 L 6 190 L -2 166 Z" fill={C.tie} />
          <path d="M 2 30 L 12 60 M 4 90 L 14 120" stroke={C.tieHi} strokeWidth={3} />
        </g>
      </Piece>
      {/* head, counter-rotated to stay level */}
      <Piece k="head">
        <g transform={`translate(18 -350) rotate(${headTilt})`}>
          {look.head ? look.head(C) : <Head />}
        </g>
      </Piece>
      <Pin at={{ x: 14, y: -300 }} />
    </g>
  );
};

const Head: React.FC = () => {
  const C = usePalette();
  return (
    <g>
      <path
        d="M -48 -40 Q -46 -100 12 -104 Q 58 -102 66 -56 Q 70 -36 68 -22
           L 84 4 Q 86 10 78 12 L 70 14 Q 72 22 68 26 Q 72 32 66 38
           Q 66 56 50 60 Q 30 64 10 56 Q -20 44 -40 18 Q -54 -8 -48 -40 Z"
        fill={C.skin}
      />
      <ellipse cx={-4} cy={-14} rx={14} ry={20} fill={C.skinShade} />
      <path d="M -6 -24 Q 4 -16 -4 -4" stroke={C.earLine} strokeWidth={3} fill="none" />
      <path
        d="M -50 -30 Q -60 -98 6 -110 Q 60 -112 70 -62 Q 50 -80 22 -76
           Q 26 -60 10 -50 Q -4 -46 -14 -36 Q -26 -20 -36 0 Q -50 -8 -50 -30 Z"
        fill={C.hair}
      />
      <ellipse cx={50} cy={-22} rx={4} ry={5} fill={C.eye} />
      <path d="M 40 -36 Q 52 -40 62 -34" stroke={C.hair} strokeWidth={5} strokeLinecap="round" fill="none" />
      <path d="M 60 32 Q 66 33 70 30" stroke={C.mouth} strokeWidth={3} strokeLinecap="round" fill="none" />
    </g>
  );
};

const sheetDx = (i: number) => (random(`sheet-dx-${i}`) - 0.5) * 9;
export const TOP_SHEET_DX = sheetDx(SHEETS - 1);

/** Stack of papers in the stack frame. The top sheet disappears once it slips. */
const Stack: React.FC<{ pose: Pose; topOpacity: number }> = ({ pose, topOpacity }) => {
  const C = usePalette();
  const { origin, angle } = stackFrame(pose);
  const count = topOpacity > 0 ? SHEETS : SHEETS - 1;
  const topY = -count * SHEET_T;
  return (
    <Piece k="stack">
      <g transform={`translate(${origin.x} ${origin.y}) rotate(${angle})`}>
        {Array.from({ length: count }, (_, i) => {
          const p = sheetLocal(i, sheetDx(i));
          return (
            <rect key={i} opacity={i === SHEETS - 1 ? topOpacity : 1} x={p.x - SHEET_W / 2} y={p.y}
              width={SHEET_W} height={SHEET_T} fill={i % 2 ? C.paper : C.paperAlt}
              stroke={C.paperEdge} strokeWidth={0.6} />
          );
        })}
        {/* top face, seen slightly from above */}
        <path
          d={`M ${-SHEET_W / 2} ${topY} L ${SHEET_W / 2} ${topY}
              L ${SHEET_W / 2 - 6} ${topY - STACK_TOP_FACE} L ${-SHEET_W / 2 - 6} ${topY - STACK_TOP_FACE} Z`}
          fill={C.paper} stroke={C.paperEdge} strokeWidth={0.8}
        />
        {[0.3, 0.6].map((k) => (
          <line key={k} x1={-SHEET_W / 2 + 20} x2={SHEET_W / 2 - 40}
            y1={topY - STACK_TOP_FACE * k} y2={topY - STACK_TOP_FACE * k}
            stroke={C.ink} strokeWidth={1} opacity={0.6} />
        ))}
      </g>
    </Piece>
  );
};

export const Worker: React.FC<{
  pose: Pose; t: number; shadow?: boolean; topOpacity?: number; look?: WorkerLook;
}> = ({ pose, t, shadow = true, topOpacity, look = {} }) => {
  const { hip, near, far, nearArm, farArm } = pose;
  const top = topOpacity ?? (t >= SLIP_T ? 0 : 1);
  const C = { ...DEFAULT_PALETTE, ...look.palette };
  return (
    <LookCtx.Provider value={{ C, look }}>
      <g>
        {shadow && <ellipse cx={hip.x + 30} cy={1562} rx={190} ry={16} fill="#00000026" />}
        {/* far side, behind the torso */}
        <Arm s={farArm.shoulder} e={farArm.elbow} w={farArm.wrist} far />
        <Hand at={farArm.wrist} angle={90 - farArm.foreDeg} far />
        <Leg hip={add(hip, { x: -4, y: 0 })} knee={far.knee} ankle={far.foot.ankle} angle={far.foot.angle} far />
        <Torso pose={pose} />
        <Leg hip={hip} knee={near.knee} ankle={near.foot.ankle} angle={near.foot.angle} />
        {/* near arm with the stack resting on the forearm */}
        <Arm s={nearArm.shoulder} e={nearArm.elbow} w={nearArm.wrist} />
        <Stack pose={pose} topOpacity={top} />
        {/* fingers curl over the front edge of the stack */}
        <Piece k="fingers">
          <g transform={`translate(${nearArm.wrist.x} ${nearArm.wrist.y}) rotate(${90 - nearArm.foreDeg})`}>
            <ellipse cx={14} cy={0} rx={22} ry={15} fill={C.skin} />
            <path d="M 24 -8 Q 44 -14 42 -36 Q 40 -50 30 -48 Q 26 -30 18 -20 Z" fill={C.skin} />
          </g>
        </Piece>
        <Pin at={nearArm.wrist} />
      </g>
    </LookCtx.Provider>
  );
};

export { rot, limbDir, deg };
