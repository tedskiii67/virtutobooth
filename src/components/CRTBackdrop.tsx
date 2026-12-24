"use client";

import { useEffect, useRef } from "react";
import { SAMPLE_SRC } from "@/lib/sample";

/**
 * Site-wide backdrop: a dark room full of stacked CRT sets. Two piles of TVs lean in from the
 * sides (sharp), a wall of small sets fills the back (blurred), and every screen plays its own
 * channel — electric-blue glow, pink wash, static, colour bars, the sample photo, "no signal".
 * Bodies and glass are pre-rendered per resize; only the screens are redrawn, at ~12fps.
 */

type Kind = "blue" | "pink" | "static" | "bars" | "photo" | "signal" | "off" | "heart";
type TV = {
  x: number;
  y: number;
  w: number;
  h: number;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  style: 0 | 1 | 2;
  silver: boolean;
  antenna: boolean;
  kind: Kind;
  tint: 0 | 1;
  next: number;
  glitchUntil: number;
  phase: number;
  label: string;
};
type Ctx = CanvasRenderingContext2D;

const FRONT_KINDS: [Kind, number][] = [
  ["blue", 3.2], ["pink", 2], ["photo", 2.2], ["static", 1.4], ["signal", 1.1], ["heart", 1], ["bars", 0.6], ["off", 0.7],
];
const BACK_KINDS: [Kind, number][] = [
  ["blue", 3], ["pink", 2], ["static", 2], ["off", 2.2], ["photo", 0.8], ["bars", 0.4],
];
const LABELS = ["NO SIGNAL", "CH 03", "▶ PLAY", "AV 1", "CH 12", "SEARCHING", "♡", "VIDEO 2"];
const BLUE = ["#0a22d8", "#2d6bff", "#8fd6ff"];
const PINK = ["#c4129a", "#ff4fd8", "#ffc4f4"];

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(r: () => number, table: [Kind, number][]): Kind {
  const total = table.reduce((s, [, w]) => s + w, 0);
  let v = r() * total;
  for (const [k, w] of table) if ((v -= w) <= 0) return k;
  return table[0][0];
}

function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function makeTV(r: () => number, x: number, y: number, w: number, h: number, table: [Kind, number][]): TV {
  const style = (r() < 0.45 ? 0 : r() < 0.6 ? 1 : 2) as TV["style"];
  let sx: number, sy: number, sw: number, sh: number;
  if (style === 1) {
    sx = x + w * 0.07;
    sy = y + h * 0.11;
    sw = w * 0.66;
    sh = h * 0.78;
  } else if (style === 2) {
    sx = x + w * 0.09;
    sy = y + h * 0.08;
    sw = w * 0.82;
    sh = h * 0.68;
  } else {
    const b = w * 0.085;
    sx = x + b;
    sy = y + b * 0.85;
    sw = w - b * 2;
    sh = h - b * 0.85 - b * 1.55;
  }
  return {
    x, y, w, h, sx, sy, sw, sh, style,
    silver: r() < 0.16,
    antenna: false,
    kind: pick(r, table),
    tint: r() < 0.55 ? 0 : 1,
    next: 2 + r() * 10,
    glitchUntil: 0,
    phase: r(),
    label: LABELS[Math.floor(r() * LABELS.length)],
  };
}

/** Two leaning piles of big sets, one per side; inner columns are shorter. */
function layoutFront(W: number, H: number): TV[] {
  const r = mulberry(7);
  const tvs: TV[] = [];
  const f = Math.max(W < 640 ? 74 : 96, Math.min(210, W * 0.12));
  const cols = W < 640 ? 1 : W > 1500 ? 3 : 2;
  for (const side of [-1, 1] as const) {
    let edge = side < 0 ? -f * 0.12 : W + f * 0.12;
    for (let c = 0; c < cols; c++) {
      const colW = f * (c === 0 ? 1.18 : 1 - c * 0.12);
      const topLimit = H * (c === 0 ? 0.02 : 0.34 + c * 0.2) + (side > 0 ? f * 0.25 : 0);
      let bottom = H + f * 0.12;
      let first = true;
      const column: TV[] = [];
      while (bottom > topLimit) {
        const w = colW * (0.8 + r() * 0.26);
        const h = w * (0.72 + r() * 0.12);
        const slack = colW - w;
        const x = side < 0 ? edge + slack * r() : edge - colW + slack * r();
        const y = bottom - h;
        column.push(makeTV(r, x, y, w, h, FRONT_KINDS));
        bottom = y - (first ? 3 : 2 + r() * 4);
        first = false;
      }
      if (column.length) column[column.length - 1].antenna = r() < 0.75;
      tvs.push(...column);
      edge += side * colW * 0.97;
    }
  }
  return tvs;
}

