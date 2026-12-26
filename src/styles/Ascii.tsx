import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { DESK_ITEMS, DESK_TOP_Y, MONITOR, WALL_BASE, WALL_ITEMS, WINDOW_GEOM, deskX, wallX, depthFactor, sx, F_WALL } from "../Office";
import { sheetQuad } from "../Sheet";
import { ANKLE_H, GROUND_Y, HEIGHT, Pose, SHEETS, SHEET_T, SHEET_W, SLIP_T, V, WIDTH, stackFrame } from "../walk";
import { useWalkScene } from "./common";

const COLS = 80;
const CELL_W = WIDTH / COLS; // 13.5 px
const FONT_SIZE = CELL_W / 0.602; // DejaVu Sans Mono advance ≈ 0.602 em
const ROW_H = FONT_SIZE;
const ROWS = Math.floor(HEIGHT / ROW_H);
const HEADER = 4; // terminal rows above the picture
const SROWS = ROWS - HEADER;
const SS = 3; // supersampling per cell
const TOP = HEADER * ROW_H;
const RAMP = " .,:;-~=+*xoO#%@";
const GREEN = "#3dff7a";

const TORSO_PATH = "M -50 -24 Q -62 -150 -52 -262 Q -44 -306 -10 -312 L 30 -308 Q 56 -292 60 -236 Q 64 -170 54 -96 Q 50 -50 46 -24 Z";
const HEAD_PATH = "M -48 -40 Q -46 -100 12 -104 Q 58 -102 66 -56 Q 70 -36 68 -22 L 84 4 Q 86 10 78 12 L 70 14 Q 72 22 68 26 Q 72 32 66 38 Q 66 56 50 60 Q 30 64 10 56 Q -20 44 -40 18 Q -54 -8 -48 -40 Z";
const HAIR_PATH = "M -50 -30 Q -60 -98 6 -110 Q 60 -112 70 -62 Q 50 -80 22 -76 Q 26 -60 10 -50 Q -4 -46 -14 -36 Q -26 -20 -36 0 Q -50 -8 -50 -30 Z";
const SHOE_PATH = `M -32 ${ANKLE_H - 8} Q -34 -12 -14 -16 L 24 -10 Q 62 -2 82 6 Q 100 12 98 ${ANKLE_H - 6} L 96 ${ANKLE_H - 4} L -30 ${ANKLE_H - 4} Z`;

const gray = (v: number) => {
  const c = Math.round(Math.max(0, Math.min(1, v)) * 255);
  return `rgb(${c},${c},${c})`;
};

