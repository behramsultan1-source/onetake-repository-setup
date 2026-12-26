import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CUES, FPS, TOTAL } from "./timeline";

export const FONT = "'Liberation Sans','DejaVu Sans',Arial,sans-serif";
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export const usePop = (atSec: number, damping = 11) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - Math.round(atSec * fps), fps, config: { damping, stiffness: 170, mass: 0.7 } });
};

/** Words slam in one after another. */
export const KineticTitle: React.FC<{ text: string; at?: number; size?: number; color?: string; top: number; accent?: string[]; stagger?: number }> = ({
  text, at = 0.1, size = 96, color = "#fff", top, accent = [], stagger = 0.09,
}) => {
  const frame = useCurrentFrame();
  const words = text.split(" ");
  return (
    <div style={{ position: "absolute", top, left: 50, right: 50, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `0 ${size * 0.28}px`, fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1.08, textTransform: "uppercase", letterSpacing: -1 }}>
      {words.map((w, i) => {
        const p = spring({ frame: frame - Math.round((at + i * stagger) * FPS), fps: FPS, config: { damping: 10, stiffness: 190, mass: 0.6 } });
        const hot = accent.includes(w.replace(/[?!.,:]/g, ""));
        return (
          <span key={i} style={{
            display: "inline-block", color: hot ? "#ffd23f" : color,
            transform: `translateY(${(1 - p) * 60}px) scale(${0.4 + 0.6 * p}) rotate(${(1 - p) * (i % 2 ? 8 : -8)}deg)`,
            opacity: clamp(p * 3), textShadow: "0 6px 0 rgba(0,0,0,0.35), 0 0 30px rgba(0,0,0,0.4)",
          }}>{w}</span>
        );
      })}
    </div>
  );
};

export const Chip: React.FC<{ text: string; at: number; top: number; kind?: "ok" | "bad" | "warn" }> = ({ text, at, top, kind = "ok" }) => {
  const p = usePop(at);
  const col = kind === "ok" ? "#2ecc71" : kind === "bad" ? "#ff4d4d" : "#ffb020";
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: clamp(p * 2), transform: `translateX(${(1 - p) * -160}px) scale(${0.7 + 0.3 * p})` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22, background: "rgba(255,255,255,0.96)", borderRadius: 60, padding: "18px 38px 18px 20px", boxShadow: "0 14px 30px rgba(0,0,0,0.35)", fontFamily: FONT, fontWeight: 800, fontSize: 44, color: "#14213d" }}>
        <div style={{ width: 62, height: 62, borderRadius: 31, background: col, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 40, fontWeight: 900 }}>
          {kind === "ok" ? "✓" : kind === "bad" ? "✕" : "!"}
        </div>
        {text}
      </div>
    </div>
  );
};

/** Tilted yellow "hook" sticker. */
export const Sticker: React.FC<{ text: string; at: number; top: number; until?: number }> = ({ text, at, top, until = 99 }) => {
  const frame = useCurrentFrame();
  const p = usePop(at, 8);
  const out = clamp((frame / FPS - until) / 0.25);
  const wig = Math.sin((frame / FPS) * 15) * 1.5;
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: clamp(p * 2) * (1 - out) }}>
      <div style={{ transform: `rotate(${-4 + wig}deg) scale(${(0.3 + 0.7 * p) * (1 - out * 0.4)})`, background: "#ffd23f", color: "#14213d", fontFamily: FONT, fontWeight: 900, fontSize: 46, padding: "14px 34px", borderRadius: 16, border: "6px solid #14213d", boxShadow: "8px 8px 0 #14213d", textTransform: "uppercase" }}>
        {text}
      </div>
    </div>
  );
};

