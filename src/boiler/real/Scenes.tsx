import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { RealBoiler } from "./Boiler";
import { Flame, RealDefs, clamp, ease } from "./defs";
import { RealFilterPipe, RealParticle } from "./RealPipe";
import { FILTERS } from "../Scenes";
import { IN, PY, makeParticles, PType } from "../Pipe";
import { Brand, Chip, FONT, KineticTitle, Sticker, usePop } from "../ui";
import { HOOK_SWITCH, SCENES, COMPARE_BARS, FILTER_CHIPS, FPS, HEAT_STAT, PROBLEM_CHIPS, PROBLEM_TAGS } from "../timeline";

const useT = () => useCurrentFrame() / FPS;
const durOf = (id: string) => SCENES.find((x) => x.id === id)!.dur / FPS;

/* ───────── background + camera ───────── */
type Cam = { push?: number; rx?: number; ry?: number; pan?: number };

/** Boiler-room wall in the scene colour, blurred background pipes, light pool, vignette, grain.
 *  `world` gets a slow 3D camera move; `ui` (titles/chips) stays flat. */
export const RealWrap: React.FC<{ bg: [string, string]; cam?: Cam; world: React.ReactNode; ui?: React.ReactNode; dur: number; beacon?: boolean }> = ({ bg, cam = {}, world, ui, dur, beacon }) => {
  const t = useT();
  const { push = 0.06, rx = 7, ry = 6, pan = 30 } = cam;
  const u = t / dur;
  const enter = ease(t / 0.35);
  const k = 1 - (1 - clamp(t / 0.3)) ** 3;
  const camT = `perspective(2200px) rotateX(${rx * (0.6 - u * 0.6) + Math.sin(t * 0.9) * 0.6}deg) rotateY(${ry * (u - 0.5) * 2 + Math.sin(t * 0.7) * 0.8}deg) translateX(${pan * (0.5 - u)}px) scale(${1 + push * u + (1 - enter) * 0.14})`;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, ${bg[0]} 0%, ${bg[1]} 78%)`, overflow: "hidden" }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <RealDefs />
        <rect width={1080} height={1920} filter="url(#concrete)" opacity={0.09} style={{ mixBlendMode: "overlay" }} />
        {/* tile joints */}
        {Array.from({ length: 12 }, (_, i) => <line key={i} x1={0} x2={1080} y1={i * 170 + 40} y2={i * 170 + 40} stroke="#000" strokeOpacity={0.12} strokeWidth={3} />)}
        {/* out-of-focus pipes on the wall behind */}
        <g filter="url(#blur8)" opacity={0.55} transform={`translate(${Math.sin(t * 0.5) * 12 - u * 40} 0)`}>
          <rect x={70} y={-20} width={46} height={1960} fill="url(#copperV)" />
          <rect x={150} y={-20} width={30} height={1960} fill="url(#chromeV)" />
          <rect x={960} y={-20} width={50} height={1960} fill="url(#chromeV)" />
          {[300, 1180].map((y) => <rect key={y} x={50} y={y} width={150} height={30} rx={6} fill="url(#brassH)" />)}
          <rect x={940} y={520} width={90} height={26} rx={6} fill="url(#brassH)" />
        </g>
        <ellipse cx={540} cy={900} rx={620} ry={560} fill="#fff" opacity={0.06} filter="url(#blur24)" />
      </svg>
      <AbsoluteFill style={{ transform: camT, filter: k < 1 ? `blur(${(1 - k) * 12}px)` : undefined, opacity: 0.3 + 0.7 * k }}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
          <RealDefs />
          {world}
        </svg>
      </AbsoluteFill>
      {beacon && (
        <AbsoluteFill style={{ background: `conic-gradient(from ${t * 400}deg at 50% 4%, rgba(255,40,30,0.0) 0deg, rgba(255,40,30,0.38) 25deg, rgba(255,40,30,0) 55deg, rgba(255,40,30,0) 360deg)`, mixBlendMode: "screen" }} />
      )}
      {/* foreground out-of-focus pipe for depth */}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g filter="url(#blur24)" opacity={0.85} transform={`translate(${-80 + u * 120 + Math.sin(t * 0.6) * 10} 0)`}>
          <rect x={-60} y={1840} width={1300} height={90} fill="url(#chromeH)" />
        </g>
      </svg>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)" }} />
      <svg width={1080} height={1920} style={{ position: "absolute", mixBlendMode: "overlay", opacity: 0.18 }}>
        <rect width={1080} height={1920} filter="url(#grain)" transform={`translate(${(random(`g${Math.floor(t * 30)}`) - 0.5) * 40} 0)`} />
      </svg>
      {ui}
    </AbsoluteFill>
  );
};

const Steam: React.FC<{ t: number; x: number; y: number; n?: number; spread?: number }> = ({ t, x, y, n = 6, spread = 80 }) => (
  <g filter="url(#blur14)">
    {Array.from({ length: n }, (_, i) => {
      const ph = (t * 0.55 + i / n) % 1;
      return <circle key={i} cx={x + Math.sin(ph * 5 + i * 2) * spread * ph + (i - n / 2) * 10} cy={y - ph * 420} r={24 + ph * 80} fill="#e8eef4" opacity={(1 - ph) * 0.45} />;
    })}
  </g>
);

/* ───────── 1. HOOK ───────── */
export const RealHook: React.FC = () => {
  const t = useT();
  const second = t >= HOOK_SWITCH;
  const s = second ? 0.92 : 1.05;
  return (
    <RealWrap dur={durOf("hook")} bg={second ? ["#123a6b", "#06101f"] : ["#5c1520", "#12060a"]} beacon={!second} cam={{ push: second ? -0.05 : 0.1, ry: 4 }}
      world={
        <g transform={`translate(540 ${second ? 1420 : 1470}) scale(${s})`}>
          {!second && <Steam t={t} x={0} y={-660} n={7} />}
          <RealBoiler t={t} mood={second ? -0.5 : -1} shake={second ? 0 : 7} dirt={0.8} alarm={!second} leak code={second ? "E03" : "ERR E03"} flame={second ? 0.3 : 1} seed="h" />
        </g>
      }
      ui={!second ? (
        <>
          <Brand at={0.05} top={70} size={0.8} />
          <KineticTitle text="Kotyolingiz tez-tez buzilyaptimi?" top={200} size={104} accent={["buzilyaptimi"]} at={0.1} />
          {[[120, 590, -14, 0.6], [900, 640, 12, 0.9]].map(([x, y, r, at], i) => (
            <div key={i} style={{ position: "absolute", left: x - 40, top: y, fontFamily: FONT, fontWeight: 900, fontSize: 130, color: "#ffd23f", transform: `rotate(${r + Math.sin(t * 6 + i) * 6}deg) scale(${clamp((t - at) / 0.2)})`, textShadow: "0 8px 20px rgba(0,0,0,0.6)" }}>?</div>
          ))}
        </>
      ) : (
        <>
          <Brand at={-1} top={70} size={0.8} />
          <KineticTitle text="Aybdor —" top={230} size={90} at={HOOK_SWITCH + 0.05} />
          <KineticTitle text="quvurdagi suv!" top={340} size={128} accent={["suv"]} at={HOOK_SWITCH + 0.3} />
        </>
      )}
    />
  );
};

/* ───────── 2. PROBLEM ───────── */
const PROBLEM_MIX: [PType, number][] = [["rust", 3], ["sand", 3], ["scale", 3], ["tiny", 3]];
export const RealProblem: React.FC = () => {
  const t = useT();
  const ps = React.useMemo(() => makeParticles("prob", 90, -1, 8.0, PROBLEM_MIX), []);
  const grime = ease(t / 6);
  const PY2 = 1060, R = 46, inletX = 650;
  return (
    <RealWrap dur={durOf("problem")} bg={["#18345e", "#071223"]} cam={{ ry: -7, push: 0.08 }}
      world={
        <g>
          <rect x={-30} y={PY2 - R + 40} width={inletX} height={2 * R} fill="#000" opacity={0.4} filter="url(#blur14)" />
          <clipPath id="probClip"><rect x={-20} y={PY2 - R} width={inletX + 20} height={2 * R} /></clipPath>
          <g clipPath="url(#probClip)">
            <rect x={-20} y={PY2 - R} width={inletX + 40} height={2 * R} fill="url(#waterG)" />
            <rect x={-20} y={PY2 - R} width={inletX + 40} height={2 * R} fill="#7a5a2e" opacity={0.4} />
            {ps.map((p) => {
              const x = -60 + 330 * (t - p.s);
              if (t < p.s || x > inletX + 20) return null;
              return <RealParticle key={p.i} p={p} x={x} y={PY2 + p.yo * 0.45 + Math.sin(t * 4 + p.i) * 4} rot={p.rot0 + p.rotV * t} moving scale={0.85} />;
            })}
          </g>
          <rect x={-20} y={PY2 - R - 10} width={inletX + 20} height={2 * R + 20} fill="url(#glassH)" />
          {/* elbow up into the boiler */}
          <rect x={inletX - 10} y={PY2 - 170} width={60} height={170 + R} rx={10} fill="url(#copperV)" />
          <rect x={inletX - 30} y={PY2 - R - 18} width={50} height={2 * R + 36} rx={8} fill="url(#brassH)" />
          <g transform="translate(800 1330) scale(0.8)">
            <RealBoiler t={t} mood={0.3 - 1.3 * grime} dirt={grime} leak={grime > 0.5} code={grime > 0.6 ? "E03" : "60°C"} alarm={grime > 0.75} seed="p" />
          </g>
          {([["ZANG", "rust", 130], ["QUM", "sand", 335], ["NAKIP", "scale", 540]] as [string, PType, number][]).map(([label, ty, x], i) => {
            const p = clamp((t - PROBLEM_TAGS[i]) / 0.25);
            const sc = p < 1 ? 1.25 * p - 0.25 * p * p : 1;
            const demo = { i: 0, type: ty, r: 15, s: 0, yo: 0, rot0: 0, rotV: 0, pts: "-14,-6 -4,-15 12,-10 15,6 2,14 -12,9" };
            return (
              <g key={label} transform={`translate(${x} ${PY2 - 160}) scale(${sc})`} opacity={p}>
                <rect x={-95} y={-38} width={190} height={76} rx={38} fill="#000" opacity={0.35} filter="url(#blur8)" transform="translate(0 10)" />
                <rect x={-95} y={-38} width={190} height={76} rx={38} fill="#fff" />
                <RealParticle p={demo} x={-56} y={0} rot={20} />
                <text x={20} y={12} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={32} fill="#14213d">{label}</text>
                <path d="M 0 38 L 0 108" stroke="#fff" strokeWidth={4} strokeDasharray="8 8" opacity={0.8} />
              </g>
            );
          })}
        </g>
      }
      ui={
        <>
          <KineticTitle text="Muammo qayerda?" top={200} size={100} accent={["qayerda"]} at={0.05} />
          <Chip text="Gaz koʻp ketadi" at={PROBLEM_CHIPS[0]} top={1180} kind="bad" />
          <Chip text="Nasos tez buziladi" at={PROBLEM_CHIPS[1]} top={1300} kind="bad" />
          <Chip text="Shovqin, bosim tushadi" at={PROBLEM_CHIPS[2]} top={1420} kind="bad" />
        </>
      }
    />
  );
};

/* ───────── 3–6. FILTERS ───────── */
export const RealFilter: React.FC<{ id: keyof typeof FILTERS }> = ({ id }) => {
  const t = useT();
  const f = FILTERS[id];
  const badge = usePop(0.05, 9);
  const ry = { mesh: 7, self: -7, mag: 6, sand: -6 }[id];
  return (
    <RealWrap dur={durOf(id)} bg={f.bg} cam={{ ry, rx: 9 }}
      world={
        <g>
          <RealFilterPipe kind={f.kind} t={t} seed={id} mix={f.mix} />
          <text x={230} y={PY + IN + 80} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill="#e0b98a">IFLOS SUV</text>
          <text x={880} y={PY + IN + 80} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill="#9ee6ff">TOZA SUV</text>
          <g transform={`translate(560 ${PY - IN - 140})`}>
            <rect x={-120} y={-30} width={240} height={52} rx={26} fill="#0b1426" opacity={0.85} />
            <text y={8} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={28} fill="#ffd23f">{f.tag}</text>
          </g>
        </g>
      }
      ui={
        <>
          {f.sticker && <Sticker text={f.sticker} at={0.05} top={110} until={4.4} />}
          <div style={{ position: "absolute", top: 250, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
            <div style={{ transform: `scale(${badge})`, fontFamily: FONT, fontWeight: 900, fontSize: 40, color: "#14213d", background: "#ffd23f", borderRadius: 40, padding: "8px 28px" }}>FILTR #{f.n} / 5</div>
          </div>
          <KineticTitle text={f.title} top={330} size={110} accent={f.accent} at={0.15} />
          <Chip text={f.chips[0]} at={FILTER_CHIPS[0]} top={1300} />
          <Chip text={f.chips[1]} at={FILTER_CHIPS[1]} top={1425} />
        </>
      }
    />
  );
};

/* ───────── 7. HEAT ───────── */
const HeatPanel: React.FC<{ t: number; y: number; scaled: boolean }> = ({ t, y, scaled }) => {
  const tubeY = y + 130;
  const fill = scaled ? 0.15 + 0.3 * ease(t / 5) : 0.15 + 0.72 * ease(t / 4);
  const w = ease(t / 4);
  const water = scaled ? "#2f6fb2" : `rgb(${Math.round(42 + 190 * w)},${Math.round(110 - 30 * w)},${Math.round(190 - 140 * w)})`;
  const col = scaled ? "#ff4d4d" : "#2ecc71";
  return (
    <g>
      <rect x={50} y={y} width={980} height={410} rx={30} fill="#060b16" opacity={0.55} />
      <rect x={50} y={y} width={980} height={410} rx={30} fill="none" stroke={col} strokeWidth={4} opacity={0.9} />
      <rect x={70} y={y + 20} width={scaled ? 230 : 280} height={56} rx={28} fill={col} />
      <text x={scaled ? 185 : 210} y={y + 59} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={32} fill="#fff">{scaled ? "FILTRSIZ" : "FILTR BILAN"}</text>
      {/* copper fins behind the tube */}
      {Array.from({ length: 30 }, (_, i) => <rect key={i} x={100 + i * 23} y={tubeY - 26} width={7} height={172} rx={2} fill="url(#copperV)" opacity={0.9} />)}
      <rect x={90} y={tubeY - 14} width={700} height={148} rx={24} fill="url(#copperH)" />
      <rect x={104} y={tubeY} width={672} height={120} rx={14} fill={water} />
      <rect x={104} y={tubeY} width={672} height={120} rx={14} fill="url(#glassH)" opacity={0.5} />
      {!scaled && Array.from({ length: 8 }, (_, i) => {
        const ph = (t * 0.8 + i / 8) % 1;
        return <circle key={i} cx={140 + ((i * 89) % 600)} cy={tubeY + 110 - ph * 100} r={3 + (i % 3) * 2} fill="url(#bubbleG)" opacity={w} />;
      })}
      {scaled && (
        <path d={`M 104 ${tubeY + 120} ${Array.from({ length: 30 }, (_, i) => `L ${104 + i * 23.2} ${tubeY + 84 + (i % 2 ? 9 : 0) + ((i * 7) % 6)}`).join(" ")} L 776 ${tubeY + 120} Z`}
          fill="#ece8da" filter="url(#crust)" />
      )}
      {scaled && <text x={440} y={tubeY + 66} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill="#fff" opacity={0.9}>NAKIP</text>}
      {/* burner + flames */}
      <rect x={100} y={tubeY + 240} width={690} height={18} rx={9} fill="url(#steelH)" />
      {Array.from({ length: 9 }, (_, i) => <Flame key={i} x={140 + i * 76} y={tubeY + 240} h={70} w={18} t={t} k={i} />)}
      {/* heat shimmer */}
      {Array.from({ length: 6 }, (_, i) => {
        const ph = (t * 0.9 + i / 6) % 1;
        const x = 160 + ((i * 117) % 600);
        const yy = tubeY + 180 - ph * (scaled ? 50 : 150);
        const op = scaled ? (ph < 0.8 ? 0.8 : (1 - ph) * 4) : Math.sin(ph * Math.PI) * 0.9;
        return <path key={i} d={`M ${x} ${yy} q 10 -12 0 -24 q -10 -12 0 -24`} stroke={scaled && ph > 0.75 ? "#ff4d4d" : "#ffcf3f"} strokeWidth={6} fill="none" strokeLinecap="round" opacity={op} filter="url(#blur2)" />;
      })}
      {/* glass thermometer */}
      <rect x={852} y={y + 96} width={40} height={232} rx={20} fill="#dfe8f0" opacity={0.25} />
      <rect x={852} y={y + 96} width={40} height={232} rx={20} fill="url(#glassV)" />
      <circle cx={872} cy={y + 340} r={32} fill={col} />
      <circle cx={862} cy={y + 330} r={9} fill="#fff" opacity={0.5} />
      <rect x={864} y={y + 110 + 210 * (1 - fill)} width={16} height={210 * fill + 10} rx={8} fill={col} />
      <text x={952} y={y + 225} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill="#fff">{Math.round(20 + fill * 60)}°</text>
    </g>
  );
};

export const RealHeat: React.FC = () => {
  const t = useT();
  const stat = usePop(HEAT_STAT, 9);
  return (
    <RealWrap dur={durOf("heat")} bg={["#6b2a12", "#160703"]} cam={{ ry: 5, rx: 6, push: 0.05 }}
      world={<g><HeatPanel t={t} y={540} scaled /><HeatPanel t={t} y={985} scaled={false} /></g>}
      ui={
        <>
          <Sticker text="Eng katta foyda — mana bu" at={0.05} top={100} until={6.0} />
          <div style={{ position: "absolute", top: 225, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
            <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 40, color: "#14213d", background: "#ffd23f", borderRadius: 40, padding: "8px 28px" }}>FILTR #5 / 5</div>
          </div>
          <KineticTitle text="Nakipga qarshi filtr" top={300} size={92} accent={["Nakipga"]} at={0.15} />
          <div style={{ position: "absolute", top: 1430, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: clamp(stat * 2) }}>
            <div style={{ transform: `scale(${0.5 + 0.5 * stat}) rotate(-2deg)`, background: "#ff4d4d", color: "#fff", fontFamily: FONT, fontWeight: 900, fontSize: 50, borderRadius: 20, padding: "14px 34px", boxShadow: "0 12px 30px rgba(0,0,0,0.4)" }}>
              1 mm nakip ≈ +10% gaz
            </div>
          </div>
        </>
      }
    />
  );
};

/* ───────── 8. COMPARE ───────── */
const BARS: [string, number, number][] = [["Gaz sarfi", 0.92, 0.6], ["Taʼmir xarajati", 0.95, 0.2], ["Xizmat muddati", 0.35, 1.0]];
export const RealCompare: React.FC = () => {
  const t = useT();
  const vs = usePop(0.4, 7);
  return (
    <RealWrap dur={durOf("compare")} bg={["#20304f", "#070c18"]} cam={{ ry: 0, rx: 5, push: 0.05, pan: 0 }}
      world={
        <g>
          <g transform="translate(275 1040) scale(0.66)">
            <Steam t={t} x={0} y={-660} n={4} spread={40} />
            <RealBoiler t={t} mood={-0.85} dirt={0.9} shake={2} flame={0.6} code="E03" alarm leak seed="ca" />
          </g>
          <g transform="translate(805 1040) scale(0.66)">
            <RealBoiler t={t + 1.3} mood={1} shine={1} flame={0.8} code="60°C" seed="cb" />
          </g>
          <g transform={`translate(540 740) scale(${vs})`}>
            <circle r={66} fill="#000" opacity={0.4} filter="url(#blur8)" cy={8} />
            <circle r={62} fill="url(#brassR)" />
            <text y={18} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={52} fill="#14213d">VS</text>
          </g>
          {([["FILTRSIZ", 275, "#ff4d4d"], ["FILTR BILAN", 805, "#2ecc71"]] as [string, number, string][]).map(([l, x, c]) => (
            <g key={l} transform={`translate(${x} 1090)`}>
              <rect x={-150} y={-34} width={300} height={68} rx={34} fill={c} />
              <rect x={-140} y={-30} width={280} height={22} rx={11} fill="#fff" opacity={0.25} />
              <text y={14} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={36} fill="#fff">{l}</text>
            </g>
          ))}
          {BARS.map(([label, a, b], i) => {
            const y = 1185 + i * 125;
            const p = ease((t - COMPARE_BARS - i * 0.25) / 0.7);
            const bar = (x: number, w: number, c: string) => (
              <g>
                <rect x={x} y={y + 16} width={w} height={42} rx={21} fill={c} />
                <rect x={x + 6} y={y + 20} width={Math.max(0, w - 12)} height={12} rx={6} fill="#fff" opacity={0.35} />
              </g>
            );
            return (
              <g key={label}>
                <text x={540} y={y} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={34} fill="#fff">{label}</text>
                <rect x={90} y={y + 16} width={400} height={42} rx={21} fill="#ffffff1f" />
                {bar(90 + 400 * (1 - a * p), 400 * a * p, "#ff4d4d")}
                <rect x={590} y={y + 16} width={400} height={42} rx={21} fill="#ffffff1f" />
                {bar(590, 400 * b * p, "#2ecc71")}
              </g>
            );
          })}
        </g>
      }
      ui={<KineticTitle text="Farqini koʻring" top={170} size={104} accent={["Farqini"]} at={0.05} />}
    />
  );
};

/* ───────── 9. CTA ───────── */
export const RealCta: React.FC = () => {
  const t = useT();
  const b1 = usePop(1.2, 8);
  const b2 = usePop(1.5, 8);
  const pulse = 1 + 0.05 * Math.sin(t * 8);
  return (
    <RealWrap dur={durOf("cta")} bg={["#1f6a45", "#04170d"]} cam={{ ry: -4, push: 0.08 }}
      world={
        <g>
          {/* god rays */}
          <g transform={`translate(540 900) rotate(${t * 12})`} opacity={0.18} filter="url(#blur8)">
            {Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30})`} d="M 0 0 L -60 -1100 L 60 -1100 Z" fill="#fff" />)}
          </g>
          {Array.from({ length: 46 }, (_, i) => {
            const x = random(`cf-x-${i}`) * 1080;
            const sp = 300 + random(`cf-s-${i}`) * 300;
            const y = -40 + (t - 0.2) * sp - random(`cf-d-${i}`) * 400;
            if (t < 0.2 || y < -40) return null;
            const cols = ["#ffd23f", "#ff4d4d", "#2ecc71", "#3d9be9", "#fff"];
            const flip = Math.cos(t * (6 + (i % 5)) + i);
            return <rect key={i} x={-10} y={-6} width={20} height={12} fill={cols[i % 5]} opacity={0.6 + 0.4 * Math.abs(flip)}
              transform={`translate(${x + Math.sin(t * 3.75 + i) * 30} ${y}) rotate(${t * 180 + i * 40}) scale(1 ${flip.toFixed(2)})`} />;
          })}
          <g transform="translate(540 1400)">
            <RealBoiler t={t} mood={1} shine={1} flame={0.8} code="OK ✓" seed="ct" />
          </g>
        </g>
      }
      ui={
        <>
          <Brand at={0.6} top={470} size={1.35} />
          <KineticTitle text="Kotyolingizga filtr qoʻying!" top={190} size={104} accent={["filtr"]} at={0.05} />
          <div style={{ position: "absolute", top: 1440, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 40, fontFamily: FONT, fontWeight: 900, fontSize: 42 }}>
            <div style={{ transform: `scale(${b1 * pulse})`, background: "#fff", color: "#14213d", padding: "18px 36px", borderRadius: 50, boxShadow: "0 10px 26px rgba(0,0,0,0.4)" }}>SAQLANG</div>
            <div style={{ transform: `scale(${b2 * (2 - pulse)})`, background: "#ffd23f", color: "#14213d", padding: "18px 36px", borderRadius: 50, boxShadow: "0 10px 26px rgba(0,0,0,0.4)" }}>ULASHING</div>
          </div>
        </>
      }
    />
  );
};
