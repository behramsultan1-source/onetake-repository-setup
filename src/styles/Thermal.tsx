import React from "react";
import { AbsoluteFill, random } from "remotion";
import {
  DESK_ITEMS, DeskLayer, MONITOR, MUG, OfficeDefs, WALL_ITEMS, WINDOW_GEOM, WallLayer,
  deskHasMug, deskX, wallX,
} from "../Office";
import { Worker, WorkerLook } from "../Worker";
import { FlyingSheet } from "../Sheet";
import {
  GROUND_Y, HEIGHT, SLIP_T, TOE_X, WIDTH, headCentre, poseAt, recentStrikes,
} from "../walk";
import { camXAt, grayHex as g, useWalkScene } from "./common";

// Everything is first drawn as HEAT (grey = temperature, 0 = 10 °C, 1 = 37.5 °C),
// then blurred, given sensor noise and mapped through an ironbow LUT.
const T_MIN = 10;
const T_MAX = 37.5;
const heat = (celsius: number) => (celsius - T_MIN) / (T_MAX - T_MIN);

const IRONBOW: [number, [number, number, number]][] = [
  [0.0, [0, 0, 0]],
  [0.14, [0.1, 0.0, 0.3]],
  [0.32, [0.42, 0.0, 0.56]],
  [0.5, [0.8, 0.07, 0.36]],
  [0.64, [0.95, 0.33, 0.06]],
  [0.8, [1.0, 0.68, 0.0]],
  [0.92, [1.0, 0.92, 0.35]],
  [1.0, [1.0, 1.0, 0.95]],
];
const ironbow = (v: number) => {
  for (let i = 1; i < IRONBOW.length; i++) {
    const [p1, c1] = IRONBOW[i];
    const [p0, c0] = IRONBOW[i - 1];
    if (v <= p1) {
      const k = (v - p0) / (p1 - p0);
      return c0.map((c, j) => c + (c1[j] - c) * k) as [number, number, number];
    }
  }
  return IRONBOW[IRONBOW.length - 1][1];
};
const LUT = Array.from({ length: 33 }, (_, i) => ironbow(i / 32));
const table = (ch: number) => LUT.map((c) => c[ch].toFixed(3)).join(" ");
const cssIron = (v: number) => {
  const [r, gg, b] = ironbow(v);
  return `rgb(${Math.round(r * 255)},${Math.round(gg * 255)},${Math.round(b * 255)})`;
};

// the worker as a heat map: skin hottest, clothes insulate, shoes coldest
const HEAT_LOOK: WorkerLook = {
  palette: {
    skin: g(heat(36.8)), skinShade: g(heat(35.8)), hair: g(heat(30.5)), eye: g(heat(36)),
    earLine: g(heat(35)), mouth: g(heat(37)),
    shirt: g(heat(31.5)), shirtShade: g(heat(30.5)), shirtFar: g(heat(29.5)),
    armEdge: g(heat(30)), armEdgeFar: g(heat(29)), cuff: g(heat(32)), cuffFar: g(heat(31)),
    collar: g(heat(33)), tie: g(heat(30.8)), tieShade: g(heat(31.5)), tieHi: "#00000000",
    pants: g(heat(27.5)), pantsFar: g(heat(26.5)), crease: "#00000000", belt: g(heat(27)), buckle: g(heat(24)),
    shoe: g(heat(22)), shoeFar: g(heat(21)), shoeLine: g(heat(22)), sole: g(heat(20.5)),
    paper: g(heat(25.5)), paperAlt: g(heat(25)), paperEdge: g(heat(24.5)), ink: g(heat(25.5)),
  },
};

const Steam: React.FC<{ x: number; y: number; t: number; seed: string }> = ({ x, y, t, seed }) => (
  <g filter="url(#steamBlur)">
    {[0, 1, 2].map((i) => {
      const ph = random(`${seed}-st-${i}`) * 6;
      const pts = Array.from({ length: 14 }, (_, j) => {
        const k = j / 13;
        const yy = y - k * 150;
        const xx = x + (i - 1) * 9 + Math.sin(k * 6 - t * 3.2 + ph) * 12 * k + k * 18;
        return `${xx.toFixed(1)},${yy.toFixed(1)}`;
      });
      return <polyline key={i} points={pts.join(" ")} fill="none" stroke={g(heat(33))}
        strokeWidth={9 - i * 2} strokeLinecap="round" opacity={0.55} />;
    })}
  </g>
);

