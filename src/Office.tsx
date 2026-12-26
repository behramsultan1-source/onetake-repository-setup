import React from "react";
import { random } from "remotion";
import { GROUND_Y, WIDTH, smooth } from "./walk";

// Side-on office with true perspective parallax. The camera's eye line (horizon)
// is at y = 520, so a layer's horizontal speed is proportional to how far below
// the horizon its floor contact is. The walking line (GROUND_Y) moves at exactly
// 1.0x, the same as the worker's feet, so nothing slides.
export const HORIZON = 520;
const CX = WIDTH / 2;
export const depthFactor = (floorY: number) => (floorY - HORIZON) / (GROUND_Y - HORIZON);

const WALL_BASE = 1300;
const DESK_BASE = 1420;
const F_WALL = depthFactor(WALL_BASE); // 0.75
const F_DESK = depthFactor(DESK_BASE); // 0.865
const F_OUTSIDE = 0.28;

const sx = (wx: number, camX: number, f: number) => (wx - camX) * f + CX;

// ---- wall pieces ------------------------------------------------------------

const Window: React.FC<{ x: number; camX: number; seed: string }> = ({ x, camX, seed }) => {
  const w = 430, top = 330, h = 640;
  const id = `win-${seed}`;
  const buildings = Array.from({ length: 14 }, (_, i) => {
    const bw = 90 + random(`${seed}-bw-${i}`) * 90;
    const bh = 160 + random(`${seed}-bh-${i}`) * 380;
    const wx = -900 + i * 150 + random(`${seed}-bx-${i}`) * 40;
    return { bw, bh, wx, tone: random(`${seed}-bt-${i}`) };
  });
  const offset = (x - CX) * 0 - camX * F_OUTSIDE; // the city drifts slower than the wall
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <rect x={x - w / 2} y={top} width={w} height={h} />
        </clipPath>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fc2ea" />
          <stop offset="1" stopColor="#e3eef6" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect x={x - w / 2} y={top} width={w} height={h} fill={`url(#${id}-sky)`} />
        <ellipse cx={x + 60 + offset * 0.2} cy={top + 120} rx={90} ry={22} fill="#ffffffaa" />
        {buildings.map((b, i) => {
          const bx = x + b.wx + offset * 0.5;
          const by = top + h - b.bh;
          return (
            <g key={i}>
              <rect x={bx} y={by} width={b.bw} height={b.bh}
                fill={b.tone > 0.5 ? "#9fb1c4" : "#b7c5d3"} />
              {Array.from({ length: Math.floor(b.bh / 40) }, (_, r) => (
                <rect key={r} x={bx + 12} y={by + 14 + r * 40} width={b.bw - 24} height={10}
                  fill="#ffffff55" />
              ))}
            </g>
          );
        })}
      </g>
      {/* frame + mullions */}
      <rect x={x - w / 2} y={top} width={w} height={h} fill="none" stroke="#f7f5f0" strokeWidth={18} />
      <line x1={x} y1={top} x2={x} y2={top + h} stroke="#f7f5f0" strokeWidth={12} />
      <line x1={x - w / 2} y1={top + h * 0.38} x2={x + w / 2} y2={top + h * 0.38} stroke="#f7f5f0" strokeWidth={12} />
      <rect x={x - w / 2 - 24} y={top + h} width={w + 48} height={18} rx={4} fill="#e6e1d6" />
      <rect x={x - w / 2 - 24} y={top + h + 18} width={w + 48} height={8} fill="#00000014" />
      {/* light spilling onto the wall */}
      <rect x={x - w / 2} y={top} width={w} height={h} fill="#ffffff" opacity={0.08} />
    </g>
  );
};

