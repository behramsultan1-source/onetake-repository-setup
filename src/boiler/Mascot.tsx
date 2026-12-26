import React from "react";
import { random } from "remotion";

export type MascotProps = {
  t: number; // seconds (local is fine)
  mood: number; // -1 sad … 1 happy
  shake?: number; // px
  dirt?: number; // 0..1 rust and grime
  shine?: number; // 0..1 sparkles
  flame?: number; // 0..1 burner flame
  code?: string; // display text
  codeColor?: string;
  thumbs?: number; // 0..1 thumb-up arm
  sweat?: boolean;
  seed?: string;
};

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** Cartoon wall-mounted gas boiler with a face. Origin = centre of the floor shadow. */
export const Mascot: React.FC<MascotProps> = ({
  t, mood, shake = 0, dirt = 0, shine = 0, flame = 1, code = "60°", codeColor = "#5cf2a0",
  thumbs = 0, sweat = false, seed = "m",
}) => {
  const f = Math.floor(t * 30);
  const sx = shake ? (random(`${seed}-sx-${f}`) - 0.5) * 2 * shake : 0;
  const sy = shake ? (random(`${seed}-sy-${f}`) - 0.5) * 2 * shake : 0;
  const br = Math.sin(t * 2.6) * 0.012;
  const blinkPh = (t + 0.7) % 3.1;
  const blink = blinkPh < 0.13 ? 0.08 : 1;
  const m = clamp(mood, -1, 1);
  const eyeY = -392;
  const look = Math.sin(t * 0.9) * 5;
  const bodyId = `mBody-${seed}`;
  const flameId = `mFlame-${seed}`;

  return (
    <g>
      <defs>
        <linearGradient id={bodyId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.75" stopColor="#e9eef5" />
          <stop offset="1" stopColor="#c9d3e0" />
        </linearGradient>
        <linearGradient id={flameId} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#3aa0ff" />
          <stop offset="0.25" stopColor="#ffb020" />
          <stop offset="1" stopColor="#ff4d1f" />
        </linearGradient>
      </defs>
      <ellipse cx={0} cy={8} rx={210} ry={24} fill="#000" opacity={0.28} />
      <g transform={`translate(${sx} ${sy}) translate(0 -20) scale(${1 - br} ${1 + br})`}>
        {/* pipes */}
        {[-96, -34, 34, 96].map((x, i) => (
          <g key={i}>
            <rect x={x - 13} y={-70} width={26} height={70} rx={6} fill={i % 2 ? "#c27a3a" : "#8c99aa"} stroke="#1d2b44" strokeWidth={6} />
            <rect x={x - 19} y={-30} width={38} height={14} rx={4} fill="#5d6b7e" stroke="#1d2b44" strokeWidth={5} />
          </g>
        ))}
        {/* body */}
        <rect x={-175} y={-585} width={350} height={520} rx={48} fill={`url(#${bodyId})`} stroke="#1d2b44" strokeWidth={9} />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={-90 + i * 40} y={-565} width={20} height={6} rx={3} fill="#9aa7b8" />
        ))}
        {/* face panel */}
        <rect x={-142} y={-530} width={284} height={250} rx={34} fill="#f4f8fc" stroke="#d3dce7" strokeWidth={4} />
        {/* cheeks */}
        {[-1, 1].map((s) => (
          <ellipse key={s} cx={s * 92} cy={-332} rx={26} ry={14} fill="#ff7a8a" opacity={clamp(m) * 0.55} />
        ))}
        {/* eyes */}
        {[-1, 1].map((s) => {
          const cx = s * 58;
          return (
            <g key={s}>
              <ellipse cx={cx} cy={eyeY} rx={34} ry={41 * blink} fill="#fff" stroke="#1d2b44" strokeWidth={6} />
              {blink > 0.5 && (
                <>
                  <circle cx={cx + look} cy={eyeY + 6 - m * 3} r={17} fill="#1d2b44" />
                  <circle cx={cx + look - 6} cy={eyeY - 2 - m * 3} r={6} fill="#fff" />
                </>
              )}
              {/* brows: worried = inner end up */}
              <path
                d={`M ${s * 26} ${eyeY - 56 - Math.max(0, -m) * 16 - Math.max(0, m) * 6} L ${s * 88} ${eyeY - 52 + Math.max(0, -m) * 6 - Math.max(0, m) * 10}`}
                stroke="#1d2b44" strokeWidth={9} strokeLinecap="round" />
            </g>
          );
        })}
        {/* mouth */}
        {m > 0.45 ? (
          <g>
            <path d={`M -58 -318 Q 0 ${-318 + m * 82} 58 -318 Z`} fill="#7a1828" stroke="#1d2b44" strokeWidth={7} strokeLinejoin="round" />
            <path d={`M -26 ${-318 + m * 30} Q 0 ${-318 + m * 52} 26 ${-318 + m * 30} Z`} fill="#ff6b7d" />
          </g>
        ) : (
          <path d={`M -50 -308 Q 0 ${-308 + m * 56} 50 -308`} stroke="#1d2b44" strokeWidth={9} fill="none" strokeLinecap="round" />
        )}
        {/* display */}
        <rect x={-78} y={-258} width={156} height={62} rx={12} fill="#0d1b2a" stroke="#1d2b44" strokeWidth={5} />
        <text x={0} y={-214} textAnchor="middle" fontFamily="'DejaVu Sans Mono',monospace" fontWeight={700} fontSize={38} fill={codeColor}>{code}</text>
        {/* flame window */}
        <rect x={-86} y={-175} width={172} height={92} rx={20} fill="#1b1212" stroke="#1d2b44" strokeWidth={6} />
        {flame > 0.01 && [-48, 0, 48].map((x, i) => {
          const h = (44 + 12 * Math.sin(t * 19 + i * 2.1) + 6 * Math.sin(t * 31 + i)) * flame;
          return (
            <path key={i}
              d={`M ${x - 20} -92 Q ${x - 22} ${-92 - h * 0.55} ${x + Math.sin(t * 13 + i) * 6} ${-92 - h} Q ${x + 22} ${-92 - h * 0.55} ${x + 20} -92 Z`}
              fill={`url(#${flameId})`} opacity={0.95} />
          );
        })}
        {/* grime */}
        {dirt > 0.01 && (
          <g opacity={dirt}>
            {Array.from({ length: 11 }, (_, i) => (
              <ellipse key={i}
                cx={-150 + random(`${seed}-dx-${i}`) * 300} cy={-560 + random(`${seed}-dy-${i}`) * 470}
                rx={14 + random(`${seed}-dr-${i}`) * 26} ry={10 + random(`${seed}-dq-${i}`) * 16}
                fill={i % 3 ? "#8a4b22" : "#5b3a24"} opacity={0.55} />
            ))}
            {[-120, 70, 140].map((x, i) => (
              <path key={i} d={`M ${x} -560 q 6 40 -2 ${70 + i * 30}`} stroke="#9a4a1c" strokeWidth={10} strokeLinecap="round" opacity={0.6} fill="none" />
            ))}
          </g>
        )}
        {sweat && (() => {
          const ph = (t * 1.1) % 1;
          return <path transform={`translate(150 ${-470 + ph * 90})`} d="M 0 -22 Q 16 0 0 12 Q -16 0 0 -22 Z"
            fill="#7fd3ff" stroke="#1d2b44" strokeWidth={4} opacity={1 - ph} />;
        })()}
        {/* thumb-up arm */}
        {thumbs > 0.01 && (
          <g transform={`translate(170 -300) rotate(${(1 - thumbs) * 70}) scale(${thumbs})`}>
            <path d="M 0 0 Q 60 -10 90 -60" stroke="#1d2b44" strokeWidth={34} strokeLinecap="round" fill="none" />
            <path d="M 0 0 Q 60 -10 90 -60" stroke="#e9eef5" strokeWidth={20} strokeLinecap="round" fill="none" />
            <rect x={62} y={-110} width={66} height={58} rx={20} fill="#ffd2a8" stroke="#1d2b44" strokeWidth={6} />
            <rect x={78} y={-158} width={24} height={60} rx={12} fill="#ffd2a8" stroke="#1d2b44" strokeWidth={6} />
          </g>
        )}
      </g>
      {/* sparkles */}
      {shine > 0.01 && [[-230, -520, 0], [220, -600, 1.3], [250, -230, 2.1], [-250, -260, 0.7]].map(([x, y, ph], i) => {
        const s = (0.6 + 0.4 * Math.sin(t * 5 + ph * 3)) * shine;
        return (
          <path key={i} transform={`translate(${x} ${y}) rotate(${t * 60 + i * 20}) scale(${s})`}
            d="M 0 -34 L 8 -8 L 34 0 L 8 8 L 0 34 L -8 8 L -34 0 L -8 -8 Z" fill="#fff6b0" />
        );
      })}
    </g>
  );
};
