import React from "react";
import { random } from "remotion";
import { Flame, clamp } from "./defs";

export type BoilerProps = {
  t: number;
  mood: number; // -1 … 1, drawn as a glowing face on the display
  shake?: number;
  dirt?: number;
  shine?: number;
  flame?: number;
  code?: string;
  alarm?: boolean;
  leak?: boolean;
  seed?: string;
};

const BW = 380, TOP = -640, BOT = -95;

/** Realistic wall-hung gas boiler; its "face" lives on the glass display. Origin: bottom centre of the pipes. */
export const RealBoiler: React.FC<BoilerProps> = ({ t, mood, shake = 0, dirt = 0, shine = 0, flame = 1, code = "60°C", alarm = false, leak = false, seed = "b" }) => {
  const f = Math.floor(t * 60);
  const sx = shake ? (random(`${seed}-x-${f}`) - 0.5) * 2 * shake : 0;
  const sy = shake ? (random(`${seed}-y-${f}`) - 0.5) * 1.2 * shake : 0;
  const m = clamp(mood, -1, 1);
  const bad = m < -0.3 || alarm;
  const faceCol = bad ? "#ff5a4f" : "#6ff7ff";
  const blinkPh = (t + 0.4) % 3.3;
  const blink = blinkPh < 0.11 ? 0.1 : 1;
  const blinkOn = !alarm || Math.floor(t * 4) % 2 === 0;
  const clip = `casing-${seed}`;
  const scr = { x: -145, y: -560, w: 290, h: 255 };
  const ex = 62, ey = -462;
  const look = Math.sin(t * 0.8) * 7;

  const eye = (s: number) => {
    const cx = s * ex + look;
    if (m > 0.45) return <path d={`M ${cx - 30} ${ey + 10} Q ${cx} ${ey - 30} ${cx + 30} ${ey + 10}`} stroke={faceCol} strokeWidth={13} fill="none" strokeLinecap="round" />;
    const tilt = m < -0.3 ? s * 16 * -m : 0;
    return (
      <g transform={`rotate(${tilt} ${cx} ${ey})`}>
        <rect x={cx - 22} y={ey - 32 * blink} width={44} height={64 * blink} rx={20 * blink + 2} fill={faceCol} />
        {m < -0.3 && <rect x={cx - 34} y={ey - 52} width={68} height={12} rx={6} fill={faceCol} />}
      </g>
    );
  };

  return (
    <g>
      {/* soft contact shadow on the wall */}
      <rect x={-BW / 2 + 22} y={TOP + 40} width={BW} height={BOT - TOP + 20} rx={40} fill="#000" opacity={0.5} filter="url(#blur24)" />
      <g transform={`translate(${sx} ${sy})`}>
        {/* pipes + valves */}
        {[-112, -40, 40, 112].map((x, i) => {
          const mat = i === 1 || i === 2 ? "copper" : "chrome";
          return (
            <g key={i}>
              <rect x={x - 15} y={BOT - 10} width={30} height={-BOT + 10} fill={`url(#${mat}V)`} />
              <rect x={x - 22} y={-58} width={44} height={28} rx={5} fill="url(#brassV)" />
              <rect x={x - 26} y={-50} width={52} height={12} rx={3} fill="url(#brassV)" opacity={0.9} />
              <rect x={x - 6} y={-78} width={12} height={22} fill="url(#steelV)" />
              <rect x={x - 30} y={-90} width={60} height={14} rx={7} fill={i % 2 ? "#d8322b" : "#2a6fd8"} />
              <rect x={x - 30} y={-90} width={60} height={5} rx={2.5} fill="#fff" opacity={0.35} />
            </g>
          );
        })}
        {leak && [0, 1, 2].map((i) => {
          const ph = (t * 1.3 + i / 3) % 1;
          return <ellipse key={i} cx={-40 + (i - 1) * 6} cy={-30 + ph * 220} rx={5} ry={7 + ph * 3} fill="url(#bubbleG)" opacity={(1 - ph) * 0.9} />;
        })}

        {/* casing */}
        <clipPath id={clip}><rect x={-BW / 2} y={TOP} width={BW} height={BOT - TOP} rx={34} /></clipPath>
        <defs>
          <linearGradient id={`enamel-${seed}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#c9d1db" />
            <stop offset="0.06" stopColor="#f4f6f9" />
            <stop offset="0.45" stopColor="#ffffff" />
            <stop offset="0.9" stopColor="#dfe5ec" />
            <stop offset="1" stopColor="#a7b2bf" />
          </linearGradient>
          <linearGradient id={`enamelV-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
            <stop offset="0.1" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.85" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.22" />
          </linearGradient>
          <linearGradient id={`screen-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1b2633" />
            <stop offset="1" stopColor="#04070b" />
          </linearGradient>
          <pattern id={`scan-${seed}`} width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="4" height="2" fill="#000" opacity="0.28" />
          </pattern>
        </defs>
        <rect x={-BW / 2} y={TOP} width={BW} height={BOT - TOP} rx={34} fill={`url(#enamel-${seed})`} />
        <g clipPath={`url(#${clip})`}>
          <rect x={-BW / 2} y={TOP} width={BW} height={BOT - TOP} fill={`url(#enamelV-${seed})`} />
          {/* top vent grille */}
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x={-120 + i * 30} y={TOP + 22} width={14} height={34} rx={7} fill="#2a3038" opacity={0.75} />
          ))}
          {/* grime */}
          {dirt > 0.01 && (
            <g opacity={dirt}>
              <rect x={-BW / 2} y={TOP} width={BW} height={BOT - TOP} filter="url(#grimeTex)" />
              {[-130, -60, 95, 150].map((x, i) => (
                <path key={i} d={`M ${x} ${TOP + 56} q ${4 - i * 2} 60 ${-3 + i} ${110 + i * 45}`} stroke="#7a3510" strokeWidth={9 - i} strokeLinecap="round" fill="none" opacity={0.75} filter="url(#blur2)" />
              ))}
            </g>
          )}
          {/* sweeping specular highlight */}
          {shine > 0.01 && (() => {
            const ph = ((t * 0.45) % 1.4) - 0.2;
            const x = -BW / 2 - 200 + ph * (BW + 400);
            return <rect x={x} y={TOP - 100} width={110} height={900} fill="url(#sweep)" opacity={shine * 0.9} transform={`rotate(20 ${x} ${TOP})`} />;
          })()}
        </g>
        <rect x={-BW / 2 + 5} y={TOP + 5} width={BW - 10} height={BOT - TOP - 10} rx={30} fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={2.5} />
        <rect x={-BW / 2} y={TOP} width={BW} height={BOT - TOP} rx={34} fill="none" stroke="#7d8896" strokeWidth={2.5} />

        {/* display (glass) with glowing face */}
        <rect x={scr.x - 8} y={scr.y - 8} width={scr.w + 16} height={scr.h + 16} rx={30} fill="#aeb8c4" />
        <rect x={scr.x} y={scr.y} width={scr.w} height={scr.h} rx={24} fill={`url(#screen-${seed})`} />
        <g filter="url(#glow)" opacity={blinkOn ? 1 : 0.25}>
          {eye(-1)}
          {eye(1)}
          <path d={`M ${-52 + look} -372 Q ${look} ${-372 + m * 46} ${52 + look} -372`} stroke={faceCol} strokeWidth={12} fill="none" strokeLinecap="round" />
        </g>
        <text x={0} y={-322} textAnchor="middle" fontFamily="'DejaVu Sans Mono',monospace" fontWeight={700} fontSize={30} fill={faceCol} opacity={0.85}>{code}</text>
        <rect x={scr.x} y={scr.y} width={scr.w} height={scr.h} rx={24} fill={`url(#scan-${seed})`} />
        <path d={`M ${scr.x + 10} ${scr.y + 10} H ${scr.x + scr.w * 0.7} L ${scr.x + scr.w * 0.35} ${scr.y + scr.h - 10} H ${scr.x + 10} Z`} fill="#fff" opacity={0.07} />
        <rect x={scr.x + 14} y={scr.y + 6} width={scr.w - 28} height={5} rx={2.5} fill="#fff" opacity={0.25} />

        {/* control strip */}
        <rect x={-BW / 2 + 22} y={-262} width={BW - 44} height={128} rx={22} fill="url(#steelH)" />
        <rect x={-BW / 2 + 26} y={-258} width={BW - 52} height={120} rx={19} fill="#262c33" />
        {/* flame viewing port */}
        <circle cx={-105} cy={-198} r={44} fill="url(#chromeR)" />
        <circle cx={-105} cy={-198} r={34} fill="#120b08" />
        <clipPath id={`port-${seed}`}><circle cx={-105} cy={-198} r={34} /></clipPath>
        <g clipPath={`url(#port-${seed})`}>
          {flame > 0.01 && [-120, -105, -90].map((x, i) => <Flame key={i} x={x} y={-170} h={40 * flame} w={9} t={t} k={i} />)}
        </g>
        <ellipse cx={-115} cy={-214} rx={14} ry={7} fill="#fff" opacity={0.35} />
        {/* power LED */}
        <circle cx={-30} cy={-198} r={10} fill={bad ? (blinkOn ? "#ff3b30" : "#5a1410") : "#36ff8a"} filter="url(#glow)" />
        {/* knobs */}
        {[45, 120].map((x, i) => (
          <g key={i} transform={`translate(${x} -198) rotate(${(i ? -40 : 30) + Math.sin(t * 0.7 + i) * 6})`}>
            <circle r={36} fill="#111" opacity={0.5} filter="url(#blur4)" cy={6} />
            <circle r={33} fill="url(#chromeR)" />
            <circle r={26} fill="url(#steelR)" />
            <rect x={-3} y={-26} width={6} height={18} rx={3} fill="#e8453c" />
          </g>
        ))}
        {/* tiny label plate */}
        <rect x={-40} y={-122} width={80} height={14} rx={7} fill="#c9d1db" />
      </g>
      {/* glints */}
      {shine > 0.01 && [[-215, -560, 0], [210, -640, 1.4], [230, -200, 2.4]].map(([x, y, ph], i) => {
        const s = (0.5 + 0.5 * Math.sin(t * 4 + ph * 2.5)) * shine;
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <circle r={26} fill="#fff7d0" opacity={0.5} filter="url(#blur8)" />
            <rect x={-60} y={-2} width={120} height={4} rx={2} fill="#fff" opacity={0.9} />
            <rect x={-2} y={-60} width={4} height={120} rx={2} fill="#fff" opacity={0.9} />
          </g>
        );
      })}
    </g>
  );
};