/** Back wall of small sets, row on row, filling the room. */
function layoutBack(W: number, H: number): TV[] {
  const r = mulberry(31);
  const tvs: TV[] = [];
  const s = Math.max(64, Math.min(120, W * 0.07));
  let y = H + s * 0.2;
  let row = 0;
  while (y > -s) {
    const h0 = s * 0.78;
    let x = -s * (0.2 + (row % 2) * 0.5);
    while (x < W + s) {
      const w = s * (0.78 + r() * 0.45);
      const h = Math.min(h0, w * 0.8);
      tvs.push(makeTV(r, x, y - h, w, h, BACK_KINDS));
      x += w + 3 + r() * 6;
    }
    y -= h0 + 4;
    row++;
  }
  return tvs;
}

function drawBody(ctx: Ctx, tv: TV) {
  const { x, y, w, h } = tv;
  const rad = w * 0.06;
  if (tv.antenna) {
    ctx.strokeStyle = "#5d5868";
    ctx.lineWidth = Math.max(1.2, w * 0.012);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + 2);
    ctx.lineTo(x + w * 0.22, y - h * 0.42);
    ctx.moveTo(x + w * 0.5, y + 2);
    ctx.lineTo(x + w * 0.8, y - h * 0.36);
    ctx.stroke();
    ctx.fillStyle = "#2a2631";
    rr(ctx, x + w * 0.4, y - h * 0.07, w * 0.2, h * 0.09, h * 0.04);
    ctx.fill();
  }
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (tv.silver) {
    g.addColorStop(0, "#9b97a6");
    g.addColorStop(0.5, "#6d6979");
    g.addColorStop(1, "#45414f");
  } else {
    g.addColorStop(0, "#34303d");
    g.addColorStop(0.55, "#1d1a24");
    g.addColorStop(1, "#110f16");
  }
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, rad);
  ctx.fill();
  // top rim light + dark seam
  ctx.strokeStyle = tv.silver ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.09)";
  ctx.lineWidth = 1;
  rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, rad);
  ctx.stroke();
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(x + rad, y + h - 2, w - rad * 2, 2);

  // bezel around the tube
  const b = Math.min(tv.sw, tv.sh) * 0.05;
  ctx.fillStyle = tv.silver ? "#3a3744" : "#0c0a10";
  rr(ctx, tv.sx - b, tv.sy - b, tv.sw + b * 2, tv.sh + b * 2, Math.min(tv.sw, tv.sh) * 0.17);
  ctx.fill();
  ctx.fillStyle = "#020104";
  rr(ctx, tv.sx, tv.sy, tv.sw, tv.sh, Math.min(tv.sw, tv.sh) * 0.14);
  ctx.fill();

  // controls
  const knob = (cx: number, cy: number, rad2: number) => {
    const kg = ctx.createRadialGradient(cx - rad2 * 0.3, cy - rad2 * 0.3, 0, cx, cy, rad2);
    kg.addColorStop(0, tv.silver ? "#e9e6f0" : "#5a5566");
    kg.addColorStop(1, tv.silver ? "#5b5866" : "#16131b");
    ctx.fillStyle = kg;
    ctx.beginPath();
    ctx.arc(cx, cy, rad2, 0, Math.PI * 2);
    ctx.fill();
  };
  if (tv.style === 1) {
    const px = tv.sx + tv.sw + w * 0.05;
    const pw = x + w - px - w * 0.05;
    knob(px + pw / 2, y + h * 0.24, pw * 0.3);
    knob(px + pw / 2, y + h * 0.46, pw * 0.24);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    for (let i = 0; i < 5; i++) ctx.fillRect(px + pw * 0.15, y + h * (0.62 + i * 0.05), pw * 0.7, Math.max(1, h * 0.015));
  } else if (tv.style === 2) {
    const by = tv.sy + tv.sh + (y + h - tv.sy - tv.sh) * 0.45;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    for (let i = 0; i < 4; i++) {
      rr(ctx, x + w * (0.1 + i * 0.07), by - h * 0.025, w * 0.05, h * 0.05, 2);
      ctx.fill();
    }
    knob(x + w * 0.84, by, h * 0.045);
  } else {
    const by = tv.sy + tv.sh + (y + h - tv.sy - tv.sh) * 0.5;
    ctx.fillStyle = "#ff3b6b";
    ctx.beginPath();
    ctx.arc(x + w * 0.88, by, Math.max(1.2, w * 0.012), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(x + w * 0.4, by - 0.5, w * 0.2, 1);
  }
}

