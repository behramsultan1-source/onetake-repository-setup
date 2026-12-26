import React from "react";
import { AbsoluteFill } from "remotion";
import { DESK_ITEMS, DeskLayer, F_DESK, F_WALL, OfficeDefs, WALL_BASE, WALL_ITEMS, WallLayer, depthFactor, sx } from "../Office";
import { Worker, WorkerLook } from "../Worker";
import { FlyingSheet, sheetAt } from "../Sheet";
import {
  DURATION_S, GROUND_Y, HEIGHT, SHEETS, SHEET_T, SHEET_W, SLIP_T, V, WIDTH,
  add, recentStrikes, rot, smooth, stackFrame,
} from "../walk";
import { camXAt, useWalkScene } from "./common";

const PAPER = "#0b3c72";
const INK = "#eaf6ff";
const CYAN = "#7fe3ff";
const FONT = "'DejaVu Sans Mono','Consolas',monospace";

// ---- draw-on timing ----------------------------------------------------------
// Each office item draws itself when it is (or is about to be) on screen:
// items visible at t = 0 are drawn left to right; later ones as they enter.
const drawStart = (() => {
  const out: Record<string, number> = {};
  const items = [
    ...WALL_ITEMS.map((i) => ({ key: i.key, wx: i.wx, f: F_WALL, half: 260 })),
    ...DESK_ITEMS.map((i) => ({ key: i.key, wx: i.wx, f: F_DESK, half: 300 })),
  ];
  for (const it of items) {
    const xAt = (t: number) => (it.wx - camXAt(t)) * it.f + WIDTH / 2;
    const x0 = xAt(0);
    if (x0 - it.half < WIDTH) out[it.key] = 0.15 + 0.7 * Math.max(0, Math.min(1, (x0 + it.half) / (WIDTH + 2 * it.half)));
    else {
      let te = DURATION_S;
      for (let f = 0; f <= DURATION_S * 60; f++) if (xAt(f / 60) - it.half < WIDTH + 120) { te = f / 60; break; }
      out[it.key] = Math.max(0, te - 0.45);
    }
  }
  return out;
})();
const DRAW_DUR = 1.0;
const kOf = (t: number, start: number, dur = DRAW_DUR) => smooth((t - start) / dur);

const LOOK: WorkerLook = {
  capsuleArms: true,
  piece: (k) => (k.endsWith("-far") ? { className: "hidden" } : undefined),
};

// ---- dimension primitives -------------------------------------------------------
const Dim: React.FC<{ a: V; b: V; off: number; label: string; k: number; textSide?: 1 | -1 }> = ({
  a, b, off, label, k, textSide = 1,
}) => {
  // a dimension between a and b, offset perpendicular by `off`, with extension lines
  const d = { x: b.x - a.x, y: b.y - a.y };
  const L = Math.hypot(d.x, d.y) || 1;
  const n = { x: -d.y / L, y: d.x / L };
  const a2 = add(a, { x: n.x * off, y: n.y * off });
  const b2 = add(b, { x: n.x * off, y: n.y * off });
  const ang = (Math.atan2(d.y, d.x) * 180) / Math.PI;
  const mid = { x: (a2.x + b2.x) / 2 + n.x * 18 * textSide, y: (a2.y + b2.y) / 2 + n.y * 18 * textSide };
  const flip = ang > 90 || ang < -90;
  if (k <= 0) return null;
  return (
    <g opacity={k} stroke={CYAN} fill="none" strokeWidth={1.6}>
      <line x1={a.x + n.x * 6 * Math.sign(off)} y1={a.y + n.y * 6 * Math.sign(off)} x2={a2.x + n.x * 10 * Math.sign(off)} y2={a2.y + n.y * 10 * Math.sign(off)} />
      <line x1={b.x + n.x * 6 * Math.sign(off)} y1={b.y + n.y * 6 * Math.sign(off)} x2={b2.x + n.x * 10 * Math.sign(off)} y2={b2.y + n.y * 10 * Math.sign(off)} />
      <line x1={a2.x} y1={a2.y} x2={a2.x + (b2.x - a2.x) * k} y2={a2.y + (b2.y - a2.y) * k}
        markerStart="url(#arrS)" markerEnd={k > 0.98 ? "url(#arrE)" : undefined} />
      <text x={mid.x} y={mid.y} transform={`rotate(${flip ? ang + 180 : ang} ${mid.x} ${mid.y})`}
        fill={CYAN} stroke="none" fontFamily={FONT} fontSize={22} fontWeight={700} textAnchor="middle"
        dominantBaseline="middle" letterSpacing={1}>{label}</text>
    </g>
  );
};

