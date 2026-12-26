import React from "react";
import { AbsoluteFill, random } from "remotion";
import { Worker, WorkerLook } from "../Worker";
import { FlyingSheet } from "../Sheet";
import { GROUND_Y, HEIGHT, SLIP_T, V, WIDTH, add, headCentre, poseAt, rot } from "../walk";
import { useWalkScene } from "./common";

// Orthographic isometric projection. World: X along the corridor (walk direction),
// Y depth (towards the back wall), Z up. The side-view walk lives in the plane Y = 0,
// so mapping it with an affine matrix keeps its feet exactly on the floor's X.
const C = Math.cos(Math.PI / 6);
const S = 0.5;
const P = (X: number, Y: number, Z: number): V => ({ x: (X + Y) * C, y: (X - Y) * S - Z });
const pts = (...ps: V[]) => ps.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

const LILAC = { top: "#e6dcfb", left: "#c9b8f0", right: "#ad98e2", deep: "#7d68c4" };
const CORAL = { top: "#ffc2b4", left: "#ff9f8a", right: "#e8826d" };
const MINT = { top: "#cdf3e4", left: "#9fe3c9", right: "#7fcfb2" };
const CREAM = { top: "#fffaf3", left: "#f1e8dc", right: "#e0d4c4" };
type Shade = { top: string; left: string; right: string };

const Box: React.FC<{ X: number; Y: number; Z: number; dx: number; dy: number; dz: number; c: Shade; stroke?: boolean }> = ({
  X, Y, Z, dx, dy, dz, c,
}) => (
  <g strokeLinejoin="round">
    {/* -Y face (towards the viewer, lower-left) */}
    <polygon points={pts(P(X, Y, Z), P(X + dx, Y, Z), P(X + dx, Y, Z + dz), P(X, Y, Z + dz))} fill={c.left} />
    {/* +X face (lower-right) */}
    <polygon points={pts(P(X + dx, Y, Z), P(X + dx, Y + dy, Z), P(X + dx, Y + dy, Z + dz), P(X + dx, Y, Z + dz))} fill={c.right} />
    <polygon points={pts(P(X, Y, Z + dz), P(X + dx, Y, Z + dz), P(X + dx, Y + dy, Z + dz), P(X, Y + dy, Z + dz))} fill={c.top} />
  </g>
);

/** Soft contact shadow: the footprint, pushed away from the light, blurred. */
const Shadow: React.FC<{ X: number; Y: number; dx: number; dy: number; h: number }> = ({ X, Y, dx, dy, h }) => {
  const o = h * 0.35;
  return <polygon points={pts(P(X, Y, 0), P(X + dx + o, Y - o * 0.2, 0), P(X + dx + o, Y + dy - o * 0.6, 0), P(X, Y + dy, 0))}
    fill="#5b47a8" opacity={0.16} />;
};

// back wall plane (Y = WALL_Y): draw in (X, -Z) coordinates
const WALL_Y = 820;
const wallPlane = `matrix(${C} ${S} 0 1 ${WALL_Y * C - 2} ${-WALL_Y * S})`;
// floor plane (Z = 0): draw in (X, Y) coordinates
const floorPlane = `matrix(${C} ${S} ${C} ${-S} 0 0)`;
// worker plane (Y = 0): the side-view drawing, with its floor line at GROUND_Y
const workerPlane = `matrix(${C} ${S} 0 1 0 ${-GROUND_Y})`;