const Whiteboard: React.FC<{ x: number }> = ({ x }) => {
  const w = 520, h = 340, top = 540, left = x - w / 2;
  const bars = [0.32, 0.45, 0.4, 0.58, 0.7, 0.86];
  const chartL = left + 70, chartB = top + h - 60, chartW = 380, chartH = 200;
  const step = chartW / bars.length;
  const pts = bars.map((v, i) => [chartL + step * (i + 0.5), chartB - v * chartH + 26]);
  return (
    <g>
      <rect x={left + 8} y={top + 10} width={w} height={h} rx={6} fill="#00000018" />
      <rect x={left} y={top} width={w} height={h} rx={6} fill="#fbfcfd" stroke="#b9c0c8" strokeWidth={10} />
      <text x={left + 40} y={top + 52} fontFamily="Comic Sans MS, Segoe Print, cursive" fontSize={34}
        fill="#2b4d8c">Q3 growth</text>
      <path d={`M ${chartL} ${chartB - chartH - 10} L ${chartL} ${chartB} L ${chartL + chartW + 10} ${chartB}`}
        stroke="#3a3f47" strokeWidth={4} fill="none" strokeLinecap="round" />
      {bars.map((v, i) => (
        <rect key={i} x={chartL + step * i + 14} y={chartB - v * chartH} width={step - 28} height={v * chartH}
          fill={i === bars.length - 1 ? "#e0533d" : "#4f8fd6"} opacity={0.85} />
      ))}
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="#2f9e62" strokeWidth={4}
        strokeLinejoin="round" />
      {pts.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={6} fill="#2f9e62" />)}
      <rect x={left + w - 110} y={top + 26} width={70} height={64} fill="#ffe27a"
        transform={`rotate(4 ${left + w - 75} ${top + 58})`} />
      <rect x={left + 30} y={top + h - 4} width={w - 60} height={14} rx={4} fill="#9aa3ad" />
      <rect x={left + 60} y={top + h - 12} width={44} height={10} rx={3} fill="#2b4d8c" />
      <rect x={left + 112} y={top + h - 12} width={44} height={10} rx={3} fill="#c0392b" />
    </g>
  );
};

const Clock: React.FC<{ x: number; t: number }> = ({ x, t }) => {
  const cy = 430, r = 64;
  // second hand ticks once per second with a short eased snap
  const sec = 37 + Math.floor(t) + smooth((t - Math.floor(t)) * 8);
  const min = 41 + sec / 60;
  const hr = 9 + min / 60;
  const hand = (deg: number, len: number, wdt: number, col: string) => {
    const a = (deg * Math.PI) / 180;
    return <line x1={x} y1={cy} x2={x + Math.sin(a) * len} y2={cy - Math.cos(a) * len}
      stroke={col} strokeWidth={wdt} strokeLinecap="round" />;
  };
  return (
    <g>
      <circle cx={x + 6} cy={cy + 8} r={r + 8} fill="#00000018" />
      <circle cx={x} cy={cy} r={r + 8} fill="#2e3440" />
      <circle cx={x} cy={cy} r={r} fill="#fdfdfb" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        const r0 = i % 3 === 0 ? r - 16 : r - 10;
        return <line key={i} x1={x + Math.sin(a) * r0} y1={cy - Math.cos(a) * r0}
          x2={x + Math.sin(a) * (r - 4)} y2={cy - Math.cos(a) * (r - 4)}
          stroke="#2e3440" strokeWidth={i % 3 === 0 ? 5 : 3} />;
      })}
      {hand(hr * 30, 34, 7, "#2e3440")}
      {hand(min * 6, 50, 5, "#2e3440")}
      {hand(sec * 6, 54, 2, "#d63a2f")}
      <circle cx={x} cy={cy} r={5} fill="#d63a2f" />
    </g>
  );
};