function drawGlass(ctx: Ctx, tv: TV, scan: CanvasPattern | null) {
  const { sx, sy, sw, sh } = tv;
  ctx.save();
  rr(ctx, sx, sy, sw, sh, Math.min(sw, sh) * 0.14);
  ctx.clip();
  if (scan) {
    ctx.fillStyle = scan;
    ctx.fillRect(sx, sy, sw, sh);
  }
  const v = ctx.createRadialGradient(sx + sw / 2, sy + sh / 2, Math.min(sw, sh) * 0.25, sx + sw / 2, sy + sh / 2, Math.max(sw, sh) * 0.72);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.62)");
  ctx.fillStyle = v;
  ctx.fillRect(sx, sy, sw, sh);
  const hl = ctx.createLinearGradient(sx, sy, sx + sw * 0.6, sy + sh * 0.6);
  hl.addColorStop(0, "rgba(255,255,255,0.2)");
  hl.addColorStop(0.45, "rgba(255,255,255,0.04)");
  hl.addColorStop(0.46, "rgba(255,255,255,0)");
  ctx.fillStyle = hl;
  ctx.fillRect(sx, sy, sw, sh);
  ctx.restore();
}

function heart(ctx: Ctx, cx: number, cy: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.75);
  ctx.bezierCurveTo(cx - s * 1.1, cy + s * 0.05, cx - s * 0.75, cy - s * 0.85, cx, cy - s * 0.3);
  ctx.bezierCurveTo(cx + s * 0.75, cy - s * 0.85, cx + s * 1.1, cy + s * 0.05, cx, cy + s * 0.75);
  ctx.fill();
}

type Env = { noise: HTMLCanvasElement[]; photo: HTMLImageElement | null; mono: string; frame: number; t: number };