const Desk: React.FC<{ X: number; Y: number; seed: string; t: number }> = ({ X, Y, seed, t }) => {
  const lines = Array.from({ length: 4 }, (_, i) => 30 + random(`${seed}-l${i}`) * 80);
  return (
    <g>
      <Box X={X + 10} Y={Y + 10} Z={0} dx={16} dy={16} dz={210} c={LILAC} />
      <Box X={X + 10} Y={Y + 230} Z={0} dx={16} dy={16} dz={210} c={LILAC} />
      <Box X={X + 230} Y={Y + 20} Z={0} dx={120} dy={230} dz={190} c={CREAM} />
      <Box X={X} Y={Y} Z={210} dx={360} dy={260} dz={18} c={LILAC} />
      {/* monitor faces the corridor */}
      <Box X={X + 150} Y={Y + 170} Z={228} dx={40} dy={40} dz={50} c={{ top: "#8d7fc0", left: "#6f5fa8", right: "#5f4f98" }} />
      <Box X={X + 90} Y={Y + 180} Z={270} dx={170} dy={14} dz={110} c={{ top: "#5d4d96", left: "#4b3c86", right: "#3d307a" }} />
      <polygon points={pts(P(X + 98, Y + 179, 280), P(X + 252, Y + 179, 280), P(X + 252, Y + 179, 372), P(X + 98, Y + 179, 372))} fill="#bff0dc" />
      {lines.map((w, i) => (
        <line key={i} x1={P(X + 110, Y + 178, 356 - i * 18).x} y1={P(X + 110, Y + 178, 356 - i * 18).y}
          x2={P(X + 110 + w, Y + 178, 356 - i * 18).x} y2={P(X + 110 + w, Y + 178, 356 - i * 18).y}
          stroke={i % 2 ? "#ff9f8a" : "#7d68c4"} strokeWidth={7} strokeLinecap="round" />
      ))}
      {Math.floor(t * 2) % 2 === 0 && (
        <line x1={P(X + 118 + lines[3], Y + 178, 302).x} y1={P(X + 118 + lines[3], Y + 178, 302).y}
          x2={P(X + 130 + lines[3], Y + 178, 302).x} y2={P(X + 130 + lines[3], Y + 178, 302).y} stroke="#4b3c86" strokeWidth={8} />
      )}
      <Box X={X + 80} Y={Y + 70} Z={228} dx={150} dy={50} dz={8} c={CREAM} />
      <Box X={X + 280} Y={Y + 90} Z={228} dx={34} dy={34} dz={40} c={CORAL} />
      {/* chair */}
      <Box X={X + 120} Y={Y - 120} Z={0} dx={14} dy={14} dz={120} c={{ top: "#8d7fc0", left: "#6f5fa8", right: "#5f4f98" }} />
      <Box X={X + 70} Y={Y - 170} Z={120} dx={120} dy={110} dz={22} c={MINT} />
      <Box X={X + 70} Y={Y - 70} Z={142} dx={120} dy={16} dz={140} c={MINT} />
    </g>
  );
};

const Plant: React.FC<{ X: number; Y: number; t: number; seed: string }> = ({ X, Y, t, seed }) => {
  const base = P(X + 45, Y + 45, 100);
  return (
    <g>
      <Box X={X} Y={Y} Z={0} dx={90} dy={90} dz={100} c={CORAL} />
      {Array.from({ length: 9 }, (_, i) => {
        const a = -70 + i * 17.5 + (random(`${seed}-a${i}`) - 0.5) * 10 + Math.sin(t * 1.4 + i) * 2;
        const len = 120 + random(`${seed}-l${i}`) * 90 - Math.abs(a) * 0.5;
        return (
          <g key={i} transform={`translate(${base.x} ${base.y}) rotate(${a})`}>
            <path d={`M 0 0 Q ${-len * 0.22} ${-len * 0.55} 0 ${-len} Q ${len * 0.22} ${-len * 0.55} 0 0 Z`}
              fill={i % 2 ? "#6fcfa8" : "#55b893"} />
          </g>
        );
      })}
    </g>
  );
};

const Cooler: React.FC<{ X: number; Y: number; t: number }> = ({ X, Y, t }) => (
  <g>
    <Box X={X} Y={Y} Z={0} dx={90} dy={90} dz={200} c={CREAM} />
    <Box X={X + 20} Y={Y + 20} Z={200} dx={50} dy={50} dz={20} c={CREAM} />
    <Box X={X + 8} Y={Y + 8} Z={220} dx={74} dy={74} dz={120} c={{ top: "#d8f6ff", left: "#a9e4f5", right: "#8fd3ea" }} />
    {[0, 1].map((i) => {
      const k = ((t * 0.7 + i * 0.5) % 1);
      const p = P(X + 45, Y + 8, 240 + k * 90);
      return <circle key={i} cx={p.x} cy={p.y} r={6} fill="#ffffff" opacity={0.8 * (1 - k)} />;
    })}
  </g>
);