const WaterCooler: React.FC<{ x: number; t: number }> = ({ x, t }) => {
  const base = WALL_BASE;
  // deterministic bubbles: one burst every 1.6 s, each bubble rises for 0.9 s
  const bubbles = Array.from({ length: 5 }, (_, i) => {
    const t0 = 0.4 + i * 1.6 * 0.5 + (i % 2) * 0.35;
    const k = (t - t0) / 0.9;
    if (k < 0 || k > 1) return null;
    const bx = x - 14 + random(`bub-${i}`) * 28;
    return <circle key={i} cx={bx + Math.sin(k * 9) * 3} cy={base - 260 - k * 110} r={4 + 3 * random(`bubr-${i}`)}
      fill="#ffffff" opacity={0.7 * (1 - k)} />;
  });
  return (
    <g>
      <ellipse cx={x} cy={base} rx={70} ry={8} fill="#00000022" />
      <rect x={x - 55} y={base - 230} width={110} height={230} rx={8} fill="#eef0f2" stroke="#c9cdd2" strokeWidth={3} />
      <rect x={x - 40} y={base - 150} width={80} height={44} rx={6} fill="#d9dde1" />
      <rect x={x - 30} y={base - 186} width={12} height={20} rx={3} fill="#3c7fd1" />
      <rect x={x + 14} y={base - 186} width={12} height={20} rx={3} fill="#d14b3c" />
      <rect x={x - 46} y={base - 238} width={92} height={14} rx={4} fill="#c9cdd2" />
      {/* bottle */}
      <path d={`M ${x - 12} ${base - 238} L ${x - 12} ${base - 254} Q ${x - 62} ${base - 262} ${x - 62} ${base - 300}
        L ${x - 62} ${base - 380} Q ${x - 62} ${base - 400} ${x - 40} ${base - 402} L ${x + 40} ${base - 402}
        Q ${x + 62} ${base - 400} ${x + 62} ${base - 380} L ${x + 62} ${base - 300}
        Q ${x + 62} ${base - 262} ${x + 12} ${base - 254} L ${x + 12} ${base - 238} Z`}
        fill="#7fb8e8" opacity={0.75} />
      <rect x={x - 58} y={base - 400} width={116} height={30} rx={10} fill="#a9d1f2" opacity={0.6} />
      <path d={`M ${x - 40} ${base - 370} L ${x - 40} ${base - 290}`} stroke="#ffffff88" strokeWidth={8} strokeLinecap="round" />
      {bubbles}
      {/* cup holder */}
      <rect x={x + 58} y={base - 220} width={22} height={70} rx={4} fill="#e2e5e8" stroke="#c9cdd2" strokeWidth={2} />
    </g>
  );
};

const Poster: React.FC<{ x: number }> = ({ x }) => (
  <g>
    <rect x={x - 110} y={560} width={220} height={290} fill="#26323f" />
    <rect x={x - 96} y={574} width={192} height={262} fill="#f1c84b" />
    <circle cx={x} cy={680} r={56} fill="#26323f" />
    <rect x={x - 70} y={770} width={140} height={14} fill="#26323f" />
    <rect x={x - 50} y={796} width={100} height={10} fill="#26323f" />
  </g>
);

const Door: React.FC<{ x: number }> = ({ x }) => (
  <g>
    <rect x={x - 130} y={WALL_BASE - 620} width={260} height={620} fill="#d9d2c4" />
    <rect x={x - 112} y={WALL_BASE - 604} width={224} height={604} fill="#b88c5f" />
    <rect x={x - 80} y={WALL_BASE - 560} width={70} height={240} fill="#c99b6b" />
    <circle cx={x + 80} cy={WALL_BASE - 300} r={10} fill="#d9d9d9" />
  </g>
);

// ---- desk layer -------------------------------------------------------------