/** Draws the scene as brightness into a 2D context whose user space is the 1080×1920 frame. */
const drawScene = (ctx: CanvasRenderingContext2D, t: number, camX: number, pose: Pose) => {
  ctx.fillStyle = gray(0.0);
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // ceiling + baseboard
  ctx.fillStyle = gray(0.12);
  ctx.fillRect(0, 0, WIDTH, 200);
  for (let X = Math.floor((camX - 1600) / 700) * 700; X < camX + 1600; X += 700) {
    ctx.fillStyle = gray(0.75);
    ctx.fillRect(wallX(X, camX) - 120, 182, 240, 16);
  }
  // wall items
  for (const it of WALL_ITEMS) {
    const x = wallX(it.wx, camX);
    if (x < -400 || x > WIDTH + 400) continue;
    if (it.kind === "window") {
      const { w, top, h } = WINDOW_GEOM;
      ctx.fillStyle = gray(0.5);
      ctx.fillRect(x - w / 2, top, w, h);
      ctx.fillStyle = gray(0.3);
      for (let i = 0; i < 5; i++) ctx.fillRect(x - w / 2 + i * 90 - ((camX * 0.28) % 90), top + h - 160 - (i % 3) * 70, 60, 160 + (i % 3) * 70);
      ctx.fillStyle = gray(0.85);
      ctx.fillRect(x - w / 2 - 10, top - 10, w + 20, 14);
      ctx.fillRect(x - w / 2 - 10, top + h - 4, w + 20, 14);
      ctx.fillRect(x - w / 2 - 10, top, 14, h);
      ctx.fillRect(x + w / 2 - 4, top, 14, h);
      ctx.fillRect(x - 6, top, 12, h);
      ctx.fillRect(x - w / 2, top + h * 0.38 - 6, w, 12);
    } else if (it.kind === "whiteboard") {
      ctx.fillStyle = gray(0.62);
      ctx.fillRect(x - 260, 540, 520, 340);
      ctx.fillStyle = gray(0.2);
      [0.32, 0.45, 0.4, 0.58, 0.7, 0.86].forEach((v, i) => ctx.fillRect(x - 170 + i * 63, 820 - v * 200, 36, v * 200));
    } else if (it.kind === "clock") {
      ctx.strokeStyle = gray(0.7);
      ctx.lineWidth = 16;
      ctx.beginPath(); ctx.arc(x, 430, 64, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 10;
      const a = ((37 + Math.floor(t)) * 6 * Math.PI) / 180;
      ctx.beginPath(); ctx.moveTo(x, 430); ctx.lineTo(x + Math.sin(a) * 50, 430 - Math.cos(a) * 50); ctx.stroke();
    } else if (it.kind === "cooler") {
      ctx.fillStyle = gray(0.4); ctx.fillRect(x - 55, WALL_BASE - 230, 110, 230);
      ctx.fillStyle = gray(0.62); ctx.fillRect(x - 60, WALL_BASE - 400, 120, 160);
    } else if (it.kind === "poster") {
      ctx.fillStyle = gray(0.55); ctx.fillRect(x - 110, 560, 220, 290);
      ctx.fillStyle = gray(0.12); ctx.beginPath(); ctx.arc(x, 680, 56, 0, Math.PI * 2); ctx.fill();
    } else if (it.kind === "door") {
      ctx.fillStyle = gray(0.3); ctx.fillRect(x - 112, WALL_BASE - 604, 224, 604);
    }
  }
  // floor with perspective seams
  ctx.fillStyle = gray(0.0);
  ctx.fillRect(0, WALL_BASE, WIDTH, HEIGHT - WALL_BASE);
  ctx.strokeStyle = gray(0.35);
  ctx.lineWidth = 8;
  for (let X = Math.floor((camX - 1400) / 220) * 220; X < camX + 1400; X += 220) {
    ctx.beginPath(); ctx.moveTo(sx(X, camX, F_WALL), WALL_BASE); ctx.lineTo(sx(X, camX, depthFactor(1920)), 1920); ctx.stroke();
  }
  ctx.fillStyle = gray(0.4); ctx.fillRect(0, WALL_BASE - 10, WIDTH, 12);
  // desks + plants
  for (const it of DESK_ITEMS) {
    const x = deskX(it.wx, camX);
    if (x < -400 || x > WIDTH + 400) continue;
    if (it.kind === "desk") {
      ctx.fillStyle = gray(0.45); ctx.fillRect(x - 196, DESK_TOP_Y - 18, 392, 22);
      ctx.fillStyle = gray(0.3); ctx.fillRect(x - 182, DESK_TOP_Y, 14, 250); ctx.fillRect(x + 70, DESK_TOP_Y + 14, 110, 210);
      ctx.fillStyle = gray(0.25); ctx.fillRect(x + MONITOR.dx - 10, MONITOR.y - 10, MONITOR.w + 20, MONITOR.h + 20);
      ctx.fillStyle = gray(0.82); ctx.fillRect(x + MONITOR.dx, MONITOR.y, MONITOR.w, MONITOR.h);
      ctx.fillStyle = gray(0.25); ctx.fillRect(x - 262, DESK_TOP_Y - 80, 74, 150);
    } else {
      ctx.fillStyle = gray(0.35);
      for (let i = 0; i < 9; i++) {
        ctx.save(); ctx.translate(x, 1310); ctx.rotate(((-60 + i * 15) * Math.PI) / 180);
        ctx.beginPath(); ctx.ellipse(0, -110, 18, 110, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = gray(0.5); ctx.fillRect(x - 60, 1300, 120, 120);
    }
  }
  // the worker
  const ox = WIDTH / 2 - camX;
  ctx.save();
  ctx.translate(ox, 0);
  const cap = (a: V, b: V, w: number, v: number) => {
    ctx.strokeStyle = gray(v); ctx.lineWidth = w; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  };
  const shoe = (ankle: V, angle: number, v: number) => {
    ctx.save(); ctx.translate(ankle.x, ankle.y); ctx.rotate((angle * Math.PI) / 180);
    ctx.fillStyle = gray(v); ctx.fill(new Path2D(SHOE_PATH)); ctx.restore();
  };
  const { hip, near, far, nearArm, farArm } = pose;
  cap(farArm.shoulder, farArm.elbow, 40, 0.5); cap(farArm.elbow, farArm.wrist, 32, 0.5);
  shoe(far.foot.ankle, far.foot.angle, 0.22);
  cap(hip, far.knee, 60, 0.45); cap(far.knee, far.foot.ankle, 48, 0.45);
  ctx.save(); ctx.translate(hip.x, hip.y); ctx.rotate((pose.lean * Math.PI) / 180);
  ctx.fillStyle = gray(0.45); ctx.beginPath(); ctx.ellipse(0, 0, 52, 40, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = gray(0.78); ctx.fill(new Path2D(TORSO_PATH));
  ctx.fillStyle = gray(0.35); ctx.fillRect(38, -290, 16, 180); // tie
  ctx.translate(18, -350); ctx.rotate((pose.headTilt * Math.PI) / 180);
  ctx.fillStyle = gray(0.95); ctx.fill(new Path2D(HEAD_PATH));
  ctx.fillStyle = gray(0.3); ctx.fill(new Path2D(HAIR_PATH));
  ctx.fillStyle = gray(0.05); ctx.beginPath(); ctx.arc(50, -22, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  shoe(near.foot.ankle, near.foot.angle, 0.3);
  cap(hip, near.knee, 64, 0.68); cap(near.knee, near.foot.ankle, 50, 0.68);
  cap(nearArm.shoulder, nearArm.elbow, 42, 0.85); cap(nearArm.elbow, nearArm.wrist, 34, 0.85);
  const sf = stackFrame(pose);
  ctx.save(); ctx.translate(sf.origin.x, sf.origin.y); ctx.rotate((sf.angle * Math.PI) / 180);
  const n = t >= SLIP_T ? SHEETS - 1 : SHEETS;
  ctx.fillStyle = gray(1); ctx.fillRect(-SHEET_W / 2, -n * SHEET_T - 10, SHEET_W, n * SHEET_T + 10);
  ctx.restore();
  ctx.fillStyle = gray(0.95); ctx.beginPath(); ctx.arc(nearArm.wrist.x + 12, nearArm.wrist.y, 20, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
};

const drawSheet = (ctx: CanvasRenderingContext2D, t: number, camX: number, v: number) => {
  if (t < SLIP_T) return;
  const q = sheetQuad(t);
  ctx.save();
  ctx.translate(WIDTH / 2 - camX, 0);
  ctx.fillStyle = gray(v); ctx.strokeStyle = gray(v); ctx.lineWidth = 14; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(q.a.x, q.a.y); ctx.lineTo(q.b.x, q.b.y); ctx.lineTo(q.c.x, q.c.y); ctx.lineTo(q.d.x, q.d.y); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
};

/** Rasterise into COLS×SROWS cells (supersampled), return per-cell brightness + sheet mask. */
const rasterise = (t: number, camX: number, pose: Pose) => {
  const cw = COLS * SS, ch = SROWS * SS;
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = cw; c.height = ch;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.setTransform(cw / WIDTH, 0, 0, ch / (HEIGHT - TOP), 0, (-TOP * ch) / (HEIGHT - TOP));
    return ctx;
  };
  const ctx = mk();
  drawScene(ctx, t, camX, pose);
  drawSheet(ctx, t, camX, 1);
  const mctx = mk();
  mctx.fillStyle = "#000"; mctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawSheet(mctx, t, camX, 1);
  const img = ctx.getImageData(0, 0, cw, ch).data;
  const mimg = mctx.getImageData(0, 0, cw, ch).data;
  const lum = new Float32Array(COLS * SROWS);
  const mask = new Float32Array(COLS * SROWS);
  for (let r = 0; r < SROWS; r++)
    for (let c = 0; c < COLS; c++) {
      let s = 0, m = 0;
      for (let y = 0; y < SS; y++)
        for (let x = 0; x < SS; x++) {
          const i = ((r * SS + y) * cw + (c * SS + x)) * 4;
          s += img[i]; m += mimg[i];
        }
      lum[r * COLS + c] = s / (SS * SS * 255);
      mask[r * COLS + c] = m / (SS * SS * 255);
    }
  return { lum, mask };
};

const typed = (s: string, t: number, t0: number, cps: number) => s.slice(0, Math.max(0, Math.floor((t - t0) * cps)));

export const AsciiWalk: React.FC = () => {
  const { frame, t, camX, pose } = useWalkScene();
  const { lum, mask } = useMemo(() => rasterise(t, camX, pose), [t, camX, pose]);

  const cmd = "user@office:~$ ./walk --docs 6";
  const cmdT0 = 0.15, cps = 26;
  const shown = typed(cmd, t, cmdT0, cps);
  const typingDone = shown.length === cmd.length;
  const cursor = Math.floor(t * 2.5) % 2 === 0 ? "█" : " ";
  const reveal = Math.floor(Math.max(0, Math.min(1, t / 0.45)) * SROWS); // rows drawn so far (boot-up wipe)
  const warnOn = t >= SLIP_T;
  const flashing = warnOn && t < SLIP_T + 1.1;
  const flashInv = flashing && Math.floor(frame / 4) % 2 === 0;

  const header = [
    <span key="c">{shown}{!typingDone && cursor}</span>,
    typingDone ? <span key="s" style={{ opacity: 0.75 }}>{typed("[walk] office.scene  80x" + SROWS + "  60fps  docs=6  ok", t, cmdT0 + cmd.length / cps + 0.1, 60)}</span> : null,
    warnOn ? (
      <span key="w" style={flashInv ? { background: GREEN, color: "#001a08" } : { color: "#d9ffe5" }}>
        {typed("!! WARN: sheet_01 detached", t, SLIP_T, 70)}
      </span>
    ) : null,
    typingDone ? <span key="p">{cursor}</span> : null,
  ];

  const rows: React.ReactNode[] = [];
  for (let r = 0; r < SROWS; r++) {
    if (r >= reveal) { rows.push(<div key={r}>&nbsp;</div>); continue; }
    const segs: React.ReactNode[] = [];
    let buf = "";
    let bufSheet = false;
    const flush = (k: number) => {
      if (!buf) return;
      segs.push(bufSheet && flashing
        ? <span key={k} style={flashInv ? { background: GREEN, color: "#001a08" } : { color: "#ffffff", textShadow: "0 0 8px #fff, 0 0 18px #7dff9f" }}>{buf}</span>
        : <span key={k}>{buf}</span>);
      buf = "";
    };
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      const v = Math.pow(lum[i], 1.5);
      const ch = RAMP[Math.min(RAMP.length - 1, Math.floor(v * (RAMP.length - 1) + 0.5))];
      const isSheet = mask[i] > 0.15;
      if (isSheet !== bufSheet) { flush(c); bufSheet = isSheet; }
      buf += ch === " " ? " " : ch;
    }
    flush(COLS);
    rows.push(<div key={r}>{segs}</div>);
  }

  const flicker = 0.93 + 0.04 * Math.sin(t * 50) + 0.03 * Math.sin(t * 131);
  return (
    <AbsoluteFill style={{ backgroundColor: "#010603" }}>
      <div style={{
        position: "absolute", inset: 0, fontFamily: "'DejaVu Sans Mono', monospace", fontSize: FONT_SIZE,
        lineHeight: `${ROW_H}px`, color: GREEN, whiteSpace: "pre", opacity: flicker,
        textShadow: `0 0 4px ${GREEN}, 0 0 12px rgba(61,255,122,0.55), 0 0 28px rgba(61,255,122,0.25)`,
      }}>
        {header.map((h, i) => <div key={`h${i}`}>{h ?? " "}</div>)}
        {rows}
      </div>
      {/* scanlines (slowly rolling), a brighter roll bar, vignette */}
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: "repeating-linear-gradient(to bottom, rgba(0,0,0,0.42) 0px, rgba(0,0,0,0.42) 2px, transparent 2px, transparent 5px)",
        backgroundPositionY: `${(t * 12) % 5}px`,
      }} />
      <div style={{
        position: "absolute", left: 0, right: 0, height: 260, top: ((t / 2.4) % 1) * (HEIGHT + 260) - 260,
        background: "linear-gradient(to bottom, transparent, rgba(120,255,160,0.07), transparent)",
      }} />
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 85%, rgba(0,0,0,0.9) 100%)",
      }} />
    </AbsoluteFill>
  );
};
