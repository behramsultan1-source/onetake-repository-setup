import React from "react";
import { BREAK_T, REFORM_T, SHEETS, SHEET_T, SHEET_W, SLIP_T, V, add, poseAt, rot, smooth, stackFrame } from "../walk";
import { CYAN, CYAN_HI, MONO, WARN } from "./effects";
import { reformProgress } from "./Particles";

// Labels hang off points on the body. The box follows the anchor ~70 ms late,
// so it floats; the leader line stretches between them.
const headTop = (t: number): V => {
  const p = poseAt(t);
  return add(p.hip, rot({ x: 34, y: -468 }, p.lean));
};
const stackFront = (t: number): V => {
  const { origin, angle } = stackFrame(poseAt(t));
  return add(origin, rot({ x: SHEET_W / 2 - 4, y: -SHEETS * SHEET_T - 6 }, angle));
};

const typed = (s: string, t: number, t0: number, cps = 28) =>
  s.slice(0, Math.max(0, Math.floor((t - t0) * cps)));

const Corners: React.FC<{ x: number; y: number; w: number; h: number; col: string }> = ({ x, y, w, h, col }) => {
  const c = 14;
  const d = [
    `M ${x} ${y + c} V ${y} H ${x + c}`, `M ${x + w - c} ${y} H ${x + w} V ${y + c}`,
    `M ${x + w} ${y + h - c} V ${y + h} H ${x + w - c}`, `M ${x + c} ${y + h} H ${x} V ${y + h - c}`,
  ].join(" ");
  return <path d={d} stroke={col} strokeWidth={3} fill="none" />;
};

const Tag: React.FC<{
  anchor: V; box: V; w: number; title: string; sub: string; col: string; appear: number; t: number;
  bar?: number; side: "left" | "right";
}> = ({ anchor, box, w, title, sub, col, appear, t, bar, side }) => {
  const k = smooth((t - appear) / 0.35);
  if (k <= 0) return null;
  const h = bar === undefined ? 78 : 96;
  const elbow = { x: side === "left" ? box.x + w + 26 : box.x - 26, y: box.y + h / 2 };
  const joinX = side === "left" ? box.x + w : box.x;
  return (
    <g opacity={k}>
      <circle cx={anchor.x} cy={anchor.y} r={5} fill={col} />
      <circle cx={anchor.x} cy={anchor.y} r={11 + 3 * Math.sin(t * 8)} fill="none" stroke={col} strokeWidth={1.5} />
      <polyline points={`${anchor.x},${anchor.y} ${elbow.x},${elbow.y} ${joinX},${elbow.y}`}
        fill="none" stroke={col} strokeWidth={2} strokeDasharray="200" strokeDashoffset={200 * (1 - k)} />
      <rect x={box.x} y={box.y} width={w} height={h} fill={col} opacity={0.07} />
      <Corners x={box.x} y={box.y} w={w} h={h} col={col} />
      <text x={box.x + 18} y={box.y + 40} fontFamily={MONO} fontSize={30} fontWeight={700} letterSpacing={2} fill={col}>
        {typed(title, t, appear)}
      </text>
      <text x={box.x + 18} y={box.y + 64} fontFamily={MONO} fontSize={16} letterSpacing={1.5} fill={col} opacity={0.75}>
        {typed(sub, t, appear + 0.15, 60)}
      </text>
      {bar !== undefined && (
        <g>
          <rect x={box.x + 18} y={box.y + 76} width={w - 36} height={8} fill="none" stroke={col} strokeWidth={1} opacity={0.6} />
          <rect x={box.x + 18} y={box.y + 76} width={(w - 36) * bar} height={8} fill={col} />
        </g>
      )}
    </g>
  );
};

export const Labels: React.FC<{ t: number }> = ({ t }) => {
  const lag = 0.07;
  const head = headTop(t);
  const headLag = headTop(Math.max(0, t - lag));
  const docs = stackFront(t);
  const docsLag = stackFront(Math.max(0, t - lag));

  // DOCS label state machine
  let title = `DOCS: ${SHEETS}`;
  let sub = "A4 · SYNCED ✓";
  let col = CYAN;
  let bar: number | undefined;
  if (t >= SLIP_T && t < BREAK_T) {
    title = `DOCS: ${SHEETS - 1}`;
    sub = "⚠ ITEM DETACHED";
    col = Math.floor(t * 12) % 2 ? WARN : CYAN_HI;
  } else if (t >= BREAK_T && t < REFORM_T) {
    const pr = reformProgress(t);
    title = `DOCS: ${SHEETS - 1}`;
    sub = `RECONSTRUCTING ${String(Math.round(pr * 100)).padStart(2, "0")}%`;
    col = WARN;
    bar = pr;
  } else if (t >= REFORM_T) {
    sub = t < REFORM_T + 0.5 ? "RESTORED ✓" : "A4 · SYNCED ✓";
    col = t < REFORM_T + 0.25 && Math.floor(t * 20) % 2 ? "#ffffff" : CYAN;
  }

  const bob = (ph: number) => 4 * Math.sin(t * 2.2 + ph);
  return (
    <g>
      <Tag t={t} appear={0.25} side="left" col={CYAN} anchor={head}
        box={{ x: headLag.x - 470, y: headLag.y - 170 + bob(0) }} w={360}
        title="EMPLOYEE_042" sub={"DEPT: ADMIN · VEL 1.02 m/s"} />
      <Tag t={t} appear={0.6} side="right" col={col} anchor={docs}
        box={{ x: docsLag.x + 24, y: docsLag.y - 210 + bob(1.3) }} w={264} title={title} sub={sub} bar={bar} />
    </g>
  );
};

/** Small fixed HUD in the corners. */
export const Hud: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const tc = `T+${t.toFixed(2).padStart(5, "0")}`;
  return (
    <g fontFamily={MONO} fill={CYAN} className="add" opacity={0.7}>
      <text x={48} y={86} fontSize={20} letterSpacing={3}>HOLO-PROJ 01 // OFFICE_SIM</text>
      <text x={48} y={114} fontSize={16} letterSpacing={2} opacity={0.7}>{tc} · F{String(frame).padStart(3, "0")}</text>
      <circle cx={1000} cy={80} r={7} fill={Math.floor(t * 2) % 2 ? CYAN : WARN} />
      <text x={984} y={87} fontSize={18} textAnchor="end" letterSpacing={2}>LIVE</text>
    </g>
  );
};