const Desk: React.FC<{ x: number; seed: string; t: number }> = ({ x, seed, t }) => {
  const b = DESK_BASE;
  const top = b - 250;
  const lines = Array.from({ length: 7 }, (_, i) => ({
    w: 40 + random(`${seed}-l-${i}`) * 110,
    ind: Math.floor(random(`${seed}-i-${i}`) * 3) * 14,
    c: ["#7ec8a3", "#f0b35a", "#8fb6f0", "#e6e6e6"][Math.floor(random(`${seed}-c-${i}`) * 4)],
  }));
  const hasMug = deskHasMug(seed);
  const cursorOn = Math.floor(t * 2) % 2 === 0;
  return (
    <g>
      <ellipse cx={x} cy={b + 2} rx={230} ry={14} fill="#00000020" />
      {/* chair tucked at the side */}
      <g>
        <rect x={x - 262} y={b - 330} width={74} height={150} rx={18} fill="#2f3542" />
        <rect x={x - 270} y={b - 190} width={110} height={26} rx={10} fill="#2f3542" />
        <rect x={x - 222} y={b - 166} width={12} height={120} fill="#59606c" />
        <path d={`M ${x - 290} ${b - 6} L ${x - 140} ${b - 6} L ${x - 214} ${b - 48} Z`} fill="#3d434e" />
        <circle cx={x - 286} cy={b - 4} r={7} fill="#1d1f24" />
        <circle cx={x - 144} cy={b - 4} r={7} fill="#1d1f24" />
      </g>
      {/* legs + drawer */}
      <rect x={x - 182} y={top} width={14} height={250} fill="#8d939b" />
      <rect x={x + 70} y={top + 14} width={110} height={210} rx={4} fill="#b6bdc5" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={x + 76} y={top + 22 + i * 68} width={98} height={60} rx={3} fill="#c4cad1" />
          <rect x={x + 108} y={top + 46 + i * 68} width={34} height={6} rx={3} fill="#878e97" />
        </g>
      ))}
      <rect x={x - 196} y={top - 18} width={392} height={22} rx={4} fill="#c9a77c" />
      <rect x={x - 196} y={top + 2} width={392} height={5} fill="#a8865d" />
      {/* monitor */}
      <rect x={x - 42} y={top - 70} width={16} height={54} fill="#3a3f47" />
      <rect x={x - 80} y={top - 24} width={92} height={8} rx={3} fill="#3a3f47" />
      <rect x={x - 150} y={top - 220} width={230} height={152} rx={10} fill="#22252b" />
      <rect x={x - 140} y={top - 210} width={210} height={132} rx={4} fill="#1d2a3a" />
      {lines.map((l, i) => (
        <rect key={i} x={x - 128 + l.ind} y={top - 198 + i * 17} width={l.w} height={8} rx={3} fill={l.c} opacity={0.85} />
      ))}
      {cursorOn && <rect x={x - 128 + lines[6].ind + lines[6].w + 6} y={top - 198 + 6 * 17} width={6} height={10} fill="#ffffff" />}
      <rect x={x - 140} y={top - 210} width={210} height={132} rx={4} fill="url(#screenGlare)" />
      {/* keyboard, papers, mug */}
      <rect x={x - 140} y={top - 26} width={130} height={8} rx={3} fill="#e4e6ea" />
      <rect x={x + 40} y={top - 24} width={80} height={6} fill="#f6f4ee" transform={`rotate(-3 ${x + 80} ${top - 21})`} />
      {hasMug && (
        <g>
          <rect x={x + 130} y={top - 56} width={36} height={40} rx={5} fill={random(`${seed}-mc`) > 0.5 ? "#e0533d" : "#3c7fd1"} />
          <path d={`M ${x + 166} ${top - 48} q 16 4 0 20`} stroke="#8b8f96" strokeWidth={5} fill="none" />
        </g>
      )}
    </g>
  );
};

const Plant: React.FC<{ x: number; t: number; seed: string }> = ({ x, t, seed }) => {
  const b = DESK_BASE;
  const leaves = Array.from({ length: 13 }, (_, i) => {
    const a = -70 + (i / 12) * 140 + (random(`${seed}-a-${i}`) - 0.5) * 14;
    const len = 150 + random(`${seed}-len-${i}`) * 140 - Math.abs(a) * 0.6;
    const sway = Math.sin(t * 1.3 + i) * 1.5; // a breath of air-con
    return { a: a + sway, len, shade: random(`${seed}-s-${i}`) };
  });
  return (
    <g>
      <ellipse cx={x} cy={b + 2} rx={90} ry={10} fill="#00000022" />
      {leaves.map((l, i) => (
        <g key={i} transform={`translate(${x} ${b - 110}) rotate(${l.a})`}>
          <path d={`M 0 0 Q ${-l.len * 0.18} ${-l.len * 0.55} 0 ${-l.len} Q ${l.len * 0.18} ${-l.len * 0.55} 0 0 Z`}
            fill={l.shade > 0.5 ? "#3f8f4e" : "#2e7a40"} />
          <line x1={0} y1={0} x2={0} y2={-l.len * 0.95} stroke="#256235" strokeWidth={2} />
        </g>
      ))}
      <path d={`M ${x - 62} ${b - 120} L ${x + 62} ${b - 120} L ${x + 48} ${b} L ${x - 48} ${b} Z`} fill="#c8643f" />
      <rect x={x - 68} y={b - 128} width={136} height={20} rx={4} fill="#b5552f" />
    </g>
  );
};