/** Karaoke subtitles: the spoken word is highlighted. */
export const Subtitles: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const cue = CUES.find((c) => t >= c.from && t < c.to);
  if (!cue) return null;
  const words = cue.text.split(" ");
  const weights = words.map((w) => w.length + 2);
  const tot = weights.reduce((a, b) => a + b, 0);
  const vs = cue.s ?? cue.from;
  const span = (cue.e ?? cue.to * 0.92 + cue.from * 0.08) - vs;
  let acc = 0;
  const active = words.findIndex((_, i) => { acc += weights[i]; return (t - vs) / span < acc / tot; });
  const appear = clamp((t - cue.from) / 0.12);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1590, display: "flex", justifyContent: "center" }}>
      <div style={{ background: "rgba(8,14,28,0.78)", borderRadius: 26, padding: "20px 30px", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px 0px", fontFamily: FONT, fontWeight: 800, fontSize: 52, lineHeight: 1.25, transform: `scale(${0.92 + 0.08 * appear})`, opacity: appear, maxWidth: 940 }}>
        {words.map((w, i) => (
          <span key={i} style={{ color: i === active ? "#ffd23f" : i < active || active < 0 ? "#ffffff" : "rgba(255,255,255,0.55)", display: "inline-block", marginRight: i < words.length - 1 ? 16 : 0 }}>{w}</span>
        ))}
      </div>
    </div>
  );
};

export const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top: 0, left: 0, height: 12, width: `${(frame / TOTAL) * 100}%`, background: "linear-gradient(90deg,#ffd23f,#ff7a2f)" }} />
  );
};

/** Background + punch-in entrance for each scene. */
export const SceneWrap: React.FC<{ bg: [string, string]; children: React.ReactNode }> = ({ bg, children }) => {
  const frame = useCurrentFrame();
  const k = clamp(frame / FPS / 0.23);
  const e = 1 - (1 - k) ** 3;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 38%, ${bg[0]} 0%, ${bg[1]} 75%)`, overflow: "hidden" }}>
      <Bubbles />
      <AbsoluteFill style={{ transform: `scale(${1.12 - 0.12 * e})`, filter: k < 1 ? `blur(${(1 - e) * 14}px)` : undefined, opacity: 0.4 + 0.6 * e }}>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Bubbles: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      {Array.from({ length: 16 }, (_, i) => {
        const x = ((i * 389) % 1080);
        const sp = 40 + (i % 5) * 18;
        const y = 1960 - (((frame / FPS) * sp + i * 241) % 2100);
        return <circle key={i} cx={x + Math.sin(frame / FPS * 1.5 + i) * 20} cy={y} r={6 + (i % 4) * 5} fill="none" stroke="#fff" strokeWidth={3} opacity={0.07} />;
      })}
    </svg>
  );
};

export const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>{children}</svg>
);

/** "heat_uz" brand mark: flame icon + wordmark. */
export const Brand: React.FC<{ at: number; top: number; size?: number }> = ({ at, top, size = 1 }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const p = usePop(at, 9);
  const fl = 1 + 0.06 * Math.sin(t * 14);
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: clamp(p * 2) }}>
      <div style={{
        transform: `scale(${(0.4 + 0.6 * p) * size})`, transformOrigin: "50% 0%",
        display: "flex", alignItems: "center", gap: 16, padding: "14px 34px 14px 22px", borderRadius: 60,
        background: "linear-gradient(180deg, rgba(20,24,34,0.92), rgba(8,10,16,0.92))",
        border: "3px solid rgba(255,160,60,0.85)", boxShadow: "0 0 30px rgba(255,120,30,0.45), 0 12px 30px rgba(0,0,0,0.5)",
      }}>
        <svg width={54} height={62} viewBox="-30 -66 60 70">
          <defs>
            <linearGradient id="brandFlame" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#ffcf3f" />
              <stop offset="0.55" stopColor="#ff7a1a" />
              <stop offset="1" stopColor="#ff3b2f" />
            </linearGradient>
          </defs>
          <g transform={`scale(1 ${fl})`}>
            <path d="M 0 -62 C 8 -44 26 -34 26 -14 C 26 -2 14 4 0 4 C -14 4 -26 -2 -26 -14 C -26 -30 -12 -36 -10 -50 C -4 -42 -2 -36 0 -30 C 4 -40 2 -52 0 -62 Z" fill="url(#brandFlame)" />
            <path d="M 0 -26 C 6 -18 12 -14 12 -6 C 12 0 6 2 0 2 C -6 2 -12 0 -12 -6 C -12 -12 -6 -16 0 -26 Z" fill="#fff3c4" />
          </g>
        </svg>
        <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 56, letterSpacing: 1, color: "#fff" }}>
          heat<span style={{ color: "#ff8a1f" }}>_uz</span>
        </span>
      </div>
    </div>
  );
};