const Icon: React.FC<{ kind: string }> = ({ kind }) => {
  if (kind === "mail")
    return (<g><rect x={-52} y={-36} width={104} height={72} rx={10} fill="#ff9f8a" /><path d="M -52 -30 L 0 10 L 52 -30" stroke="#fff" strokeWidth={9} fill="none" strokeLinejoin="round" /></g>);
  if (kind === "check")
    return (<g><circle r={50} fill="#55b893" /><path d="M -24 0 L -6 18 L 26 -16" stroke="#fff" strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>);
  if (kind === "chart")
    return (<g>{[24, 46, 34, 64].map((h, i) => <rect key={i} x={-50 + i * 26} y={34 - h} width={18} height={h} rx={4} fill={i === 3 ? "#ff9f8a" : "#9d88e0"} />)}
      <line x1={-54} x2={54} y1={36} y2={36} stroke="#6f5fa8" strokeWidth={5} strokeLinecap="round" /></g>);
  return (<g><rect x={-50} y={-44} width={100} height={92} rx={12} fill="#fff" stroke="#9d88e0" strokeWidth={6} />
    <rect x={-50} y={-44} width={100} height={26} rx={12} fill="#9d88e0" />
    {Array.from({ length: 6 }, (_, i) => <rect key={i} x={-34 + (i % 3) * 26} y={-6 + Math.floor(i / 3) * 24} width={16} height={14} rx={3} fill={i === 4 ? "#ff9f8a" : "#d9d0f5"} />)}</g>);
};

const Card: React.FC<{ at: V; kind: string; t: number; ph: number }> = ({ at, kind, t, ph }) => {
  const bob = Math.sin(t * 2.2 + ph) * 16;
  return (
    <g>
      <ellipse cx={at.x} cy={at.y + 250} rx={70 - bob * 0.8} ry={(70 - bob * 0.8) * 0.5} fill="#5b47a8" opacity={0.13} />
      <g transform={`translate(${at.x} ${at.y + bob}) rotate(${Math.sin(t * 1.6 + ph) * 3})`}>
        <rect x={-104} y={-96} width={208} height={208} rx={36} fill="#5b47a8" opacity={0.18} />
        <rect x={-110} y={-110} width={220} height={220} rx={36} fill="#ffffff" />
        <Icon kind={kind} />
      </g>
    </g>
  );
};

// ---- the office layout ------------------------------------------------------------
const DESKS = [
  { X: -260, Y: 430, seed: "a", icon: "mail" },
  { X: 760, Y: 430, seed: "b", icon: "check" },
  { X: 2060, Y: 430, seed: "c", icon: "chart" },
  { X: 3060, Y: 430, seed: "d", icon: "calendar" },
];