const Typed: React.FC<{ x: number; y: number; text: string; t: number; t0: number; size?: number; anchor?: "start" | "middle" | "end"; fill?: string; weight?: number }> = ({
  x, y, text, t, t0, size = 20, anchor = "start", fill = INK, weight = 400,
}) => (
  <text x={x} y={y} fontFamily={FONT} fontSize={size} fill={fill} textAnchor={anchor} fontWeight={weight} letterSpacing={1}>
    {text.slice(0, Math.max(0, Math.floor((t - t0) * 40)))}
  </text>
);

const TitleBlock: React.FC<{ t: number }> = ({ t }) => {
  const x = 520, y = 1728, w = 520, h = 148;
  const k = kOf(t, 0.2, 1.2);
  const L = (x1: number, y1: number, x2: number, y2: number, d = 0) => (
    <line x1={x1} y1={y1} x2={x2} y2={y2} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - kOf(t, 0.25 + d, 0.6)} />
  );
  return (
    <g>
      <g stroke={INK} strokeWidth={2} fill="none">
        <rect x={x} y={y} width={w} height={h} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - k} />
        {L(x, y + 56, x + w, y + 56, 0.2)}
        {L(x, y + 87, x + w, y + 87, 0.3)}
        {L(x, y + 118, x + w, y + 118, 0.4)}
        {L(x + 300, y + 56, x + 300, y + h, 0.5)}
      </g>
      <Typed x={x + 16} y={y + 28} t={t} t0={0.5} text="OFFICE WALK — GAIT STUDY" size={24} weight={700} />
      <Typed x={x + 16} y={y + 48} t={t} t0={0.7} text="SIDE ELEVATION · SHEET SLIP AT t = 2.70 s" size={15} fill={CYAN} />
      <Typed x={x + 16} y={y + 78} t={t} t0={0.8} text="DWG NO.  OW-042" size={17} />
      <Typed x={x + 316} y={y + 78} t={t} t0={0.85} text="REV  A" size={17} />
      <Typed x={x + 16} y={y + 109} t={t} t0={0.9} text="SCALE  1:20" size={17} />
      <Typed x={x + 316} y={y + 109} t={t} t0={0.95} text="SHEET  01 / 01" size={17} />
      <Typed x={x + 16} y={y + 140} t={t} t0={1.0} text="DATE  2026-11-30" size={17} />
      <Typed x={x + 316} y={y + 140} t={t} t0={1.05} text="UNITS  m · s" size={17} />
    </g>
  );
};