function drawScreen(ctx: Ctx, tv: TV, env: Env) {
  const { sx, sy, sw, sh } = tv;
  const kind: Kind = env.t < tv.glitchUntil ? "static" : tv.kind;
  const noise = env.noise[(env.frame + Math.floor(tv.phase * 7)) % env.noise.length];
  const pal = tv.tint ? PINK : BLUE;
  ctx.save();
  rr(ctx, sx, sy, sw, sh, Math.min(sw, sh) * 0.14);
  ctx.clip();
  ctx.imageSmoothingEnabled = false;

  const wash = (cols: string[], noiseAlpha: number) => {
    const g = ctx.createLinearGradient(sx, sy, sx + sw * 0.3, sy + sh);
    g.addColorStop(0, cols[2]);
    g.addColorStop(0.45, cols[1]);
    g.addColorStop(1, cols[0]);
    ctx.fillStyle = g;
    ctx.fillRect(sx, sy, sw, sh);
    ctx.globalAlpha = noiseAlpha;
    ctx.globalCompositeOperation = "overlay";
    ctx.drawImage(noise, sx, sy, sw, sh);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  };

  switch (kind) {
    case "blue":
    case "pink":
      wash(kind === "blue" ? BLUE : PINK, 0.5);
      break;
    case "static":
      ctx.drawImage(noise, sx, sy, sw, sh);
      ctx.fillStyle = tv.tint ? "rgba(255,79,216,0.18)" : "rgba(90,130,255,0.18)";
      ctx.fillRect(sx, sy, sw, sh);
      break;
    case "bars": {
      const bars = ["#f4f1ff", "#fff3a8", "#9ff4ff", "#a8ffc4", "#ffb0f2", "#ff8fa6", "#8fa6ff"];
      const bw = sw / bars.length;
      bars.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(sx + i * bw, sy, bw + 1, sh * 0.72);
      });
      ctx.fillStyle = "#1a1340";
      ctx.fillRect(sx, sy + sh * 0.72, sw, sh * 0.28);
      ctx.fillStyle = "#f4f1ff";
      ctx.fillRect(sx + sw * 0.55, sy + sh * 0.76, sw * 0.2, sh * 0.2);
      break;
    }
    case "photo": {
      const im = env.photo;
      if (im && im.naturalWidth) {
        const ar = sw / sh;
        let cw = im.naturalWidth;
        let ch = im.naturalHeight;
        if (cw / ch > ar) cw = ch * ar;
        else ch = cw / ar;
        // slow pan across the frame
        const pan = (Math.sin(env.t * 0.2 + tv.phase * 6) + 1) / 2;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(im, (im.naturalWidth - cw) * pan, (im.naturalHeight - ch) / 2, cw, ch, sx, sy, sw, sh);
        ctx.globalCompositeOperation = "multiply";
        ctx.fillStyle = pal[1];
        ctx.fillRect(sx, sy, sw, sh);
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = tv.tint ? "rgba(255,170,235,0.35)" : "rgba(120,190,255,0.35)";
        ctx.fillRect(sx, sy, sw, sh);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 0.25;
        ctx.drawImage(noise, sx, sy, sw, sh);
        ctx.globalAlpha = 1;
      } else wash(pal, 0.5);
      break;
    }
    case "signal": {
      ctx.fillStyle = tv.tint ? "#2a0a3a" : "#06104a";
      ctx.fillRect(sx, sy, sw, sh);
      ctx.globalAlpha = 0.18;
      ctx.drawImage(noise, sx, sy, sw, sh);
      ctx.globalAlpha = 1;
      if (Math.floor(env.t * 1.6 + tv.phase * 3) % 3 !== 0) {
        ctx.fillStyle = tv.tint ? "#ffc4f4" : "#8ef3ff";
        ctx.font = `${Math.round(sh * 0.2)}px ${env.mono}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(tv.label, sx + sw / 2, sy + sh / 2);
      }
      break;
    }
    case "heart": {
      wash(PINK, 0.35);
      ctx.shadowColor = "#fff";
      ctx.shadowBlur = sh * 0.15;
      ctx.fillStyle = "#fff6fd";
      const beat = 1 + Math.max(0, Math.sin(env.t * 5 + tv.phase * 9)) * 0.08;
      heart(ctx, sx + sw / 2, sy + sh * 0.52, sh * 0.26 * beat);
      ctx.shadowBlur = 0;
      break;
    }
    case "off": {
      ctx.fillStyle = "#07060c";
      ctx.fillRect(sx, sy, sw, sh);
      break;
    }
  }

  // rolling refresh band
  if (kind !== "off") {
    const p = (env.t * 0.35 + tv.phase) % 1;
    const by = sy + (p * 1.4 - 0.2) * sh;
    const band = ctx.createLinearGradient(0, by - sh * 0.12, 0, by + sh * 0.12);
    band.addColorStop(0, "rgba(255,255,255,0)");
    band.addColorStop(0.5, "rgba(255,255,255,0.16)");
    band.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = band;
    ctx.fillRect(sx, by - sh * 0.12, sw, sh * 0.24);
  }
  ctx.restore();
}

function glowColor(tv: TV, t: number): string | null {
  const kind = t < tv.glitchUntil ? "static" : tv.kind;
  if (kind === "off") return null;
  if (kind === "static") return "rgba(200,200,255,0.16)";
  if (kind === "bars") return "rgba(230,230,255,0.18)";
  if (kind === "pink" || kind === "heart") return "rgba(255,79,216,0.3)";
  if (kind === "blue") return "rgba(60,110,255,0.34)";
  return tv.tint ? "rgba(255,79,216,0.24)" : "rgba(60,110,255,0.26)";
}

function makeNoise(n: number) {
  return Array.from({ length: n }, () => {
    const c = document.createElement("canvas");
    c.width = 96;
    c.height = 72;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(c.width, c.height);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  });
}

function scanPattern(ctx: Ctx) {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 3;
  const x = c.getContext("2d")!;
  x.fillStyle = "rgba(0,0,0,0.38)";
  x.fillRect(0, 2, 4, 1);
  return ctx.createPattern(c, "repeat");
}

export default function CRTBackdrop() {
  const frontRef = useRef<HTMLCanvasElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const front = frontRef.current!;
    const back = backRef.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-vt323").trim() || "monospace";
    const env: Env = { noise: makeNoise(6), photo: null, mono, frame: 0, t: 0 };
    const img = new Image();
    img.src = SAMPLE_SRC;
    img.onload = () => (env.photo = img);

    type Layer = { canvas: HTMLCanvasElement; tvs: TV[]; bodies: HTMLCanvasElement; glass: HTMLCanvasElement; scale: number };
    let layers: Layer[] = [];

    const build = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      // the room is soft and dark by design, so it never needs retina pixels: the front piles
      // draw at 1×, the back wall at about a third (upscaling it *is* its blur — no css filter)
      const dpr = 1;
      const mk = (canvas: HTMLCanvasElement, tvs: TV[], scale: number): Layer => {
        canvas.width = Math.round(W * scale);
        canvas.height = Math.round(H * scale);
        const off = () => {
          const c = document.createElement("canvas");
          c.width = canvas.width;
          c.height = canvas.height;
          const x = c.getContext("2d")!;
          x.scale(scale, scale);
          return [c, x] as const;
        };
        const [bodies, bctx] = off();
        tvs.forEach((tv) => drawBody(bctx, tv));
        const [glass, gctx] = off();
        const scan = scanPattern(gctx);
        tvs.forEach((tv) => drawGlass(gctx, tv, scan));
        return { canvas, tvs, bodies, glass, scale };
      };
      layers = [mk(back, layoutBack(W, H), 0.34), mk(front, layoutFront(W, H), dpr)];
      backEvery = W < 700 ? 3 : 2;
    };

    const r = Math.random;
    let backEvery = 2;
    const draw = (all = true) => {
      for (const L of layers) {
        // the blurred back wall changes slowly; it repaints every 2nd–3rd tick
        if (!all && L.canvas === back && env.frame % backEvery !== 0) continue;
        const ctx = L.canvas.getContext("2d")!;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, L.canvas.width, L.canvas.height);
        ctx.drawImage(L.bodies, 0, 0);
        ctx.setTransform(L.scale, 0, 0, L.scale, 0, 0);
        const table = L.canvas === front ? FRONT_KINDS : BACK_KINDS;
        for (const tv of L.tvs) {
          if (!reduce && env.t > tv.next) {
            tv.kind = pick(r, table);
            tv.tint = r() < 0.55 ? 0 : 1;
            tv.label = LABELS[Math.floor(r() * LABELS.length)];
            tv.glitchUntil = env.t + 0.18 + r() * 0.25;
            tv.next = env.t + 4 + r() * 12;
          }
          drawScreen(ctx, tv, env);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(L.glass, 0, 0);
        // light spilling out of each tube onto its neighbours
        ctx.setTransform(L.scale, 0, 0, L.scale, 0, 0);
        ctx.globalCompositeOperation = "lighter";
        for (const tv of L.tvs) {
          const c = glowColor(tv, env.t);
          if (!c) continue;
          const cx = tv.sx + tv.sw / 2;
          const cy = tv.sy + tv.sh / 2;
          const rad = Math.max(tv.sw, tv.sh) * 0.95;
          const g = ctx.createRadialGradient(cx, cy, Math.min(tv.sw, tv.sh) * 0.3, cx, cy, rad);
          g.addColorStop(0, c);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
        }
        ctx.globalCompositeOperation = "source-over";
      }
    };

    build();
    draw();
    let timer = 0;
    const t0 = performance.now();
    const loop = () => {
      timer = window.setTimeout(loop, 1000 / 12);
      if (document.hidden) return;
      env.t = (performance.now() - t0) / 1000;
      env.frame++;
      draw(false);
    };
    if (!reduce) loop();

    let rz = 0;
    const onResize = () => {
      clearTimeout(rz);
      rz = window.setTimeout(() => {
        build();
        draw();
      }, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(timer);
      clearTimeout(rz);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-ink">
      {/* room light */}
      <div className="absolute inset-0 bg-[radial-gradient(60vw_50vh_at_15%_10%,rgba(255,79,216,0.25),transparent_70%),radial-gradient(55vw_60vh_at_88%_30%,rgba(77,107,255,0.3),transparent_70%)]" />
      <canvas ref={backRef} className="absolute inset-0 h-full w-full opacity-55" />
      <canvas ref={frontRef} className="absolute inset-0 h-full w-full" />
      {/* keep the middle readable: the room fades darker towards where the content sits */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_56%_72%_at_50%_42%,rgba(7,6,26,0.8)_0%,rgba(7,6,26,0.55)_55%,rgba(7,6,26,0)_100%)]" />
      <div className="absolute inset-0 bg-ink/55 md:hidden" />
      <div className="absolute inset-0 bg-[radial-gradient(45vw_35vh_at_50%_105%,rgba(255,79,216,0.18),transparent_70%)]" />
      {/* whole-screen refresh roll + tube vignette */}
      <div className="crt-roll absolute inset-x-0 h-[22vh]" />
      <div className="absolute inset-0 shadow-[inset_0_0_14vw_rgba(0,0,0,0.85)]" />
    </div>
  );
}
