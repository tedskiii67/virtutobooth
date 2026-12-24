// 2D canvas overlays: the sticker registry, light fx (sparkles, halo, neon heart,
// camcorder, caption, date) and where everything goes on a photo. The die-cut sticker
// art itself lives in ./stickers.

import { drawHalo, drawSticker, drawViewfinder, type StickerArt } from "./stickers";

export const OVERLAY_LABELS = [
  // die-cut sticker sheet
  { key: "cross", label: "jewel cross", group: "sticker" },
  { key: "wingHeart", label: "winged heart", group: "sticker" },
  { key: "liquidHeart", label: "chrome heart", group: "sticker" },
  { key: "pixelHeart", label: "8-bit heart", group: "sticker" },
  { key: "bow", label: "satin bow", group: "sticker" },
  { key: "butterfly", label: "butterfly", group: "sticker" },
  { key: "star", label: "star charm", group: "sticker" },
  { key: "teddy", label: "teddy", group: "sticker" },
  { key: "phone", label: "flip phone", group: "sticker" },
  { key: "tv", label: "mini crt", group: "sticker" },
  { key: "disc", label: "holo cd", group: "sticker" },
  // light fx
  { key: "sparkles", label: "stardust", group: "fx" },
  { key: "halo", label: "halo", group: "fx" },
  { key: "neon", label: "neon heart", group: "fx" },
  { key: "viewfinder", label: "camcorder", group: "fx" },
  { key: "caption", label: "text on photo", group: "fx" },
  { key: "date", label: "date stamp", group: "fx" },
] as const;

export type OverlayKey = (typeof OVERLAY_LABELS)[number]["key"];
export type Overlays = Record<OverlayKey, boolean>;

export const DEFAULT_OVERLAYS: Overlays = Object.fromEntries(
  OVERLAY_LABELS.map(({ key }) => [key, key === "sparkles"]),
) as Overlays;

/** Stickers that sit in the border slots. */
const SLOT_STICKERS: { key: OverlayKey; art: StickerArt; scale: number }[] = [
  { key: "cross", art: "cross", scale: 1.05 },
  { key: "wingHeart", art: "wingHeart", scale: 1.15 },
  { key: "liquidHeart", art: "liquidHeart", scale: 0.9 },
  { key: "pixelHeart", art: "pixelHeart", scale: 0.8 },
  { key: "bow", art: "bow", scale: 0.95 },
  { key: "butterfly", art: "butterfly", scale: 0.9 },
  { key: "star", art: "star", scale: 0.8 },
  { key: "teddy", art: "teddy", scale: 1 },
  { key: "phone", art: "phone", scale: 1 },
  { key: "tv", art: "tv", scale: 1 },
  { key: "disc", art: "disc", scale: 0.9 },
];

// Border slots, ordered so consecutive picks land far apart. [x, y, rotation]
const SLOTS: [number, number, number][] = [
  [0.13, 0.15, -0.22], // 0 top-left
  [0.87, 0.85, -0.18], // 1 bottom-right
  [0.87, 0.15, 0.2], // 2 top-right
  [0.13, 0.85, 0.16], // 3 bottom-left
  [0.09, 0.5, -0.12], // 4 left
  [0.91, 0.5, 0.12], // 5 right
  [0.35, 0.09, 0.1], // 6 top
  [0.65, 0.91, -0.08], // 7 bottom
  [0.65, 0.09, -0.1], // 8 top
  [0.35, 0.91, 0.1], // 9 bottom
  [0.09, 0.32, 0.14], // 10
  [0.91, 0.68, -0.14], // 11
  [0.91, 0.32, -0.1], // 12
  [0.09, 0.68, 0.12], // 13
];