// ---- floor + ceiling ----------------------------------------------------------

const Floor: React.FC<{ camX: number }> = ({ camX }) => {
  const fBottom = depthFactor(1920);
  const seams = [];
  const tile = 220;
  const first = Math.floor((camX - 1200) / tile) * tile;
  for (let X = first; X < camX + 1200; X += tile) {
    seams.push(
      <line key={X} x1={sx(X, camX, F_WALL)} y1={WALL_BASE} x2={sx(X, camX, fBottom)} y2={1920}
        stroke="#00000016" strokeWidth={2} />,
    );
  }
  const rows = [0.8, 0.86, 0.93, 1.0, 1.09, 1.2, 1.33].map((f) => HORIZON + f * (GROUND_Y - HORIZON));
  return (
    <g>
      <rect x={0} y={WALL_BASE} width={WIDTH} height={1920 - WALL_BASE} fill="url(#floorGrad)" />
      {rows.map((y) => <line key={y} x1={0} x2={WIDTH} y1={y} y2={y} stroke="#00000012" strokeWidth={2} />)}
      {seams}
    </g>
  );
};

// ---- layers (exported separately so the hologram can treat each one) --------

export const OfficeDefs: React.FC = () => (
  <defs>
    <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#f1ece3" />
      <stop offset="1" stopColor="#e2dbcf" />
    </linearGradient>
    <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#8f989e" />
      <stop offset="1" stopColor="#b5bcc0" />
    </linearGradient>
    <linearGradient id="ceilGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#f7f6f2" />
      <stop offset="1" stopColor="#e7e4dd" />
    </linearGradient>
    <linearGradient id="screenGlare" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#ffffff" stopOpacity={0.14} />
      <stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
    </linearGradient>
    <filter id="farBlur"><feGaussianBlur stdDeviation={1.4} /></filter>
    <filter id="midBlur"><feGaussianBlur stdDeviation={0.7} /></filter>
  </defs>
);

/** Back wall and everything on it. `bare` drops the solid wall/ceiling fills. */
type Wrap = (key: string, screenX: number, node: React.ReactNode) => React.ReactNode;

export const WALL_ITEMS: { key: string; kind: string; wx: number; seed?: string; camOffset?: number }[] = [
  { key: "window-a", kind: "window", wx: -360, seed: "a" },
  { key: "clock", kind: "clock", wx: 380 },
  { key: "whiteboard", kind: "whiteboard", wx: 1000 },
  { key: "cooler", kind: "cooler", wx: 1640 },
  { key: "window-b", kind: "window", wx: 2260, seed: "b", camOffset: 900 },
  { key: "poster", kind: "poster", wx: 2900 },
  { key: "door", kind: "door", wx: 3420 },
];
export const DESK_ITEMS: { key: string; kind: "desk" | "plant"; wx: number; seed: string }[] = [
  { key: "d1", kind: "desk", wx: -60, seed: "d1" },
  { key: "d2", kind: "desk", wx: 820, seed: "d2" },
  { key: "p1", kind: "plant", wx: 1330, seed: "p1" },
  { key: "d3", kind: "desk", wx: 1860, seed: "d3" },
  { key: "d4", kind: "desk", wx: 2760, seed: "d4" },
  { key: "p2", kind: "plant", wx: 3260, seed: "p2" },
];
// geometry other styles overlay onto (screen-space, relative to the item's x)
export const WINDOW_GEOM = { w: 430, top: 330, h: 640 };
export const DESK_TOP_Y = DESK_BASE - 250;
export const MONITOR = { dx: -140, y: DESK_TOP_Y - 210, w: 210, h: 132 };
export const MUG = { dx: 130, y: DESK_TOP_Y - 56, w: 36, h: 40 };
export const deskHasMug = (seed: string) => random(`${seed}-mug`) > 0.4;
export const wallX = (wx: number, camX: number) => sx(wx, camX, F_WALL);
export const deskX = (wx: number, camX: number) => sx(wx, camX, F_DESK);

