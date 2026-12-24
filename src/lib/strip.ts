import { exportRenderer } from "./renderer";
import type { FilterParams } from "./presets";
import { drawChromeText, drawCross, drawHeart, drawOverlays, drawSparkles, rng, type Overlays } from "./overlays";

export type LayoutId = "strip4" | "strip3" | "grid4" | "tvwall" | "single";
export type ThemeId = "neonroom" | "midnight" | "cloud" | "void" | "pearl";

export const LAYOUTS: { id: LayoutId; name: string; shots: number; aspect: number; hint: string }[] = [
  { id: "strip4", name: "classic strip", shots: 4, aspect: 4 / 3, hint: "4 shots · 2×6" },
  { id: "strip3", name: "mini strip", shots: 3, aspect: 4 / 3, hint: "3 shots" },
  { id: "grid4", name: "2×2 grid", shots: 4, aspect: 3 / 4, hint: "4 portrait shots" },
  { id: "tvwall", name: "tv wall", shots: 4, aspect: 4 / 3, hint: "4 crt screens" },
  { id: "single", name: "polaroid", shots: 1, aspect: 4 / 5, hint: "1 shot" },
];

export const THEMES: { id: ThemeId; name: string; swatch: string }[] = [
  { id: "neonroom", name: "neon room", swatch: "linear-gradient(135deg,#ff5fc8,#7a1460)" },
  { id: "midnight", name: "midnight", swatch: "linear-gradient(135deg,#2a1d8f,#05061c)" },
  { id: "cloud", name: "sky heaven", swatch: "linear-gradient(135deg,#d9f3ff,#2f63ff)" },
  { id: "void", name: "black void", swatch: "linear-gradient(135deg,#1b1b22,#000)" },
  { id: "pearl", name: "pearl", swatch: "linear-gradient(135deg,#fff,#e6dcff 50%,#dff4ff)" },
];

export function layoutById(id: LayoutId) {
  return LAYOUTS.find((l) => l.id === id)!;
}

export type Shot = { canvas: HTMLCanvasElement; seed: number };

export type ComposeOpts = {
  layout: LayoutId;
  theme: ThemeId;
  params: FilterParams;
  /** optional per-shot looks; falls back to `params` */
  shotParams?: FilterParams[];
  overlays: Overlays;
  /** optional per-shot sticker sets; falls back to `overlays` */
  shotOverlays?: Overlays[];
  caption: string;
  serif: string;
  mono: string;
  date: Date;
};

type Theme = {
  text: string;
  sub: string;
  glow: string;
  border: string;
  borderGlow: string;
  bg: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
};