export const BlueprintWalk: React.FC = () => {
  const { t, camX, pose, world, zoom } = useWalkScene();
  const kFrame = kOf(t, 0, 0.8);
  const kWorker = kOf(t, 0.25, 1.2);
  const wrap = (key: string, _x: number, node: React.ReactNode) => (
    <g className="draw" style={{ ["--k" as string]: kOf(t, drawStart[key] ?? 0) }}>{node}</g>
  );

  // dimension geometry (world space)
  const headTop = add(pose.hip, rot({ x: 34, y: -468 }, pose.lean));
  const { origin, angle } = stackFrame(pose);
  const stackTop = -SHEETS * SHEET_T - 12;
  const sA = add(origin, rot({ x: -SHEET_W / 2, y: stackTop }, angle));
  const sB = add(origin, rot({ x: SHEET_W / 2, y: stackTop }, angle));
  const [cur, prev] = recentStrikes(t, 0, 2);
  const kDims = kOf(t, 1.1, 0.6);

  // sheet trajectory, drawn progressively as a dashed arc
  const tau = t - SLIP_T;
  const path: V[] = [];
  if (tau > 0) for (let s = 0; s <= tau + 1e-6; s += 1 / 60) path.push(sheetAt(SLIP_T + s).base);
  const start = sheetAt(SLIP_T).base;
  const ghosts = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0].filter((g) => g < tau);

  // floor seams move with the ground; hatch under the walking line too
  const fFront = depthFactor(GROUND_Y);
  const seams = [];
  for (let X = Math.floor((camX - 1400) / 160) * 160; X < camX + 1400; X += 160) {
    seams.push(<line key={X} x1={sx(X, camX, F_WALL)} y1={WALL_BASE} x2={sx(X, camX, fFront)} y2={GROUND_Y}
      stroke={INK} strokeWidth={1} opacity={0.25} />);
  }

  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <OfficeDefs />
        <defs>
          <style>{`
            .ink * { fill: none !important; stroke: ${INK} !important; stroke-width: 1.4px !important; }
            .ink text { stroke-width: 0.8px !important; }
            .draw * { stroke-dasharray: 2600px 2600px; stroke-dashoffset: calc((1 - var(--k)) * 2600px); }
            .bold * { stroke-width: 2.2px !important; }
            .hidden * { stroke: ${CYAN} !important; stroke-dasharray: 9px 7px !important; stroke-dashoffset: 0 !important; stroke-width: 1.6px !important; opacity: 0.75; }
          `}</style>
          <linearGradient id="paperG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0f4a88" />
            <stop offset="1" stopColor="#082c58" />
          </linearGradient>
          <pattern id="fine" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#ffffff" strokeWidth="0.6" opacity="0.10" />
          </pattern>
          <pattern id="major" width="120" height="120" patternUnits="userSpaceOnUse">
            <path d="M 120 0 L 0 0 0 120" fill="none" stroke="#ffffff" strokeWidth="1.1" opacity="0.18" />
          </pattern>
          <pattern id="hatch" width="18" height="18" patternUnits="userSpaceOnUse"
            patternTransform={`translate(${-camX % 18} 0) rotate(45)`}>
            <line x1="0" y1="0" x2="0" y2="18" stroke={INK} strokeWidth="1.4" opacity="0.5" />
          </pattern>
          <filter id="paperTex" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="4" />
            <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.6 0 0 0 -0.25" />
          </filter>
          <marker id="arrE" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="14" markerHeight="14" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 Z" fill={CYAN} />
          </marker>
          <marker id="arrS" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="14" markerHeight="14" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 Z" fill={CYAN} />
          </marker>
        </defs>

        {/* paper */}
        <rect width={WIDTH} height={HEIGHT} fill="url(#paperG)" />
        <rect width={WIDTH} height={HEIGHT} fill="url(#fine)" />
        <rect width={WIDTH} height={HEIGHT} fill="url(#major)" />
        <rect width={WIDTH} height={HEIGHT} filter="url(#paperTex)" opacity={0.08} />
        <g stroke={INK} fill="none">
          <rect x={22} y={22} width={WIDTH - 44} height={HEIGHT - 44} strokeWidth={3} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - kFrame} />
          <rect x={34} y={34} width={WIDTH - 68} height={HEIGHT - 68} strokeWidth={1} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - kFrame} />
        </g>
        <g fontFamily={FONT} fontSize={14} fill={INK} opacity={0.6 * kFrame}>
          {["A", "B", "C", "D", "E", "F", "G", "H"].map((c, i) => <text key={c} x={25} y={150 + i * 230}>{c}</text>)}
          {["1", "2", "3", "4"].map((c, i) => <text key={c} x={150 + i * 260} y={31}>{c}</text>)}
        </g>

        {/* ---- the drawing (zooms with the camera) ---- */}
        <g transform={`translate(540 1250) scale(${zoom}) translate(-540 -1250)`}>
          <g className="ink draw" style={{ ["--k" as string]: kOf(t, 0.05, 1.2) }}>
            <WallLayer camX={camX} t={t} bare wrap={wrap} />
          </g>
          <g className="ink draw" style={{ ["--k" as string]: kOf(t, 0.05, 1.2) }}>
            <DeskLayer camX={camX} t={t} wrap={wrap} />
          </g>
          {/* ground: section line + hatch, floor seams */}
          <g opacity={kFrame}>{seams}</g>
          <rect x={0} y={GROUND_Y} width={WIDTH} height={36} fill="url(#hatch)" opacity={kFrame} />
          <line x1={0} y1={GROUND_Y} x2={WIDTH} y2={GROUND_Y} stroke={INK} strokeWidth={3} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - kFrame} />
          <text x={60} y={GROUND_Y + 64} fontFamily={FONT} fontSize={16} fill={INK} opacity={kFrame * 0.8}>FFL ±0.000</text>

          <g transform={world}>
            {/* gait plan: footprints below the section, stride dimension between same-foot strikes */}
            {[0, 0.5].flatMap((off, row) =>
              recentStrikes(t, off, 6).filter((s) => s.since >= 0).map((s, j) => (
                <g key={`${off}-${j}`} opacity={smooth(s.since / 0.15)}>
                  <ellipse cx={s.x + 28} cy={GROUND_Y + 58 + row * 32} rx={50} ry={11} fill="none"
                    stroke={row ? CYAN : INK} strokeWidth={1.6} strokeDasharray={row ? "6 5" : undefined} />
                  <line x1={s.x} y1={GROUND_Y + 4} x2={s.x} y2={GROUND_Y + 20} stroke={INK} strokeWidth={2} />
                </g>
              )),
            )}
            {prev.since >= 0 && (
              <Dim a={{ x: prev.x, y: GROUND_Y + 132 }} b={{ x: cur.x, y: GROUND_Y + 132 }} off={0}
                label="STRIDE 1.39 m" k={kDims} textSide={-1} />
            )}

            {/* the worker, drawn in line: far limbs as hidden (dashed) lines */}
            <g className="ink bold draw" style={{ ["--k" as string]: kWorker }}>
              <Worker pose={pose} t={t} shadow={false} look={LOOK} />
            </g>
            {/* joint centres */}
            <g opacity={kOf(t, 1.0, 0.5)} fill="none" stroke={CYAN} strokeWidth={1.4}>
              {[pose.hip, pose.near.knee, pose.near.foot.ankle, pose.nearArm.shoulder, pose.nearArm.elbow, pose.nearArm.wrist].map((p, i) => (
                <g key={i}>
                  <circle cx={p.x} cy={p.y} r={7} />
                  <line x1={p.x - 12} y1={p.y} x2={p.x + 12} y2={p.y} />
                  <line x1={p.x} y1={p.y - 12} x2={p.x} y2={p.y + 12} />
                </g>
              ))}
              <polyline points={[pose.hip, pose.near.knee, pose.near.foot.ankle].map((p) => `${p.x},${p.y}`).join(" ")}
                strokeDasharray="14 5 3 5" />
              <polyline points={[pose.nearArm.shoulder, pose.nearArm.elbow, pose.nearArm.wrist].map((p) => `${p.x},${p.y}`).join(" ")}
                strokeDasharray="14 5 3 5" />
            </g>

            {/* dimensions */}
            <Dim a={{ x: pose.hip.x - 120, y: GROUND_Y }} b={{ x: pose.hip.x - 120, y: headTop.y }} off={-60}
              label="H 1.78 m" k={kDims} />
            <line x1={pose.hip.x - 190} y1={headTop.y} x2={headTop.x - 40} y2={headTop.y} stroke={CYAN} strokeWidth={1.2}
              opacity={kDims} strokeDasharray="4 4" />
            <Dim a={sA} b={sB} off={-34} label="PAPER STACK 0.30 m" k={kOf(t, 1.3, 0.6)} />
            <g opacity={kOf(t, 1.5, 0.5)}>
              <line x1={headTop.x - 70} y1={headTop.y - 110} x2={headTop.x + 150} y2={headTop.y - 110}
                stroke={CYAN} strokeWidth={2.4} markerEnd="url(#arrE)" />
              <text x={headTop.x - 70} y={headTop.y - 126} fontFamily={FONT} fontSize={24} fontWeight={700} fill={CYAN}>v = 1.32 m/s</text>
            </g>

            {/* sheet slip: chronophotograph ghosts + dashed arc + note */}
            {ghosts.map((gt) => (
              <g key={gt} className="ink" opacity={0.35}><FlyingSheet t={SLIP_T + gt} /></g>
            ))}
            <g className="ink bold"><FlyingSheet t={t} /></g>
            {path.length > 1 && (
              <g>
                <polyline points={path.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
                  fill="none" stroke={CYAN} strokeWidth={2.2} strokeDasharray="12 9" />
                <circle cx={start.x} cy={start.y} r={8} fill="none" stroke={CYAN} strokeWidth={2} />
                {(() => {
                  // the note rides above the sheet, kept inside the left margin of the sheet of paper
                  const tip = path[path.length - 1];
                  const lx = Math.max(camX - WIDTH / 2 + 70, tip.x - 150);
                  const ly = Math.min(tip.y, start.y) - 210;
                  return (
                    <g>
                      <polyline points={`${tip.x},${tip.y - 20} ${lx + 300},${ly + 14} ${lx},${ly + 14}`} fill="none" stroke={CYAN} strokeWidth={1.4} />
                      <Typed x={lx} y={ly} t={t} t0={SLIP_T + 0.05} text="SHEET 01 — DETACHED" size={24} weight={700} fill={CYAN} />
                      <Typed x={lx} y={ly + 38} t={t} t0={SLIP_T + 0.4} text={`t₀ = 2.70 s · Δt = ${tau.toFixed(2)} s`} size={16} />
                    </g>
                  );
                })()}
              </g>
            )}
          </g>
        </g>

        <TitleBlock t={t} />
        <text x={60} y={1752} fontFamily={FONT} fontSize={16} fill={INK} opacity={0.7 * kFrame}>GAIT PLAN — NEAR FOOT ( — ) · FAR FOOT ( - - )</text>
      </svg>
    </AbsoluteFill>
  );
};