export function rng(seed: number) {
  let a = Math.floor(seed * 2654435761) >>> 0 || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Resolves a next/font CSS variable to a family list usable in ctx.font. */
export function fontVar(name: string, fallback: string) {
  if (typeof document === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function sparkleShape(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const k = r * 0.16;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + k, y - k, x + r, y);
  ctx.quadraticCurveTo(x + k, y + k, x, y + r);
  ctx.quadraticCurveTo(x - k, y + k, x - r, y);
  ctx.quadraticCurveTo(x - k, y - k, x, y - r);
  ctx.closePath();
}

export function drawSparkles(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, time = 0) {
  const r = rng(seed + 11);
  const u = Math.min(w, h);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  // fine dust
  for (let i = 0; i < 70; i++) {
    const x = r() * w;
    const y = r() * h;
    const tw = 0.5 + 0.5 * Math.sin(time * (1.5 + r() * 3) + r() * 6.28);
    const s = (0.6 + r() * 1.8) * (u / 600);
    ctx.globalAlpha = 0.25 + 0.6 * tw;
    ctx.fillStyle = r() > 0.7 ? "#ffd6fb" : "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.fill();
  }
  // twinkle stars
  for (let i = 0; i < 9; i++) {
    const x = r() * w;
    const y = r() * h;
    const ph = r() * 6.28;
    const sp = 1 + r() * 2.5;
    const tw = 0.55 + 0.45 * Math.sin(time * sp + ph);
    const size = (6 + r() * 16) * (u / 600) * (0.6 + 0.4 * tw);
    ctx.globalAlpha = 0.5 + 0.5 * tw;
    ctx.shadowColor = "#ffc4f4";
    ctx.shadowBlur = size * 1.6;
    ctx.fillStyle = "#ffffff";
    sparkleShape(ctx, x, y, size);
    ctx.fill();
  }
  ctx.restore();
}

function crossPath(ctx: CanvasRenderingContext2D) {
  // unit cross, centred at 0, height ~2.1
  ctx.beginPath();
  // shaft
  ctx.moveTo(-0.07, -0.72);
  ctx.lineTo(0.07, -0.72);
  ctx.lineTo(0.07, 0.92);
  ctx.lineTo(0, 1.1);
  ctx.lineTo(-0.07, 0.92);
  ctx.closePath();
  // top finial diamond
  ctx.moveTo(0, -1.05);
  ctx.lineTo(0.14, -0.84);
  ctx.lineTo(0, -0.64);
  ctx.lineTo(-0.14, -0.84);
  ctx.closePath();
  // drooping arms
  ctx.moveTo(-0.07, -0.47);
  ctx.quadraticCurveTo(-0.42, -0.5, -0.56, -0.2);
  ctx.lineTo(-0.47, -0.17);
  ctx.quadraticCurveTo(-0.36, -0.36, -0.07, -0.33);
  ctx.closePath();
  ctx.moveTo(0.07, -0.47);
  ctx.quadraticCurveTo(0.42, -0.5, 0.56, -0.2);
  ctx.lineTo(0.47, -0.17);
  ctx.quadraticCurveTo(0.36, -0.36, 0.07, -0.33);
  ctx.closePath();
  // arm tips
  for (const sx of [-1, 1]) {
    ctx.moveTo(sx * 0.515, -0.32);
    ctx.lineTo(sx * 0.62, -0.18);
    ctx.lineTo(sx * 0.515, -0.03);
    ctx.lineTo(sx * 0.41, -0.18);
    ctx.closePath();
  }
}

export function drawCross(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, time = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size, size);
  ctx.globalCompositeOperation = "screen";
  // chromatic ghosts
  const jitter = 0.025 + 0.015 * Math.sin(time * 7);
  for (const [dx, col] of [[-jitter, "rgba(0,240,255,0.75)"], [jitter, "rgba(255,40,200,0.75)"]] as const) {
    ctx.save();
    ctx.translate(dx, 0);
    ctx.fillStyle = col;
    crossPath(ctx);
    ctx.fill();
    ctx.restore();
  }
  // chrome body
  const g = ctx.createLinearGradient(-0.6, -1, 0.6, 1.1);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.25, "#c9b8ff");
  g.addColorStop(0.45, "#f7f0ff");
  g.addColorStop(0.6, "#8f84d8");
  g.addColorStop(0.8, "#fde6ff");
  g.addColorStop(1, "#a6c8ff");
  ctx.shadowColor = "#b9a2ff";
  ctx.shadowBlur = 30;
  ctx.fillStyle = g;
  crossPath(ctx);
  ctx.fill();
  // jewels
  ctx.shadowBlur = 8;
  ctx.shadowColor = "#ffffff";
  const jewels = [-0.84, -0.4, -0.15, 0.1, 0.35, 0.6, 0.85];
  jewels.forEach((y, i) => {
    ctx.fillStyle = i % 2 ? "#ff9be8" : "#9fe9ff";
    ctx.beginPath();
    ctx.arc(0, y, 0.035, 0, Math.PI * 2);
    ctx.fill();
  });
  for (const sx of [-1, 1]) {
    ctx.fillStyle = "#ffd1f7";
    ctx.beginPath();
    ctx.arc(sx * 0.515, -0.18, 0.04, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function heartPath(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(0, 0.35);
  ctx.bezierCurveTo(-0.9, -0.25, -0.45, -0.95, 0, -0.45);
  ctx.bezierCurveTo(0.45, -0.95, 0.9, -0.25, 0, 0.35);
  ctx.closePath();
}

export function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, rot = 0, time = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(size, size);
  const flick = 0.85 + 0.15 * Math.sin(time * 11) * Math.sin(time * 3.1);
  ctx.globalAlpha = flick;
  ctx.lineJoin = "round";
  ctx.shadowColor = "#ff2d6f";
  ctx.shadowBlur = 25;
  ctx.strokeStyle = "#ff3d6e";
  ctx.lineWidth = 0.13;
  heartPath(ctx);
  ctx.stroke();
  ctx.shadowBlur = 6;
  ctx.strokeStyle = "#ffd0db";
  ctx.lineWidth = 0.045;
  heartPath(ctx);
  ctx.stroke();
  ctx.restore();
}

export function drawChromeText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  size: number,
  family: string,
  maxW?: number,
) {
  if (!text) return;
  ctx.save();
  ctx.font = `700 ${size}px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (maxW) {
    const m = ctx.measureText(text).width;
    if (m > maxW) {
      const s = maxW / m;
      ctx.font = `700 ${size * s}px ${family}`;
      size *= s;
    }
  }
  ctx.globalCompositeOperation = "screen";
  const o = Math.max(1.5, size * 0.045);
  ctx.fillStyle = "rgba(0,235,255,0.85)";
  ctx.fillText(text, cx - o, cy);
  ctx.fillStyle = "rgba(255,50,190,0.85)";
  ctx.fillText(text, cx + o, cy);
  ctx.globalCompositeOperation = "source-over";
  const g = ctx.createLinearGradient(0, cy - size / 2, 0, cy + size / 2);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.45, "#e9e1ff");
  g.addColorStop(0.55, "#b9a8ff");
  g.addColorStop(1, "#ffffff");
  ctx.shadowColor = "rgba(190,170,255,0.95)";
  ctx.shadowBlur = size * 0.45;
  ctx.fillStyle = g;
  ctx.fillText(text, cx, cy);
  ctx.restore();
}

export function drawDateStamp(ctx: CanvasRenderingContext2D, w: number, h: number, family: string, date = new Date()) {
  const yy = String(date.getFullYear()).slice(2);
  const mm = String(date.getMonth() + 1).padStart(2, " ");
  const dd = String(date.getDate()).padStart(2, " ");
  const text = `'${yy}  ${mm}  ${dd}`;
  const size = Math.round(h * 0.075);
  ctx.save();
  ctx.font = `${size}px ${family}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.shadowColor = "#ff7a1a";
  ctx.shadowBlur = size * 0.5;
  ctx.fillStyle = "#ffb15c";
  ctx.fillText(text, w - w * 0.05, h - h * 0.06);
  ctx.restore();
}

export type OverlayCtx = {
  overlays: Overlays;
  caption: string;
  serif: string;
  mono: string;
  seed: number;
  time?: number;
  date?: Date;
};


/** Draws every enabled overlay onto a w × h photo frame. Stickers get one border slot each
 *  (light fx reserve the slots they'd collide with), so nothing piles up; the per-shot seed
 *  rotates which sticker lands where, so photos in a strip don't look copy-pasted. */
export function drawOverlays(ctx: CanvasRenderingContext2D, w: number, h: number, c: OverlayCtx) {
  const { overlays: o, seed } = c;
  const t = c.time ?? 0;
  const u = Math.min(w, h);
  const size = u * 0.17;

  // --- light fx under the stickers ---
  if (o.halo) drawHalo(ctx, w / 2, h * 0.1, u * 0.17, t);
  if (o.neon) drawHeart(ctx, w * 0.84, h * 0.17, u * 0.12, 0.18, t);

  // --- slot stickers ---
  const reserved = new Set<number>();
  if (o.viewfinder) [0, 2, 3].forEach((i) => reserved.add(i));
  if (o.date) reserved.add(1);
  if (o.halo) [6, 8].forEach((i) => reserved.add(i));
  if (o.neon) reserved.add(2);
  const free = SLOTS.map((_, i) => i).filter((i) => !reserved.has(i));
  const active = SLOT_STICKERS.filter((s) => o[s.key]);
  if (active.length && free.length) {
    const perType = active.length <= 2 ? 3 : active.length <= 4 ? 2 : 1;
    const picks: (typeof SLOT_STICKERS)[number][] = [];
    for (let k = 0; k < perType; k++) picks.push(...active);
    const offset = Math.floor(Math.abs(seed) * 7) % active.length;
    const jitter = rng(seed + 5);
    picks.slice(0, free.length).forEach((st, i) => {
      const pick = picks[(i + offset) % picks.length] ?? st;
      const [nx, ny, rot] = SLOTS[free[i]];
      const bob = Math.sin(t * 1.6 + i * 1.3) * u * 0.006;
      const sway = Math.sin(t * 1.2 + i) * 0.03;
      const sx = pick.art === "butterfly" ? 0.82 + 0.18 * Math.cos(t * 6 + i) : 1;
      drawSticker(ctx, pick.art, w * nx, h * ny + bob, size * pick.scale, rot + sway + (jitter() - 0.5) * 0.12, sx, 1);
    });
  }

  // --- light fx on top ---
  if (o.sparkles) drawSparkles(ctx, w, h, seed, t);
  if (o.caption && c.caption) drawChromeText(ctx, c.caption.toUpperCase(), w / 2, h * 0.5, u * 0.13, c.serif, w * 0.86);
  if (o.viewfinder) drawViewfinder(ctx, w, h, c.mono, t);
  if (o.date) drawDateStamp(ctx, w, h, c.mono, c.date);
}

/** Draws one sticker / fx centred in an s × s square, for the sticker picker. */
export function drawStickerIcon(ctx: CanvasRenderingContext2D, key: OverlayKey, s: number, serif: string, mono: string) {
  ctx.clearRect(0, 0, s, s);
  const slot = SLOT_STICKERS.find((x) => x.key === key);
  if (slot) return drawSticker(ctx, slot.art, s / 2, s / 2, s * 0.72);
  switch (key) {
    case "sparkles":
      return drawSparkles(ctx, s, s, 3, 0.6);
    case "halo":
      return drawHalo(ctx, s / 2, s / 2, s * 0.32);
    case "neon":
      return drawHeart(ctx, s / 2, s * 0.56, s * 0.58);
    case "viewfinder":
      return drawViewfinder(ctx, s, s, mono, 0);
    case "caption":
      return drawChromeText(ctx, "Aa", s / 2, s * 0.52, s * 0.5, serif);
    case "date": {
      ctx.save();
      ctx.font = `${Math.round(s * 0.3)}px ${mono}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "#ff7a1a";
      ctx.shadowBlur = s * 0.12;
      ctx.fillStyle = "#ffb15c";
      ctx.fillText("'26 12", s / 2, s * 0.52);
      ctx.restore();
      return;
    }
  }
}