function cloudBlob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,255,255,${a})`);
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

const THEME_DEF: Record<ThemeId, Theme> = {
  neonroom: {
    text: "#fff4fb",
    sub: "#ffd1f0",
    glow: "#ff3fb4",
    border: "#ffe3f6",
    borderGlow: "rgba(255,80,200,0.8)",
    bg: (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#ff66c9");
      g.addColorStop(0.5, "#d4178f");
      g.addColorStop(1, "#5c0b45");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const rg = ctx.createRadialGradient(w * 0.5, h * 0.1, 0, w * 0.5, h * 0.1, w);
      rg.addColorStop(0, "rgba(255,220,245,0.5)");
      rg.addColorStop(1, "rgba(255,220,245,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 0.18;
      drawCross(ctx, w * 0.85, h * 0.93, w * 0.08);
      drawHeart(ctx, w * 0.14, h * 0.94, w * 0.06, -0.3);
      ctx.globalAlpha = 1;
    },
  },
  midnight: {
    text: "#eef1ff",
    sub: "#a9b6ff",
    glow: "#4d6bff",
    border: "#dfe5ff",
    borderGlow: "rgba(90,120,255,0.85)",
    bg: (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#05061c");
      g.addColorStop(0.55, "#1a1270");
      g.addColorStop(1, "#05061c");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      drawSparkles(ctx, w, h, 7.7, 1.3);
    },
  },
  cloud: {
    text: "#ffffff",
    sub: "#e6f4ff",
    glow: "#1f56ff",
    border: "#ffffff",
    borderGlow: "rgba(120,190,255,0.9)",
    bg: (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#b9e6ff");
      g.addColorStop(0.45, "#3f86ff");
      g.addColorStop(1, "#0a24b8");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const r = rng(42);
      for (let i = 0; i < 38; i++) {
        cloudBlob(ctx, r() * w, r() * h, w * (0.12 + r() * 0.25), 0.18 + r() * 0.25);
      }
    },
  },
  void: {
    text: "#f4fbff",
    sub: "#8ef3ff",
    glow: "#00e5ff",
    border: "#1d1d26",
    borderGlow: "rgba(0,229,255,0.45)",
    bg: (ctx, w, h) => {
      ctx.fillStyle = "#030305";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,255,255,0.025)";
      for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
    },
  },
  pearl: {
    text: "#3b2a7a",
    sub: "#8a76c9",
    glow: "#c7b5ff",
    border: "#ffffff",
    borderGlow: "rgba(200,180,255,0.9)",
    bg: (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#fffaff");
      g.addColorStop(0.3, "#eadfff");
      g.addColorStop(0.55, "#ffe8f6");
      g.addColorStop(0.8, "#dff3ff");
      g.addColorStop(1, "#f6f0ff");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const r = rng(9);
      ctx.fillStyle = "rgba(120,90,200,0.05)";
      for (let i = 0; i < 2500; i++) ctx.fillRect(r() * w, r() * h, 1.5, 1.5);
    },
  },
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Renders one shot through the filter + overlays into its own canvas. */
export function renderShot(shot: Shot, w: number, h: number, o: Omit<ComposeOpts, "layout" | "theme">) {
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const ctx = out.getContext("2d")!;
  const gl = exportRenderer().render(shot.canvas, shot.canvas.width, shot.canvas.height, w, h, o.params, {
    seed: shot.seed,
    time: shot.seed * 3.7,
  });
  ctx.drawImage(gl, 0, 0);
  drawOverlays(ctx, w, h, {
    overlays: o.overlays,
    caption: o.caption,
    serif: o.serif,
    mono: o.mono,
    seed: shot.seed,
    time: shot.seed * 2.3,
    date: o.date,
  });
  return out;
}

function drawTV(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, photo: HTMLCanvasElement) {
  const bez = w * 0.07;
  const side = w * 0.2;
  const bw = w + bez * 2 + side;
  const bh = h + bez * 2;
  // cabinet
  const g = ctx.createLinearGradient(x, y, x, y + bh);
  g.addColorStop(0, "#2a2530");
  g.addColorStop(1, "#0e0c12");
  ctx.fillStyle = g;
  roundRect(ctx, x, y, bw, bh, w * 0.05);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // screen
  const sx = x + bez;
  const sy = y + bez;
  ctx.save();
  ctx.shadowColor = "rgba(140,170,255,0.9)";
  ctx.shadowBlur = w * 0.08;
  roundRect(ctx, sx, sy, w, h, w * 0.08);
  ctx.fillStyle = "#000";
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, sx, sy, w, h, w * 0.08);
  ctx.clip();
  ctx.drawImage(photo, sx, sy, w, h);
  const glass = ctx.createRadialGradient(sx + w * 0.3, sy + h * 0.2, 0, sx + w * 0.5, sy + h * 0.5, w * 0.75);
  glass.addColorStop(0, "rgba(255,255,255,0.18)");
  glass.addColorStop(0.5, "rgba(255,255,255,0.02)");
  glass.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = glass;
  ctx.fillRect(sx, sy, w, h);
  ctx.restore();
  // knobs
  const kx = sx + w + bez + side / 2 - bez * 0.3;
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = "#3a3440";
    ctx.beginPath();
    ctx.arc(kx, y + bh * (0.25 + i * 0.25), side * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#14121a";
    ctx.fillRect(kx - side * 0.04, y + bh * (0.25 + i * 0.25) - side * 0.18, side * 0.08, side * 0.36);
  }
  ctx.fillStyle = "#18161d";
  for (let i = 0; i < 5; i++) ctx.fillRect(kx - side * 0.25, y + bh * 0.68 + i * side * 0.12, side * 0.5, side * 0.05);
  return { bw, bh };
}

export function composeStrip(shots: (Shot | null | undefined)[], o: ComposeOpts) {
  const L = layoutById(o.layout);
  const T = THEME_DEF[o.theme];
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;

  let pw: number, ph: number, cols: number, rows: number, pad: number, gap: number, footer: number, top: number;
  if (o.layout === "strip4" || o.layout === "strip3") {
    pw = 900; ph = Math.round(pw / L.aspect); cols = 1; rows = L.shots; pad = 60; gap = 34; footer = 300; top = 60;
  } else if (o.layout === "grid4") {
    pw = 640; ph = Math.round(pw / L.aspect); cols = 2; rows = 2; pad = 70; gap = 30; footer = 300; top = 70;
  } else if (o.layout === "tvwall") {
    pw = 640; ph = Math.round(pw / L.aspect); cols = 2; rows = 2; pad = 70; gap = 40; footer = 300; top = 70;
  } else {
    pw = 1000; ph = Math.round(pw / L.aspect); cols = 1; rows = 1; pad = 70; gap = 0; footer = 330; top = 70;
  }

  const tvExtra = o.layout === "tvwall" ? { w: pw * 0.07 * 2 + pw * 0.2, h: pw * 0.07 * 2 } : { w: 0, h: 0 };
  const cellW = pw + tvExtra.w;
  const cellH = ph + tvExtra.h;
  canvas.width = Math.round(pad * 2 + cols * cellW + (cols - 1) * gap);
  canvas.height = Math.round(top + rows * cellH + (rows - 1) * gap + footer);
  const W = canvas.width;
  const H = canvas.height;

  T.bg(ctx, W, H);

  const renderOpts = {
    params: o.params,
    overlays: o.overlays,
    caption: o.caption,
    serif: o.serif,
    mono: o.mono,
    date: o.date,
  };

  for (let i = 0; i < L.shots; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const x = pad + c * (cellW + gap);
    const y = top + r * (cellH + gap);
    const shot = shots[i];
    if (!shot) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(x, y, pw, ph);
      continue;
    }
    const photo = renderShot(shot, pw, ph, { ...renderOpts, params: o.shotParams?.[i] ?? o.params, overlays: o.shotOverlays?.[i] ?? o.overlays });
    if (o.layout === "tvwall") {
      drawTV(ctx, x, y, pw, ph, photo);
    } else {
      ctx.save();
      ctx.shadowColor = T.borderGlow;
      ctx.shadowBlur = 28;
      ctx.fillStyle = T.border;
      const b = o.layout === "single" ? 14 : 8;
      roundRect(ctx, x - b, y - b, pw + b * 2, ph + b * 2, 10);
      ctx.fill();
      ctx.restore();
      ctx.drawImage(photo, x, y);
    }
  }

  // footer text
  const fy = H - footer;
  const caption = o.caption || "virtutobooth";
  if (o.theme === "pearl") {
    ctx.save();
    ctx.font = `italic 400 ${Math.round(Math.min(96, W * 0.09))}px ${o.serif}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = T.glow;
    ctx.shadowBlur = 20;
    ctx.fillStyle = T.text;
    ctx.fillText(caption, W / 2, fy + footer * 0.4, W * 0.88);
    ctx.restore();
  } else {
    drawChromeText(ctx, caption, W / 2, fy + footer * 0.4, Math.min(92, W * 0.085), o.serif, W * 0.88);
  }

  const d = o.date;
  const stamp = `${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}.${d.getFullYear()}`;
  ctx.save();
  ctx.font = `${Math.round(Math.min(40, W * 0.036))}px ${o.mono}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = T.sub;
  ctx.shadowColor = T.glow;
  ctx.shadowBlur = 12;
  ctx.fillText(`✦ VIRTUTOBOOTH ✦  ${stamp}`, W / 2, fy + footer * 0.72);
  ctx.restore();

  return canvas;
}