export const renderWallItem = (it: (typeof WALL_ITEMS)[number], x: number, camX: number, t: number) =>
  it.kind === "window" ? <Window x={x} camX={camX + (it.camOffset ?? 0)} seed={it.seed!} />
  : it.kind === "clock" ? <Clock x={x} t={t} />
  : it.kind === "whiteboard" ? <Whiteboard x={x} />
  : it.kind === "cooler" ? <WaterCooler x={x} t={t} />
  : it.kind === "poster" ? <Poster x={x} />
  : <Door x={x} />;
export const renderDeskItem = (it: (typeof DESK_ITEMS)[number], x: number, t: number) =>
  it.kind === "desk" ? <Desk x={x} seed={it.seed} t={t} /> : <Plant x={x} t={t} seed={it.seed} />;

export const WallLayer: React.FC<{ camX: number; t: number; bare?: boolean; wrap?: Wrap }> = ({ camX, t, bare, wrap }) => {
  const w = (wx: number) => sx(wx, camX, F_WALL);
  const ceilingNear = 1.3;
  const lights = [];
  for (let X = Math.floor((camX - 1600) / 700) * 700; X < camX + 1600; X += 700) {
    lights.push(<rect key={`f${X}`} x={w(X) - 120} y={182} width={240} height={14} rx={4} fill="#fffef6" />);
    if (!bare)
      lights.push(<rect key={`n${X}`} x={sx(X + 350, camX, ceilingNear) - 170} y={36} width={340} height={26} rx={6} fill="#fffef4" />);
  }
  const panels = [];
  for (let X = Math.floor((camX - 1600) / 520) * 520; X < camX + 1600; X += 520) {
    panels.push(<line key={X} x1={w(X)} x2={w(X)} y1={200} y2={WALL_BASE - 16}
      stroke={bare ? "#ffffff30" : "#00000009"} strokeWidth={3} />);
  }
  return (
    <g>
      {!bare && <rect x={0} y={0} width={WIDTH} height={WALL_BASE} fill="url(#wallGrad)" />}
      {panels}
      {!bare && <rect x={0} y={0} width={WIDTH} height={200} fill="url(#ceilGrad)" />}
      <rect x={0} y={196} width={WIDTH} height={8} fill="#d8d2c6" />
      {lights}
      {WALL_ITEMS.map((it) => {
        const x = w(it.wx);
        if (x < -400 || x > WIDTH + 400) return null;
        const node = renderWallItem(it, x, camX, t);
        return <React.Fragment key={it.key}>{wrap ? wrap(it.key, x, node) : node}</React.Fragment>;
      })}
      <rect x={0} y={WALL_BASE - 18} width={WIDTH} height={18} fill="#cfc7b8" />
    </g>
  );
};

export const DeskLayer: React.FC<{ camX: number; t: number; wrap?: Wrap }> = ({ camX, t, wrap }) => (
  <g>
    {DESK_ITEMS.map((it) => {
      const x = deskX(it.wx, camX);
      if (x < -400 || x > WIDTH + 400) return null;
      const node = renderDeskItem(it, x, t);
      return <React.Fragment key={it.key}>{wrap ? wrap(it.key, x, node) : node}</React.Fragment>;
    })}
  </g>
);

export const Office: React.FC<{ camX: number; t: number }> = ({ camX, t }) => (
  <g>
    <OfficeDefs />
    <g filter="url(#farBlur)">
      <WallLayer camX={camX} t={t} />
    </g>
    <Floor camX={camX} />
    <g filter="url(#midBlur)">
      <DeskLayer camX={camX} t={t} />
    </g>
  </g>
);

export { sx, F_WALL, F_DESK, WALL_BASE };