export const IsometricWalk: React.FC = () => {
  const { t, pose, zoom } = useWalkScene();
  const hip = pose.hip;
  const scale = 0.6 * zoom;
  const focus = P(hip.x, 0, 430);
  const cam = `translate(560 1000) scale(${scale}) translate(${-focus.x} ${-focus.y})`;

  // Q4 REPORT tag trails the head a little; "!" pops when the sheet slips
  const head = headCentre(poseAt(Math.max(0, t - 0.08)));
  const headIso = P(head.x, 0, GROUND_Y - head.y);
  const tau = t - SLIP_T;
  const bubbleK = tau < 0 ? 0 : tau < 1.6 ? 1 - Math.exp(-9 * tau) * Math.cos(16 * tau) : Math.max(0, 1 - (tau - 1.6) * 6);
  const headNow = P(headCentre(pose).x, 0, GROUND_Y - headCentre(pose).y);

  const back = [
    ...DESKS.map((d) => ({ key: d.seed, X: d.X, Y: d.Y, node: <Desk X={d.X} Y={d.Y} seed={d.seed} t={t} /> })),
    { key: "cooler", X: 1500, Y: 640, node: <Cooler X={1500} Y={640} t={t} /> },
    { key: "plant1", X: 1700, Y: 600, node: <Plant X={1700} Y={600} t={t} seed="p1" /> },
    { key: "plant2", X: 470, Y: 640, node: <Plant X={470} Y={640} t={t} seed="p2" /> },
  ].sort((a, b) => a.X - a.Y - (b.X - b.Y));

  const look: WorkerLook = {
    capsuleArms: true,
    palette: {
      shirt: "#ffffff", shirtShade: "#e8e0fb", shirtFar: "#d9cdf6", armEdge: "#e3d9fa", armEdgeFar: "#cfc1f2",
      cuff: "#f1ecfd", cuffFar: "#d9cdf6", collar: "#ffffff", tie: "#ff8f78", tieShade: "#e8735c",
      pants: "#7d68c4", pantsFar: "#6552ad", belt: "#4b3c86", buckle: "#ffd38a", crease: "#00000000",
      shoe: "#3d3466", shoeFar: "#2f2852", sole: "#2f2852", shoeLine: "#5d4d96",
      skin: "#f6c8ac", skinShade: "#e8b394", hair: "#4a3a6a", eye: "#3d3466", mouth: "#d9776a",
    },
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "#f3eefc" }}>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#efe8fd" />
            <stop offset="1" stopColor="#fde9ec" />
          </linearGradient>
          <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14" /></filter>
          <filter id="lift" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#5b47a8" floodOpacity="0.22" />
          </filter>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#bfe9ff" />
            <stop offset="1" stopColor="#e9fbff" />
          </linearGradient>
        </defs>
        <rect width={WIDTH} height={HEIGHT} fill="url(#bg)" />
        {/* scattered confetti dots: pure decoration on the backdrop */}
        {Array.from({ length: 26 }, (_, i) => (
          <circle key={i} cx={random(`cx${i}`) * WIDTH} cy={random(`cy${i}`) * HEIGHT} r={4 + random(`cr${i}`) * 6}
            fill={["#c9b8f0", "#ffc2b4", "#9fe3c9"][i % 3]} opacity={0.5} />
        ))}

        <g transform={cam}>
          {/* diorama slab: floor top + thick front edge */}
          <Box X={-2200} Y={-320} Z={-70} dx={7600} dy={WALL_Y + 320} dz={70} c={{ top: "#f7f2ff", left: "#c9b8f0", right: "#ad98e2" }} />
          <g transform={floorPlane}>
            {Array.from({ length: 50 }, (_, i) => (
              <line key={`x${i}`} x1={-2200 + i * 160} y1={-320} x2={-2200 + i * 160} y2={WALL_Y} stroke="#e4daf9" strokeWidth={4} />
            ))}
            {Array.from({ length: 8 }, (_, i) => (
              <line key={`y${i}`} x1={-2200} y1={-320 + i * 160} x2={5400} y2={-320 + i * 160} stroke="#e4daf9" strokeWidth={4} />
            ))}
            {/* corridor runner with a dashed guide line */}
            <rect x={-2200} y={-130} width={7600} height={260} fill="#d7f5e9" />
            <line x1={-2200} y1={0} x2={5400} y2={0} stroke="#9fe3c9" strokeWidth={10} strokeDasharray="60 50" />
          </g>
          {/* back wall (its -Y face is the wall we see) */}
          <Box X={-2200} Y={WALL_Y} Z={0} dx={7600} dy={40} dz={780} c={{ top: "#b9a6ec", left: "#e2d7fb", right: "#c9b8f0" }} />
          <g transform={wallPlane}>
            <rect x={-2200} y={-46} width={7600} height={46} fill="#cdbdf3" />
            {[-780, 2380].map((X) => (
              <g key={X}>
                <rect x={X - 16} y={-640} width={452} height={452} rx={10} fill="#ffffff" />
                <rect x={X} y={-624} width={420} height={420} rx={4} fill="url(#sky)" />
                <ellipse cx={X + 120 + ((t * 40) % 200)} cy={-540} rx={70} ry={22} fill="#ffffff" opacity={0.9} />
                <line x1={X + 210} y1={-624} x2={X + 210} y2={-204} stroke="#ffffff" strokeWidth={14} />
                <line x1={X} y1={-414} x2={X + 420} y2={-414} stroke="#ffffff" strokeWidth={14} />
              </g>
            ))}
            {/* whiteboard with a chart */}
            <rect x={760} y={-660} width={560} height={330} rx={14} fill="#ffffff" />
            {[0.35, 0.5, 0.45, 0.7, 0.9].map((v, i) => (
              <rect key={i} x={820 + i * 90} y={-370 - v * 220} width={56} height={v * 220} rx={8}
                fill={i === 4 ? "#ff9f8a" : i % 2 ? "#9fe3c9" : "#c9b8f0"} />
            ))}
            <polyline points={[0.35, 0.5, 0.45, 0.7, 0.9].map((v, i) => `${848 + i * 90},${-400 - v * 220}`).join(" ")}
              fill="none" stroke="#7d68c4" strokeWidth={8} strokeLinejoin="round" />
            {/* wall clock */}
            <g transform="translate(200 -560)">
              <circle r={70} fill="#ffffff" stroke="#c9b8f0" strokeWidth={12} />
              <line x1={0} y1={0} x2={0} y2={-44} stroke="#4b3c86" strokeWidth={8} strokeLinecap="round" transform={`rotate(${(9 + 41 / 60) * 30})`} />
              <line x1={0} y1={0} x2={0} y2={-56} stroke="#4b3c86" strokeWidth={6} strokeLinecap="round" transform={`rotate(${246 + t * 0.1})`} />
              <line x1={0} y1={0} x2={0} y2={-58} stroke="#ff8f78" strokeWidth={3} transform={`rotate(${(37 + Math.floor(t)) * 6})`} />
            </g>
          </g>
          {/* soft shadows of the furniture */}
          <g filter="url(#soft)">
            {DESKS.map((d) => <Shadow key={d.seed} X={d.X} Y={d.Y - 170} dx={360} dy={430} h={260} />)}
            <Shadow X={1500} Y={640} dx={90} dy={90} h={340} />
            <Shadow X={1700} Y={600} dx={90} dy={90} h={260} />
            <Shadow X={470} Y={640} dx={90} dy={90} h={260} />
            {/* worker shadow on the floor plane */}
            <g transform={floorPlane}>
              <ellipse cx={hip.x + 60} cy={-40} rx={210} ry={90} fill="#5b47a8" opacity={0.22} />
            </g>
          </g>
          {back.map((b) => <g key={b.key}>{b.node}</g>)}

          {/* the worker, in the corridor's vertical plane */}
          <g transform={workerPlane}>
            <Worker pose={pose} t={t} shadow={false} look={look} />
            <FlyingSheet t={t} />
          </g>

          {/* a low plant on the front edge, for depth */}
          <Plant X={2700} Y={-300} t={t} seed="front" />

          {/* floating icon cards above the desks */}
          {DESKS.map((d, i) => <Card key={d.seed} at={P(d.X + 180, d.Y + 120, 640)} kind={d.icon} t={t} ph={i * 1.7} />)}

          {/* Q4 REPORT tag following him */}
          <g transform={`translate(${headIso.x - 40} ${headIso.y - 330})`} filter="url(#lift)">
            <rect x={-230} y={-62} width={460} height={124} rx={62} fill="#ff9f8a" />
            <path d="M -26 60 L 0 100 L 26 60 Z" fill="#ff9f8a" />
            <circle cx={-166} cy={0} r={30} fill="#ffffff" />
            <path d="M -180 -6 L -166 -18 L -152 -6 M -166 -18 L -166 18" stroke="#ff9f8a" strokeWidth={7} fill="none" strokeLinecap="round" />
            <text x={34} y={20} textAnchor="middle" fontFamily="'DejaVu Sans',sans-serif" fontWeight={700} fontSize={54} fill="#ffffff" letterSpacing={2}>Q4 REPORT</text>
          </g>
          {/* red "!" bubble */}
          {bubbleK > 0.001 && (
            <g transform={`translate(${headNow.x + 210} ${headNow.y - 120}) scale(${bubbleK})`} filter="url(#lift)">
              <circle r={96} fill="#ff4d4d" />
              <path d="M -40 70 L -78 118 L -2 88 Z" fill="#ff4d4d" />
              <rect x={-13} y={-58} width={26} height={78} rx={13} fill="#ffffff" />
              <circle cx={0} cy={48} r={15} fill="#ffffff" />
            </g>
          )}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

export { add, rot };