export const ThermalWalk: React.FC = () => {
  const { frame, t, camX, pose, world, zoom } = useWalkScene();
  const wallItems = WALL_ITEMS.map((it) => ({ ...it, x: wallX(it.wx, camX) })).filter((i) => i.x > -400 && i.x < WIDTH + 400);
  const desks = DESK_ITEMS.filter((d) => d.kind === "desk").map((d) => ({ ...d, x: deskX(d.wx, camX) }))
    .filter((d) => d.x > -400 && d.x < WIDTH + 400);
  // the slipped sheet loses the worker's warmth
  const sheetHeat = heat(25.5 - 8 * Math.min(1, Math.max(0, t - SLIP_T) / 1.6));
  // crosshair tracks the head with a little lag, like a tracking box
  const target = headCentre(poseAt(Math.max(0, t - 0.06)));
  const tx = target.x + 14 - camX + WIDTH / 2;
  const ty = target.y;
  const zx = (x: number) => 540 + (x - 540) * zoom;
  const zy = (y: number) => 1250 + (y - 1250) * zoom;
  const recOn = Math.floor(t * 2) % 2 === 0;
  const secs = 41 * 60 + 7 + Math.floor(t);
  const stamp = `2026-11-30  22:${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}.${String(Math.floor((t % 1) * 100)).padStart(2, "0")}`;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <OfficeDefs />
        <defs>
          <filter id="roomTemp" colorInterpolationFilters="sRGB">
            {/* furniture sits near room temperature; its paint colours barely matter */}
            <feColorMatrix type="matrix" values="0.05 0.08 0.02 0 0.27  0.05 0.08 0.02 0 0.27  0.05 0.08 0.02 0 0.27  0 0 0 1 0" />
          </filter>
          <filter id="flatHeat" colorInterpolationFilters="sRGB">
            <feFlood floodColor={g(sheetHeat)} />
            <feComposite in2="SourceAlpha" operator="in" />
          </filter>
          <filter id="halo" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="26" />
          </filter>
          <filter id="steamBlur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <filter id="ironbow" filterUnits="userSpaceOnUse" x={0} y={0} width={WIDTH} height={HEIGHT} colorInterpolationFilters="sRGB">
            <feColorMatrix in="SourceGraphic" type="matrix"
              values="0.33 0.34 0.33 0 0  0.33 0.34 0.33 0 0  0.33 0.34 0.33 0 0  0 0 0 0 1" result="h" />
            <feGaussianBlur in="h" stdDeviation="2.2" result="hb" />
            {/* sensor noise: new pattern every frame (seeded by frame => deterministic) */}
            <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed={frame + 7} result="n" />
            <feColorMatrix in="n" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="ng" />
            <feComposite in="hb" in2="ng" operator="arithmetic" k2="1" k3="0.07" k4="-0.035" result="noisy" />
            <feComponentTransfer in="noisy">
              <feFuncR type="table" tableValues={table(0)} />
              <feFuncG type="table" tableValues={table(1)} />
              <feFuncB type="table" tableValues={table(2)} />
            </feComponentTransfer>
          </filter>
        </defs>

        {/* ---------------- heat scene ---------------- */}
        <g filter="url(#ironbow)">
          <rect width={WIDTH} height={HEIGHT} fill={g(heat(18))} />
          <g transform={`translate(540 1250) scale(${zoom}) translate(-540 -1250)`}>
            {/* warm air pools under the ceiling */}
            <defs>
              <linearGradient id="strat" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={g(heat(22.5))} />
                <stop offset="1" stopColor={g(heat(18.5))} />
              </linearGradient>
              <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={g(heat(9))} />
                <stop offset="1" stopColor={g(heat(12.5))} />
              </linearGradient>
            </defs>
            <rect width={WIDTH} height={1300} fill="url(#strat)" />
            <g filter="url(#roomTemp)"><WallLayer camX={camX} t={t} bare /></g>
            {/* cold windows, warm light fittings, cold water bottle */}
            {wallItems.map((it) => {
              if (it.kind === "window") {
                const { w, top, h } = WINDOW_GEOM;
                return (
                  <g key={it.key}>
                    <rect x={it.x - w / 2 - 14} y={top - 14} width={w + 28} height={h + 28} fill={g(heat(15))} />
                    <rect x={it.x - w / 2} y={top} width={w} height={h} fill="url(#glass)" />
                    <rect x={it.x - 6} y={top} width={12} height={h} fill={g(heat(14))} />
                  </g>
                );
              }
              if (it.kind === "cooler")
                return <ellipse key={it.key} cx={it.x} cy={1300 - 330} rx={60} ry={75} fill={g(heat(12))} />;
              if (it.kind === "clock") return <circle key={it.key} cx={it.x} cy={430} r={20} fill={g(heat(24))} />;
              return null;
            })}
            {Array.from({ length: 5 }, (_, i) => {
              const X = Math.floor((camX - 1600) / 700) * 700 + i * 700;
              const x = wallX(X, camX);
              return <rect key={i} x={x - 120} y={178} width={240} height={20} rx={6} fill={g(heat(34))} />;
            })}
            {/* floor + residual warm footprints */}
            <rect x={0} y={1300} width={WIDTH} height={HEIGHT - 1300} fill={g(heat(17.5))} />
            <g transform={world}>
              {[0, 0.5].flatMap((off) =>
                recentStrikes(t, off, 5).map((s, j) => {
                  const warmth = Math.exp(-s.since / 1.4);
                  if (s.since < 0 || warmth < 0.03) return null;
                  return <ellipse key={`${off}-${j}`} cx={s.x + TOE_X / 2 - 6} cy={GROUND_Y - 2} rx={62} ry={8}
                    fill={g(heat(17.5 + 8 * warmth))} />;
                }),
              )}
            </g>
            <g filter="url(#roomTemp)"><DeskLayer camX={camX} t={t} /></g>
            {/* electronics run warm; coffee is hot */}
            {desks.map((d) => (
              <g key={d.key}>
                <rect x={d.x + MONITOR.dx} y={MONITOR.y} width={MONITOR.w} height={MONITOR.h} rx={6} fill={g(heat(29))} />
                <rect x={d.x + MONITOR.dx + 40} y={MONITOR.y + MONITOR.h + 10} width={130} height={18} fill={g(heat(26))} />
                <rect x={d.x + 76} y={1170 + 22} width={98} height={60} fill={g(heat(23))} />
                {deskHasMug(d.seed) && (
                  <g>
                    <rect x={d.x + MUG.dx} y={MUG.y} width={MUG.w} height={MUG.h} rx={5} fill={g(heat(36))} />
                    <path d={`M ${d.x + MUG.dx + MUG.w} ${MUG.y + 8} q 16 4 0 20`} stroke={g(heat(33))} strokeWidth={6} fill="none" />
                    <Steam x={d.x + MUG.dx + MUG.w / 2} y={MUG.y - 4} t={t} seed={d.seed} />
                  </g>
                )}
              </g>
            ))}
            {/* worker: body heat bleeds into the air around him */}
            <g filter="url(#halo)" opacity={0.6}>
              <g transform={world}><Worker pose={pose} t={t} shadow={false} look={HEAT_LOOK} /></g>
            </g>
            <g transform={world}>
              <Worker pose={pose} t={t} shadow={false} look={HEAT_LOOK} />
            </g>
            <g filter="url(#flatHeat)">
              <g transform={world}><FlyingSheet t={t} /></g>
            </g>
          </g>
        </g>

        {/* ---------------- HUD (not part of the heat image) ---------------- */}
        <g fontFamily="'DejaVu Sans Mono',monospace" fill="#fff" stroke="none">
          {/* frame corners */}
          {[[40, 40, 1, 1], [1040, 40, -1, 1], [40, 1880, 1, -1], [1040, 1880, -1, -1]].map(([x, y, sx, sy], i) => (
            <path key={i} d={`M ${x} ${y + sy * 60} V ${y} H ${x + sx * 60}`} stroke="#fff" strokeWidth={3} fill="none" opacity={0.85} />
          ))}
          <circle cx={78} cy={92} r={11} fill="#ff2a2a" opacity={recOn ? 1 : 0.15} />
          <text x={100} y={101} fontSize={28} letterSpacing={2}>REC</text>
          <text x={1012} y={101} fontSize={22} textAnchor="end" opacity={0.85}>IRONBOW · ε 0.98</text>
          <text x={70} y={1850} fontSize={24} letterSpacing={1}>{stamp}</text>
          <text x={1012} y={1850} fontSize={22} textAnchor="end" opacity={0.85}>LWIR 8–14 µm</text>

          {/* temperature scale bar */}
          <defs>
            <linearGradient id="ironbar" x1="0" y1="1" x2="0" y2="0">
              {LUT.filter((_, i) => i % 4 === 0).map((c, i, arr) => (
                <stop key={i} offset={i / (arr.length - 1)} stopColor={cssIron(i / (arr.length - 1))} />
              ))}
            </linearGradient>
          </defs>
          <rect x={980} y={520} width={26} height={720} fill="url(#ironbar)" stroke="#fff" strokeWidth={2} />
          {[10, 15, 20, 25, 30, 35, 37.5].map((c) => {
            const y = 1240 - ((c - T_MIN) / (T_MAX - T_MIN)) * 720;
            return (
              <g key={c}>
                <line x1={968} x2={980} y1={y} y2={y} stroke="#fff" strokeWidth={2} />
                <text x={962} y={y + 7} fontSize={20} textAnchor="end">{c.toFixed(1)}</text>
              </g>
            );
          })}
          <text x={993} y={500} fontSize={20} textAnchor="middle">°C</text>

          {/* crosshair on the head */}
          <g transform={`translate(${zx(tx)} ${zy(ty)})`}>
            <circle r={46} fill="none" stroke="#fff" strokeWidth={2.5} strokeDasharray="56 16" />
            {[0, 90, 180, 270].map((a) => (
              <line key={a} x1={0} y1={-60} x2={0} y2={-30} stroke="#fff" strokeWidth={3} transform={`rotate(${a})`} />
            ))}
            <circle r={3} fill="#fff" />
            <line x1={46} y1={-46} x2={96} y2={-96} stroke="#fff" strokeWidth={2} />
            <rect x={96} y={-132} width={170} height={50} fill="#000" opacity={0.55} />
            <text x={110} y={-96} fontSize={34} fontWeight={700}>36.8°C</text>
          </g>
          <text x={70} y={1810} fontSize={20} opacity={0.85}>SPOT 36.8°C · MAX 36.8°C · MIN 9.1°C</text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

export { camXAt };
