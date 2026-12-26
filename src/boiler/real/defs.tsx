import React from "react";

/** Shared photoreal-ish materials: metals, glass, water, particles, blur/glow, grain. */
export const RealDefs: React.FC = () => (
  <defs>
    {/* metals — H = horizontal object (shade across Y), V = vertical object (shade across X) */}
    {([
      ["chrome", ["#4a525c", "#c9d1da", "#f7f9fb", "#9aa3ae", "#5b6470", "#2e343b"]],
      ["brass", ["#5a3d0c", "#c08a2a", "#ffe3a0", "#d9a53e", "#8a5d14", "#3d2806"]],
      ["copper", ["#4d200a", "#b8652f", "#ffc08f", "#c97a44", "#7a3714", "#3a1606"]],
      ["steel", ["#2b3036", "#6f7883", "#d9dfe6", "#8c96a1", "#454c55", "#1d2126"]],
    ] as [string, string[]][]).map(([id, c]) => (
      <React.Fragment key={id}>
        <linearGradient id={`${id}H`} x1="0" y1="0" x2="0" y2="1">
          {c.map((col, i) => <stop key={i} offset={[0, 0.18, 0.3, 0.55, 0.85, 1][i]} stopColor={col} />)}
        </linearGradient>
        <linearGradient id={`${id}V`} x1="0" y1="0" x2="1" y2="0">
          {c.map((col, i) => <stop key={i} offset={[0, 0.18, 0.3, 0.55, 0.85, 1][i]} stopColor={col} />)}
        </linearGradient>
        <radialGradient id={`${id}R`} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor={c[2]} />
          <stop offset="0.5" stopColor={c[1]} />
          <stop offset="1" stopColor={c[5]} />
        </radialGradient>
      </React.Fragment>
    ))}
    <linearGradient id="waterG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#5bb6f5" />
      <stop offset="0.45" stopColor="#2a84d6" />
      <stop offset="1" stopColor="#0f4687" />
    </linearGradient>
    <linearGradient id="glassH" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
      <stop offset="0.05" stopColor="#fff" stopOpacity="0.06" />
      <stop offset="0.11" stopColor="#fff" stopOpacity="0.38" />
      <stop offset="0.17" stopColor="#fff" stopOpacity="0.02" />
      <stop offset="0.8" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.93" stopColor="#bfe6ff" stopOpacity="0.2" />
      <stop offset="1" stopColor="#fff" stopOpacity="0.5" />
    </linearGradient>
    <linearGradient id="glassV" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
      <stop offset="0.07" stopColor="#fff" stopOpacity="0.05" />
      <stop offset="0.14" stopColor="#fff" stopOpacity="0.35" />
      <stop offset="0.22" stopColor="#fff" stopOpacity="0.02" />
      <stop offset="0.85" stopColor="#fff" stopOpacity="0.02" />
      <stop offset="1" stopColor="#fff" stopOpacity="0.4" />
    </linearGradient>
    <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.5" stopColor="#fff" stopOpacity="0.45" />
      <stop offset="1" stopColor="#fff" stopOpacity="0" />
    </linearGradient>
    {/* particles: lit from top-left */}
    {([
      ["rust", "#f08a55", "#b04a1e", "#4a1606"],
      ["sand", "#fff1b8", "#e0b85a", "#7d5a16"],
      ["scale", "#ffffff", "#e9e7dc", "#8d949b"],
      ["debris", "#b8bec8", "#6b717c", "#22252b"],
      ["tiny", "#ffffff", "#d6efff", "#9cc9ea"],
    ] as string[][]).map(([id, a, b, c]) => (
      <radialGradient key={id} id={`pg-${id}`} cx="0.32" cy="0.3" r="0.8">
        <stop offset="0" stopColor={a} />
        <stop offset="0.45" stopColor={b} />
        <stop offset="1" stopColor={c} />
      </radialGradient>
    ))}
    <radialGradient id="bubbleG" cx="0.35" cy="0.3" r="0.7">
      <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
      <stop offset="0.25" stopColor="#fff" stopOpacity="0.15" />
      <stop offset="0.8" stopColor="#fff" stopOpacity="0.05" />
      <stop offset="1" stopColor="#fff" stopOpacity="0.6" />
    </radialGradient>
    <pattern id="meshPat" width="7" height="7" patternUnits="userSpaceOnUse">
      <rect width="7" height="7" fill="#000" opacity="0.15" />
      <path d="M 0 3.5 H 7 M 3.5 0 V 7" stroke="#e8eef4" strokeWidth="1.6" />
    </pattern>
    {[2, 4, 8, 14, 24].map((b) => (
      <filter key={b} id={`blur${b}`} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation={b} />
      </filter>
    ))}
    <filter id="glow" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" />
      <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    {/* crusty, uneven limescale */}
    <filter id="crust" x="-5%" y="-30%" width="110%" height="160%">
      <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="3" seed="4" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="12" xChannelSelector="R" yChannelSelector="G" result="d" />
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.52  0 0 0 0 0.45  0 0 0 -1.4 0.9" result="spots" />
      <feComposite in="spots" in2="d" operator="in" result="sp" />
      <feMerge><feMergeNode in="d" /><feMergeNode in="sp" /></feMerge>
    </filter>
    {/* grime stains (alpha from noise), clipped later by the casing */}
    <filter id="grimeTex" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.018 0.03" numOctaves="4" seed="11" result="n" />
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.22  0 0 0 0 0.09  3.4 0 0 0 -1.6" />
    </filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="f" />
      <feColorMatrix in="f" type="matrix" values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 0 0.5" />
    </filter>
    <filter id="concrete" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="5" seed="8" result="f" />
      <feColorMatrix in="f" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.1 -0.45" />
    </filter>
  </defs>
);

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x: number) => { const c = clamp(x); return c * c * (3 - 2 * c); };

/** Layered gas flame (blue root, orange tip, soft glow). Origin at the burner, grows upward. */
export const Flame: React.FC<{ x: number; y: number; h: number; w?: number; t: number; k?: number }> = ({ x, y, h, w = 24, t, k = 0 }) => {
  const fl = 1 + 0.12 * Math.sin(t * 23 + k * 1.9) + 0.07 * Math.sin(t * 41 + k);
  const H = h * fl;
  const sway = Math.sin(t * 11 + k * 2.3) * w * 0.25;
  const tongue = (hh: number, ww: number) =>
    `M ${x - ww} ${y} C ${x - ww} ${y - hh * 0.45} ${x - ww * 0.3 + sway * 0.5} ${y - hh * 0.75} ${x + sway} ${y - hh} C ${x + ww * 0.3 + sway * 0.5} ${y - hh * 0.75} ${x + ww} ${y - hh * 0.45} ${x + ww} ${y} Z`;
  return (
    <g>
      <ellipse cx={x} cy={y - H * 0.4} rx={w * 1.8} ry={H * 0.75} fill="#ff8a1f" opacity={0.22} filter="url(#blur14)" />
      <path d={tongue(H, w)} fill="#ff7a1a" opacity={0.85} filter="url(#blur4)" />
      <path d={tongue(H * 0.72, w * 0.7)} fill="#ffc44d" opacity={0.9} filter="url(#blur2)" />
      <path d={tongue(H * 0.38, w * 0.62)} fill="#3d8bff" opacity={0.95} filter="url(#blur2)" />
      <path d={tongue(H * 0.2, w * 0.35)} fill="#bfe0ff" opacity={0.9} />
    </g>
  );
};
