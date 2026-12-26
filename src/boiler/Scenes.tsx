import React from "react";
import { random, useCurrentFrame } from "remotion";
import { Mascot } from "./Mascot";
import { FilterKind, FilterPipe, PType, ParticleShape, makeParticles, PCOL } from "./Pipe";
import { Chip, FONT, KineticTitle, SceneWrap, Sticker, Svg, usePop } from "./ui";
import { COMPARE_BARS, FILTER_CHIPS, FPS, HEAT_STAT, PROBLEM_CHIPS, PROBLEM_TAGS } from "./timeline";

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (x: number) => { const c = clamp(x); return c * c * (3 - 2 * c); };
const useT = () => useCurrentFrame() / FPS;

/* ───────────── 1. HOOK ───────────── */
export const HookScene: React.FC = () => {
  const t = useT();
  const frame = useCurrentFrame();
  const second = t >= 2.0;
  const alarm = !second && Math.floor(t * 4) % 2 === 0;
  const zoom = second ? 0.78 + 0.04 * ease((t - 2) / 0.3) : 1 + 0.03 * Math.sin(t * 9);
  return (
    <SceneWrap bg={second ? ["#123a6b", "#06101f"] : ["#5c1520", "#12060a"]}>
      {alarm && <div style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 220px 60px rgba(255,40,40,0.55)" }} />}
      <Svg>
        <g transform={`translate(540 ${second ? 1330 : 1380}) scale(${zoom})`}>
          {/* steam puffs */}
          {!second && [0, 1, 2, 3].map((i) => {
            const ph = (t * 0.9 + i / 4) % 1;
            return <circle key={i} cx={-60 + i * 40 + Math.sin(ph * 6 + i) * 20} cy={-600 - ph * 260} r={30 + ph * 50} fill="#dfe6ee" opacity={(1 - ph) * 0.5} />;
          })}
          <Mascot t={t} mood={second ? -0.5 : -1} shake={second ? 0 : 9} dirt={0.75} flame={second ? 0.4 : 0.9 + 0.1 * Math.sin(t * 30)}
            code={alarm || second ? "E03" : "   "} codeColor="#ff4d4d" sweat seed="hook" />
          {/* drips from the pipes in part 2 */}
          {second && [-96, 96].map((x, i) => {
            const ph = ((t - 2) * 1.4 + i * 0.5) % 1;
            return <path key={i} transform={`translate(${x} ${30 + ph * 140})`} d="M 0 -16 Q 12 0 0 9 Q -12 0 0 -16 Z" fill="#8a5a2a" opacity={1 - ph} />;
          })}
        </g>
      </Svg>
      {!second ? (
        <>
          <KineticTitle text="Kotyolingiz tez-tez buzilyaptimi?" top={230} size={104} accent={["buzilyaptimi"]} at={0.1} />
          <QuestionMarks t={t} />
        </>
      ) : (
        <>
          <KineticTitle text="Aybdor —" top={250} size={90} at={2.05} />
          <KineticTitle text="quvurdagi suv!" top={360} size={128} accent={["suv"]} at={2.3} />
        </>
      )}
    </SceneWrap>
  );
};

const QuestionMarks: React.FC<{ t: number }> = ({ t }) => (
  <>
    {[[140, 620, -14, 0.6], [900, 700, 12, 0.9], [820, 560, 6, 1.2]].map(([x, y, r, at], i) => {
      const p = clamp((t - at) / 0.2);
      return (
        <div key={i} style={{ position: "absolute", left: x - 40, top: y, fontFamily: FONT, fontWeight: 900, fontSize: 130, color: "#ffd23f", transform: `rotate(${r + Math.sin(t * 6 + i) * 6}deg) scale(${p})`, textShadow: "0 6px 0 rgba(0,0,0,0.4)" }}>?</div>
      );
    })}
  </>
);

/* ───────────── 2. PROBLEM ───────────── */
const PROBLEM_MIX: [PType, number][] = [["rust", 3], ["sand", 3], ["scale", 3], ["tiny", 3]];
export const ProblemScene: React.FC = () => {
  const t = useT();
  const ps = React.useMemo(() => makeParticles("prob", 70, -1, 7.2, PROBLEM_MIX), []);
  const grime = ease(t / 6);
  const PY2 = 1060;
  const inletX = 600;
  return (
    <SceneWrap bg={["#18345e", "#071223"]}>
      <KineticTitle text="Muammo qayerda?" top={200} size={100} accent={["qayerda"]} at={0.05} />
      <Svg>
        {/* pipe into the boiler */}
        <rect x={-20} y={PY2 - 56} width={inletX + 40} height={112} fill="#8c99aa" stroke="#1d2b44" strokeWidth={7} />
        <clipPath id="probClip"><rect x={-20} y={PY2 - 42} width={inletX + 20} height={84} /></clipPath>
        <g clipPath="url(#probClip)">
          <rect x={-20} y={PY2 - 42} width={inletX + 40} height={84} fill="#2f7fcf" />
          <rect x={-20} y={PY2 - 42} width={inletX + 40} height={84} fill="#8a6a3a" opacity={0.35} />
          {ps.map((p) => {
            const x = -60 + 330 * (t - p.s);
            if (t < p.s || x > inletX + 30) return null;
            const y = PY2 + p.yo * 0.45 + Math.sin(t * 4 + p.i) * 4;
            return <ParticleShape key={p.i} type={p.type} r={p.r * 0.9} pts={p.pts} x={x} y={y} rot={p.rot0 + p.rotV * t} />;
          })}
        </g>
        <g transform="translate(800 1300) scale(0.82)">
          <Mascot t={t} mood={0.3 - 1.3 * grime} dirt={grime} sweat={grime > 0.5} flame={1} code={grime > 0.6 ? "E03" : "60°"} codeColor={grime > 0.6 ? "#ff4d4d" : "#5cf2a0"} seed="prob" />
        </g>
        {/* tags with swatches */}
        {([["ZANG", "rust", 70], ["QUM", "sand", 260], ["NAKIP", "scale", 440]] as [string, PType, number][]).map(([label, ty, x], i) => {
          const p = clamp((t - PROBLEM_TAGS[i]) / 0.25);
          const s = p < 1 ? 1.25 * p - 0.25 * p * p : 1;
          return (
            <g key={label} transform={`translate(${x + 70} ${PY2 - 150}) scale(${s})`} opacity={p}>
              <rect x={-95} y={-40} width={190} height={80} rx={18} fill="#fff" stroke={PCOL[ty][1]} strokeWidth={6} />
              <ParticleShape type={ty} r={15} pts="-14,-6 -4,-15 12,-10 15,6 2,14 -12,9" x={-62} y={0} rot={20} />
              <text x={20} y={13} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={32} fill="#14213d">{label}</text>
              <path d="M 0 40 L 0 90" stroke="#fff" strokeWidth={5} strokeDasharray="8 8" />
            </g>
          );
        })}
      </Svg>
      <Chip text="Gaz koʻp ketadi" at={PROBLEM_CHIPS[0]} top={1180} kind="bad" />
      <Chip text="Nasos tez buziladi" at={PROBLEM_CHIPS[1]} top={1300} kind="bad" />
      <Chip text="Shovqin, bosim tushadi" at={PROBLEM_CHIPS[2]} top={1420} kind="bad" />
    </SceneWrap>
  );
};

/* ───────────── 3–6. FILTER SCENES ───────────── */
type FilterSpec = { kind: FilterKind; n: number; title: string; accent: string[]; chips: [string, string]; mix: [PType, number][]; bg: [string, string]; sticker?: string; tag: string };
export const FILTERS: Record<"mesh" | "self" | "mag" | "sand", FilterSpec> = {
  mesh: { kind: "mesh", n: 1, title: "Setkali filtr", accent: ["Setkali"], tag: "SETKA", chips: ["Yirik zarralar ushlanadi", "Nasos va klapan himoyada"], mix: [["debris", 3], ["rust", 2], ["sand", 2], ["tiny", 4]], bg: ["#1c4d7a", "#071628"], sticker: "5 ta filtr = 5 ta foyda" },
  self: { kind: "self", n: 2, title: "Tiqilmaydigan filtr", accent: ["Tiqilmaydigan"], tag: "YUVISH KRANI", chips: ["Hech qachon tiqilmaydi", "Bosim tushmaydi"], mix: [["debris", 3], ["rust", 2], ["sand", 2], ["scale", 1], ["tiny", 3]], bg: ["#155e63", "#04191b"] },
  mag: { kind: "mag", n: 3, title: "Magnitli filtr", accent: ["Magnitli"], tag: "MAGNIT", chips: ["Zang tortib olinadi", "Almashtirgich toza"], mix: [["rust", 5], ["sand", 1], ["tiny", 4]], bg: ["#5a1f3d", "#150610"] },
  sand: { kind: "sand", n: 4, title: "Qum filtri", accent: ["Qum"], tag: "CHOʻKMA", chips: ["Qum choʻkadi", "Nasos yeyilmaydi"], mix: [["sand", 6], ["debris", 1], ["tiny", 4]], bg: ["#6b4a14", "#1a1004"] },
};

export const FilterScene: React.FC<{ id: keyof typeof FILTERS }> = ({ id }) => {
  const t = useT();
  const f = FILTERS[id];
  const badge = usePop(0.05, 9);
  return (
    <SceneWrap bg={f.bg}>
      {f.sticker && <Sticker text={f.sticker} at={0.05} top={110} until={4.6} />}
      <div style={{ position: "absolute", top: 250, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ transform: `scale(${badge})`, fontFamily: FONT, fontWeight: 900, fontSize: 40, color: "#14213d", background: "#ffd23f", borderRadius: 40, padding: "8px 28px" }}>FILTR #{f.n} / 5</div>
      </div>
      <KineticTitle text={f.title} top={330} size={110} accent={f.accent} at={0.15} />
      <Svg>
        <FilterPipe kind={f.kind} t={t} seed={id} mix={f.mix} />
        <text x={250} y={760} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill="#e0b98a">IFLOS SUV</text>
        <text x={880} y={760} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill="#9ee6ff">TOZA SUV</text>
        <g transform={`translate(560 ${f.kind === "mag" ? 650 : 725})`}>
          <rect x={-110} y={-30} width={220} height={52} rx={26} fill="#14213d" opacity={0.8} />
          <text y={8} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={28} fill="#ffd23f">{f.tag}</text>
        </g>
      </Svg>
      <Chip text={f.chips[0]} at={FILTER_CHIPS[0]} top={1300} />
      <Chip text={f.chips[1]} at={FILTER_CHIPS[1]} top={1425} />
    </SceneWrap>
  );
};

/* ───────────── 7. HEAT / ANTI-SCALE ───────────── */
const HeatPanel: React.FC<{ t: number; y: number; scaled: boolean }> = ({ t, y, scaled }) => {
  const tubeY = y + 150;
  const fill = scaled ? 0.15 + 0.3 * ease(t / 5) : 0.15 + 0.72 * ease(t / 4);
  const water = scaled ? "#3474b8" : `rgb(${Math.round(52 + 180 * ease(t / 4))},${Math.round(116 - 20 * ease(t / 4))},${Math.round(184 - 120 * ease(t / 4))})`;
  const col = scaled ? "#ff4d4d" : "#2ecc71";
  return (
    <g>
      <rect x={50} y={y} width={980} height={400} rx={30} fill="#0b1426" opacity={0.6} stroke={col} strokeWidth={5} />
      <rect x={70} y={y + 20} width={scaled ? 230 : 280} height={56} rx={28} fill={col} />
      <text x={scaled ? 185 : 210} y={y + 59} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={32} fill="#fff">{scaled ? "FILTRSIZ" : "FILTR BILAN"}</text>
      {/* tube */}
      <rect x={90} y={tubeY} width={700} height={120} rx={20} fill={water} stroke="#b46a2c" strokeWidth={14} />
      {scaled && (
        <path d={`M 97 ${tubeY + 120 - 7} ${Array.from({ length: 30 }, (_, i) => `L ${97 + i * 23.3} ${tubeY + 84 + (i % 2 ? 8 : 0) + ((i * 7) % 5)}`).join(" ")} L 783 ${tubeY + 113} Z`}
          fill="#f1efe4" stroke="#9aa2aa" strokeWidth={3} />
      )}
      {scaled && <text x={440} y={tubeY + 70} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill="#fff">NAKIP</text>}
      {/* flames */}
      {Array.from({ length: 7 }, (_, i) => {
        const x = 140 + i * 100;
        const h = 50 + 12 * Math.sin(t * 17 + i * 1.7);
        return <path key={i} d={`M ${x - 22} ${tubeY + 200} Q ${x - 22} ${tubeY + 200 - h * 0.6} ${x} ${tubeY + 200 - h} Q ${x + 22} ${tubeY + 200 - h * 0.6} ${x + 22} ${tubeY + 200} Z`} fill={i % 2 ? "#ff8a1f" : "#ffb020"} />;
      })}
      {/* heat waves: blocked by scale, or passing into the water */}
      {Array.from({ length: 6 }, (_, i) => {
        const ph = (t * 0.9 + i / 6) % 1;
        const x = 160 + ((i * 117) % 600);
        const yy = tubeY + 150 - ph * (scaled ? 50 : 140);
        const op = scaled ? (ph < 0.8 ? 0.9 : (1 - ph) * 4.5) : Math.sin(ph * Math.PI);
        return <path key={i} d={`M ${x} ${yy} q 10 -12 0 -24 q -10 -12 0 -24`} stroke={scaled && ph > 0.75 ? "#ff4d4d" : "#ffcf3f"} strokeWidth={7} fill="none" strokeLinecap="round" opacity={op} />;
      })}
      {/* thermometer */}
      <rect x={850} y={y + 110} width={44} height={220} rx={22} fill="#fff" stroke="#1d2b44" strokeWidth={6} />
      <circle cx={872} cy={y + 340} r={34} fill={col} stroke="#1d2b44" strokeWidth={6} />
      <rect x={862} y={y + 120 + 200 * (1 - fill)} width={20} height={200 * fill + 10} rx={10} fill={col} />
      <text x={950} y={y + 230} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill="#fff">{Math.round(20 + fill * 60)}°</text>
    </g>
  );
};

export const HeatScene: React.FC = () => {
  const t = useT();
  const stat = usePop(HEAT_STAT, 9);
  return (
    <SceneWrap bg={["#6b2a12", "#160703"]}>
      <Sticker text="Eng katta foyda — mana bu" at={0.05} top={100} until={5.6} />
      <div style={{ position: "absolute", top: 225, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 40, color: "#14213d", background: "#ffd23f", borderRadius: 40, padding: "8px 28px" }}>FILTR #5 / 5</div>
      </div>
      <KineticTitle text="Nakipga qarshi filtr" top={300} size={92} accent={["Nakipga"]} at={0.15} />
      <Svg>
        <HeatPanel t={t} y={540} scaled />
        <HeatPanel t={t} y={985} scaled={false} />
      </Svg>
      <div style={{ position: "absolute", top: 1430, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: clamp(stat * 2) }}>
        <div style={{ transform: `scale(${0.5 + 0.5 * stat}) rotate(-2deg)`, background: "#ff4d4d", color: "#fff", fontFamily: FONT, fontWeight: 900, fontSize: 50, borderRadius: 20, padding: "14px 34px", boxShadow: "0 12px 30px rgba(0,0,0,0.4)" }}>
          1 mm nakip ≈ +10% gaz
        </div>
      </div>
    </SceneWrap>
  );
};

/* ───────────── 8. COMPARISON ───────────── */
const BARS: [string, number, number][] = [
  ["Gaz sarfi", 0.92, 0.6],
  ["Taʼmir xarajati", 0.95, 0.2],
  ["Xizmat muddati", 0.35, 1.0],
];
export const CompareScene: React.FC = () => {
  const t = useT();
  const vs = usePop(0.4, 7);
  return (
    <SceneWrap bg={["#20304f", "#070c18"]}>
      <KineticTitle text="Farqini koʻring" top={170} size={104} accent={["Farqini"]} at={0.05} />
      <Svg>
        <g transform="translate(275 1030) scale(0.7)">
          <Mascot t={t} mood={-0.85} dirt={0.9} shake={2.5} flame={0.6} code="E03" codeColor="#ff4d4d" sweat seed="cmpA" />
        </g>
        <g transform="translate(805 1030) scale(0.7)">
          <Mascot t={t + 1.3} mood={1} shine={1} flame={0.8} code="60°" seed="cmpB" />
        </g>
        <g transform={`translate(540 760) scale(${vs})`}>
          <circle r={62} fill="#ffd23f" stroke="#14213d" strokeWidth={7} />
          <text y={18} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={52} fill="#14213d">VS</text>
        </g>
        {[["FILTRSIZ", 275, "#ff4d4d"], ["FILTR BILAN", 805, "#2ecc71"]].map(([l, x, c]) => (
          <g key={l as string} transform={`translate(${x} 1080)`}>
            <rect x={-150} y={-34} width={300} height={68} rx={34} fill={c as string} />
            <text y={14} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={36} fill="#fff">{l}</text>
          </g>
        ))}
        {BARS.map(([label, a, b], i) => {
          const y = 1180 + i * 125;
          const p = ease((t - COMPARE_BARS - i * 0.25) / 0.7);
          return (
            <g key={label}>
              <text x={540} y={y} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={34} fill="#fff">{label}</text>
              <rect x={90} y={y + 16} width={400} height={42} rx={21} fill="#ffffff22" />
              <rect x={90 + 400 * (1 - a * p)} y={y + 16} width={400 * a * p} height={42} rx={21} fill="#ff4d4d" />
              <rect x={590} y={y + 16} width={400} height={42} rx={21} fill="#ffffff22" />
              <rect x={590} y={y + 16} width={400 * b * p} height={42} rx={21} fill="#2ecc71" />
            </g>
          );
        })}
      </Svg>
    </SceneWrap>
  );
};

/* ───────────── 9. CTA ───────────── */
export const CtaScene: React.FC = () => {
  const t = useT();
  const frame = useCurrentFrame();
  const thumbs = ease((t - 0.3) / 0.4);
  const b1 = usePop(1.2, 8);
  const b2 = usePop(1.5, 8);
  const pulse = 1 + 0.05 * Math.sin(t * 8);
  return (
    <SceneWrap bg={["#1f6a45", "#04170d"]}>
      <KineticTitle text="Kotyolingizga filtr qoʻying!" top={200} size={104} accent={["filtr"]} at={0.05} />
      <Svg>
        {/* confetti */}
        {Array.from({ length: 40 }, (_, i) => {
          const x = random(`cf-x-${i}`) * 1080;
          const sp = 300 + random(`cf-s-${i}`) * 300;
          const y = -40 + ((t - 0.2) * sp) - random(`cf-d-${i}`) * 400;
          if (t < 0.2 || y < -40) return null;
          const cols = ["#ffd23f", "#ff4d4d", "#2ecc71", "#3d9be9", "#fff"];
          return <rect key={i} x={x + Math.sin(t * 3.75 + i) * 30} y={y} width={18} height={10} fill={cols[i % 5]} transform={`rotate(${t * 180 + i * 40} ${x} ${y})`} />;
        })}
        <g transform="translate(500 1380) scale(1.0)">
          <Mascot t={t} mood={1} shine={1} thumbs={thumbs} flame={0.8} code="OK" seed="cta" />
        </g>
      </Svg>
      <div style={{ position: "absolute", top: 1430, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 40, fontFamily: FONT, fontWeight: 900, fontSize: 42 }}>
        <div style={{ transform: `scale(${b1 * pulse})`, background: "#fff", color: "#14213d", padding: "18px 36px", borderRadius: 50, boxShadow: "0 10px 26px rgba(0,0,0,0.4)" }}>SAQLANG</div>
        <div style={{ transform: `scale(${b2 * (2 - pulse)})`, background: "#ffd23f", color: "#14213d", padding: "18px 36px", borderRadius: 50, boxShadow: "0 10px 26px rgba(0,0,0,0.4)" }}>ULASHING</div>
      </div>
    </SceneWrap>
  );
};
