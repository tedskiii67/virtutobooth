// The sticker sheet: one coherent, purikura-style set. Every sticker is drawn in the same
// language: a small pastel palette, one plum outline weight, a single gloss highlight, and a
// white die-cut border with a soft drop shadow. Art is rendered once per size and cached,
// so live preview only moves bitmaps around.

type Ctx = CanvasRenderingContext2D;

const INK = "#4b2163";
const LW = 0.055; // outline width in unit space (art lives in a [-1, 1] box)
const PINK = "#ff9fd2";
const PINK_D = "#ff6fb8";
const PINK_L = "#ffd6ec";
const LAV = "#cdb8ff";
const LAV_L = "#ece4ff";
const BLUE = "#a8dcff";
const BLUE_D = "#6fb0ff";
const CREAM = "#fff6fb";

export const STICKER_KEYS = [
  "wing",
  "cross",
  "liquidHeart",
  "wingHeart",
  "pixelHeart",
  "bow",
  "butterfly",
  "star",
  "teddy",
  "phone",
  "tv",
  "disc",
] as const;
export type StickerArt = (typeof STICKER_KEYS)[number];

function outline(ctx: Ctx, w = LW) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = w;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
}

function shine(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = -0.6) {
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + rx * 1.3, y - ry * 1.6, ry * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function lin(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops: string[]) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

function heartShape(ctx: Ctx) {
  ctx.beginPath();
  ctx.moveTo(0, 0.85);
  ctx.bezierCurveTo(-1.25, 0.0, -0.75, -1.05, 0, -0.45);
  ctx.bezierCurveTo(0.75, -1.05, 1.25, 0.0, 0, 0.85);
  ctx.closePath();
}

// ---------- wing (points right; mirrored for the left one) ----------
// Feather tips fan down from the wing tip back to the shoulder; between tips the edge dips
// into a notch, which gives pointed feathers instead of a rounded (shell-like) outline.
const WING_TIPS: [number, number][] = [
  [1.08, -0.56],
  [1.02, -0.2],
  [0.9, 0.1],
  [0.73, 0.34],
  [0.54, 0.5],
  [0.35, 0.53],
  [0.17, 0.42],
];

function wingPath(ctx: Ctx, k: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(0.25 * k, -0.5 * k, 0.7 * k, -0.8 * k, WING_TIPS[0][0] * k, WING_TIPS[0][1] * k);
  for (let i = 1; i < WING_TIPS.length; i++) {
    const [px, py] = WING_TIPS[i - 1];
    const [x, y] = WING_TIPS[i];
    const nx = ((px + x) / 2) * 0.84;
    const ny = ((py + y) / 2) * 0.84;
    ctx.lineTo(nx * k, ny * k);
    const mx = (nx + x) / 2;
    const my = (ny + y) / 2;
    const len = Math.hypot(mx, my) || 1;
    ctx.quadraticCurveTo((mx + (mx / len) * 0.05) * k, (my + (my / len) * 0.05) * k, x * k, y * k);
  }
  ctx.quadraticCurveTo(0.06 * k, 0.24 * k, 0, 0);
  ctx.closePath();
}

function wingArt(ctx: Ctx) {
  ctx.save();
  ctx.translate(-0.88, 0.02);
  ctx.scale(1.62, 1.62);
  const lw = LW / 1.62;
  const layers = [
    { k: 1, fill: lin(ctx, 0, -0.6, 0.6, 0.5, ["#ffffff", LAV_L, LAV]) },
    { k: 0.68, fill: lin(ctx, 0, -0.45, 0.4, 0.35, ["#ffffff", LAV_L]) },
    { k: 0.4, fill: "#ffffff" },
  ];
  for (const L of layers) {
    ctx.fillStyle = L.fill;
    wingPath(ctx, L.k);
    ctx.fill();
    outline(ctx, lw);
  }
  // quills on the long primaries
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < WING_TIPS.length - 1; i++) {
    const [x, y] = WING_TIPS[i];
    ctx.beginPath();
    ctx.moveTo(x * 0.74, y * 0.74);
    ctx.lineTo(x * 0.93, y * 0.93);
    outline(ctx, lw * 0.6);
  }
  ctx.restore();
}

// ---------- jewel cross ----------
function crossShape(ctx: Ctx) {
  ctx.beginPath();
  ctx.moveTo(-0.1, -0.7);
  ctx.lineTo(0.1, -0.7);
  ctx.lineTo(0.1, 0.86);
  ctx.lineTo(0, 1.02);
  ctx.lineTo(-0.1, 0.86);
  ctx.closePath();
  ctx.moveTo(0, -1.0);
  ctx.lineTo(0.17, -0.8);
  ctx.lineTo(0, -0.6);
  ctx.lineTo(-0.17, -0.8);
  ctx.closePath();
  for (const s of [-1, 1]) {
    ctx.moveTo(s * 0.1, -0.5);
    ctx.quadraticCurveTo(s * 0.45, -0.54, s * 0.6, -0.22);
    ctx.lineTo(s * 0.48, -0.17);
    ctx.quadraticCurveTo(s * 0.38, -0.34, s * 0.1, -0.31);
    ctx.closePath();
    ctx.moveTo(s * 0.55, -0.36);
    ctx.lineTo(s * 0.7, -0.19);
    ctx.lineTo(s * 0.55, -0.02);
    ctx.lineTo(s * 0.4, -0.19);
    ctx.closePath();
  }
}

function crossArt(ctx: Ctx) {
  ctx.fillStyle = lin(ctx, -0.7, -1, 0.7, 1, ["#ffffff", LAV_L, "#b9a6f0", "#f8f4ff", "#c9dcff"]);
  crossShape(ctx);
  ctx.fill();
  outline(ctx);
  const gems: [number, number, string][] = [
    [0, -0.8, PINK_D],
    [0, -0.4, BLUE_D],
    [0, 0.0, PINK_D],
    [0, 0.4, BLUE_D],
    [-0.55, -0.19, PINK_D],
    [0.55, -0.19, PINK_D],
  ];
  for (const [x, y, c] of gems) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, 0.065, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx, LW * 0.5);
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(x - 0.02, y - 0.02, 0.02, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------- hearts ----------
function liquidHeartArt(ctx: Ctx) {
  ctx.save();
  ctx.scale(1.05, 1.05);
  ctx.fillStyle = lin(ctx, -0.2, -0.9, 0.2, 0.85, ["#ffffff", "#f1e4ff", "#b6a2de", "#fdf7ff", "#d9c3f2", "#ffffff"]);
  heartShape(ctx);
  ctx.fill();
  outline(ctx, LW / 1.05);
  ctx.save();
  heartShape(ctx);
  ctx.clip();
  ctx.fillStyle = "rgba(120,90,190,0.22)";
  ctx.beginPath();
  ctx.moveTo(-1, 0.05);
  ctx.quadraticCurveTo(0, -0.15, 1, 0.1);
  ctx.lineTo(1, 0.25);
  ctx.quadraticCurveTo(0, 0.02, -1, 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  shine(ctx, -0.45, -0.38, 0.17, 0.08);
  ctx.restore();
}

function wingHeartArt(ctx: Ctx) {
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 0.28, -0.12);
    ctx.scale(s * 0.52, 0.52);
    ctx.translate(0.85, -0.15);
    wingArt(ctx);
    ctx.restore();
  }
  ctx.save();
  ctx.scale(0.5, 0.5);
  ctx.translate(0, 0.05);
  ctx.fillStyle = lin(ctx, 0, -0.9, 0, 0.85, [PINK_L, PINK, PINK_D]);
  heartShape(ctx);
  ctx.fill();
  outline(ctx, LW / 0.5);
  shine(ctx, -0.42, -0.4, 0.17, 0.08);
  ctx.restore();
}

const PIXEL_HEART = [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];

function pixelHeartArt(ctx: Ctx) {
  const rows = PIXEL_HEART.length + 2;
  const cols = PIXEL_HEART[0].length + 2;
  const cell = 1.9 / cols;
  const on = (x: number, y: number) => PIXEL_HEART[y - 1]?.[x - 1] === "X";
  const ox = -(cols * cell) / 2;
  const oy = -(rows * cell) / 2 + cell * 0.3;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let c: string | null = null;
      if (on(x, y)) {
        c = y <= 2 ? PINK : PINK_D;
        if ((x === 2 && y === 2) || (x === 3 && y === 2) || (x === 2 && y === 3)) c = "#ffffff";
      } else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) {
        c = INK;
      }
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.005, cell + 0.005);
    }
  }
}

// ---------- bow ----------
function bowArt(ctx: Ctx, fill?: string | CanvasGradient, lw = LW) {
  const f = fill ?? lin(ctx, 0, -0.8, 0, 0.95, [PINK_L, PINK, PINK_D]);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 0.08, 0.08);
    ctx.quadraticCurveTo(s * 0.25, 0.45, s * 0.42, 0.92);
    ctx.lineTo(s * 0.26, 0.83);
    ctx.lineTo(s * 0.18, 0.96);
    ctx.quadraticCurveTo(s * 0.08, 0.5, -s * 0.02, 0.1);
    ctx.closePath();
    ctx.fillStyle = f;
    ctx.fill();
    outline(ctx, lw);
  }
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(s * 0.55, -0.75, s * 1.0, -0.5, s * 0.92, 0.02);
    ctx.bezierCurveTo(s * 0.85, 0.38, s * 0.4, 0.3, 0, 0);
    ctx.closePath();
    ctx.fillStyle = f;
    ctx.fill();
    outline(ctx, lw);
    ctx.beginPath();
    ctx.moveTo(s * 0.22, -0.14);
    ctx.quadraticCurveTo(s * 0.52, -0.46, s * 0.76, -0.24);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = lw * 1.1;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.roundRect(-0.15, -0.17, 0.3, 0.33, 0.1);
  ctx.fillStyle = f;
  ctx.fill();
  outline(ctx, lw);
}

// ---------- butterfly ----------
function butterflyArt(ctx: Ctx) {
  const upper = lin(ctx, 0, -0.9, 0.9, 0, [BLUE, LAV, LAV_L]);
  const lower = lin(ctx, 0, 0, 0.6, 0.8, [PINK_L, PINK]);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.scale(s, 1);
    ctx.beginPath();
    ctx.moveTo(0.02, -0.05);
    ctx.bezierCurveTo(0.35, -0.95, 1.0, -0.9, 0.9, -0.18);
    ctx.bezierCurveTo(0.85, 0.02, 0.3, 0.04, 0.02, 0.0);
    ctx.closePath();
    ctx.fillStyle = upper;
    ctx.fill();
    outline(ctx);
    ctx.beginPath();
    ctx.moveTo(0.02, 0.04);
    ctx.bezierCurveTo(0.5, 0.05, 0.8, 0.5, 0.5, 0.74);
    ctx.bezierCurveTo(0.3, 0.9, 0.08, 0.45, 0.02, 0.12);
    ctx.closePath();
    ctx.fillStyle = lower;
    ctx.fill();
    outline(ctx);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0.6, -0.45, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0.42, 0.45, 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(0, -0.26);
  ctx.lineTo(0, 0.42);
  outline(ctx, 0.12);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -0.26);
    ctx.quadraticCurveTo(s * 0.08, -0.5, s * 0.22, -0.6);
    outline(ctx, LW * 0.7);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(s * 0.22, -0.6, 0.04, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------- star charm ----------
function starArt(ctx: Ctx) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.45 : 0.98;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r + 0.06);
  }
  ctx.closePath();
  ctx.fillStyle = lin(ctx, -0.8, -0.9, 0.8, 0.9, ["#ffffff", "#e6f4ff", BLUE, LAV]);
  ctx.fill();
  outline(ctx);
  shine(ctx, -0.18, -0.3, 0.12, 0.06);
}

// ---------- teddy ----------
function teddyArt(ctx: Ctx) {
  const fur = lin(ctx, 0, -0.9, 0, 0.8, [PINK_L, PINK]);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 0.56, -0.52, 0.3, 0, Math.PI * 2);
    ctx.fillStyle = fur;
    ctx.fill();
    outline(ctx);
    ctx.beginPath();
    ctx.arc(s * 0.56, -0.52, 0.15, 0, Math.PI * 2);
    ctx.fillStyle = PINK_L;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(0, 0.08, 0.8, 0.7, 0, 0, Math.PI * 2);
  ctx.fillStyle = fur;
  ctx.fill();
  outline(ctx);
  ctx.beginPath();
  ctx.ellipse(0, 0.32, 0.33, 0.25, 0, 0, Math.PI * 2);
  ctx.fillStyle = CREAM;
  ctx.fill();
  outline(ctx, LW * 0.7);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(0, 0.22, 0.1, 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0.28);
  ctx.lineTo(0, 0.36);
  ctx.moveTo(-0.09, 0.4);
  ctx.quadraticCurveTo(0, 0.46, 0.09, 0.4);
  outline(ctx, LW * 0.7);
  for (const s of [-1, 1]) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(s * 0.3, -0.02, 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(s * 0.3 - 0.025, -0.045, 0.025, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,111,184,0.55)";
    ctx.beginPath();
    ctx.ellipse(s * 0.52, 0.24, 0.12, 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(0.5, -0.78);
  ctx.rotate(0.3);
  ctx.scale(0.32, 0.32);
  bowArt(ctx, lin(ctx, 0, -0.8, 0, 0.9, [LAV_L, LAV]), LW / 0.32);
  ctx.restore();
}

// ---------- flip phone ----------
function phoneArt(ctx: Ctx) {
  ctx.save();
  ctx.rotate(-0.22);
  ctx.scale(0.92, 0.92);
  const lw = LW / 0.92;
  ctx.beginPath();
  ctx.moveTo(0.32, 0.88);
  ctx.quadraticCurveTo(0.55, 1.0, 0.62, 0.78);
  outline(ctx, lw * 0.7);
  ctx.save();
  ctx.translate(0.66, 0.68);
  ctx.scale(0.16, 0.16);
  heartShape(ctx);
  ctx.fillStyle = PINK_D;
  ctx.fill();
  outline(ctx, lw / 0.16);
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(-0.36, 0.02, 0.72, 0.92, 0.14);
  ctx.fillStyle = lin(ctx, 0, 0, 0, 1, [PINK, PINK_D]);
  ctx.fill();
  outline(ctx, lw);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.roundRect(-0.24 + c * 0.17, 0.3 + r * 0.14, 0.13, 0.09, 0.03);
      ctx.fillStyle = r === 0 && c === 1 ? LAV_L : CREAM;
      ctx.fill();
    }
  ctx.beginPath();
  ctx.roundRect(-0.36, -0.96, 0.72, 0.92, 0.14);
  ctx.fillStyle = lin(ctx, 0, -1, 0, 0, [PINK_L, PINK]);
  ctx.fill();
  outline(ctx, lw);
  ctx.beginPath();
  ctx.roundRect(-0.25, -0.8, 0.5, 0.58, 0.07);
  ctx.fillStyle = lin(ctx, 0, -0.8, 0, -0.2, ["#e6f6ff", BLUE, BLUE_D]);
  ctx.fill();
  outline(ctx, lw * 0.8);
  ctx.save();
  ctx.translate(0, -0.52);
  ctx.scale(0.13, 0.13);
  heartShape(ctx);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-0.08, -0.88);
  ctx.lineTo(0.08, -0.88);
  outline(ctx, lw * 0.8);
  ctx.beginPath();
  ctx.roundRect(-0.39, -0.07, 0.78, 0.13, 0.06);
  ctx.fillStyle = LAV;
  ctx.fill();
  outline(ctx, lw);
  ctx.restore();
}

// ---------- mini crt ----------
function tvArt(ctx: Ctx) {
  for (const [x, y] of [
    [-0.42, -0.95],
    [0.36, -0.92],
  ]) {
    ctx.beginPath();
    ctx.moveTo(0, -0.46);
    ctx.lineTo(x, y);
    outline(ctx);
    ctx.beginPath();
    ctx.arc(x, y, 0.07, 0, Math.PI * 2);
    ctx.fillStyle = PINK;
    ctx.fill();
    outline(ctx, LW * 0.7);
  }
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(s * 0.55 - 0.08, 0.66, 0.16, 0.2, 0.05);
    ctx.fillStyle = LAV;
    ctx.fill();
    outline(ctx, LW * 0.8);
  }
  ctx.beginPath();
  ctx.roundRect(-0.88, -0.5, 1.76, 1.2, 0.24);
  ctx.fillStyle = lin(ctx, 0, -0.5, 0, 0.7, [LAV_L, LAV]);
  ctx.fill();
  outline(ctx);
  ctx.beginPath();
  ctx.roundRect(-0.72, -0.35, 1.08, 0.9, 0.2);
  ctx.fillStyle = lin(ctx, 0, -0.35, 0, 0.55, [BLUE_D, BLUE, "#e9f8ff"]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  for (const [x, y, r] of [
    [-0.45, 0.32, 0.16],
    [-0.25, 0.36, 0.2],
    [0.05, 0.4, 0.17],
    [0.25, 0.34, 0.13],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.translate(-0.18, -0.06);
  ctx.scale(0.2, 0.2);
  heartShape(ctx);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(-0.72, -0.35, 1.08, 0.9, 0.2);
  outline(ctx, LW * 0.8);
  for (const y of [-0.15, 0.15]) {
    ctx.beginPath();
    ctx.arc(0.62, y, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = CREAM;
    ctx.fill();
    outline(ctx, LW * 0.7);
  }
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(0.52, 0.38 + i * 0.08);
    ctx.lineTo(0.72, 0.38 + i * 0.08);
  }
  outline(ctx, LW * 0.6);
}

// ---------- holo cd ----------
function discArt(ctx: Ctx) {
  ctx.beginPath();
  ctx.arc(0, 0, 0.92, 0, Math.PI * 2);
  const conic = typeof ctx.createConicGradient === "function" ? ctx.createConicGradient(-0.6, 0, 0) : null;
  if (conic) {
    ["#ffd6f3", "#c9f3ff", "#e6d9ff", "#fff3c9", "#cfffe9", "#ffd6f3"].forEach((c, i, a) =>
      conic.addColorStop(i / (a.length - 1), c),
    );
    ctx.fillStyle = conic;
  } else {
    ctx.fillStyle = lin(ctx, -1, -1, 1, 1, ["#ffd6f3", "#c9f3ff", "#e6d9ff", "#fff3c9"]);
  }
  ctx.fill();
  outline(ctx);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  for (const a of [-2.3, 0.85]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 0.88, a, a + 0.35);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 0.36, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.fill();
  outline(ctx, LW * 0.7);
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(0, 0, 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, 0.13, 0, Math.PI * 2);
  outline(ctx, LW * 0.7);
}

const ART: Record<StickerArt, (ctx: Ctx) => void> = {
  wing: wingArt,
  cross: crossArt,
  liquidHeart: liquidHeartArt,
  wingHeart: wingHeartArt,
  pixelHeart: pixelHeartArt,
  bow: (ctx) => bowArt(ctx),
  butterfly: butterflyArt,
  star: starArt,
  teddy: teddyArt,
  phone: phoneArt,
  tv: tvArt,
  disc: discArt,
};

// ---------- die-cut renderer ----------
type Bitmap = { canvas: HTMLCanvasElement; q: number };
const cache = new Map<string, Bitmap>();

function stickerBitmap(key: StickerArt, px: number): Bitmap {
  const q = Math.min(640, Math.max(64, Math.ceil(px / 32) * 32));
  const id = `${key}@${q}`;
  const hit = cache.get(id);
  if (hit) return hit;

  const pad = Math.ceil(q * 0.18);
  const S = q + pad * 2;
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    return c;
  };

  const art = mk();
  const a = art.getContext("2d")!;
  a.translate(S / 2, S / 2);
  a.scale(q / 2, q / 2);
  ART[key](a);

  // white silhouette
  const sil = mk();
  const s = sil.getContext("2d")!;
  s.drawImage(art, 0, 0);
  s.globalCompositeOperation = "source-in";
  s.fillStyle = "#ffffff";
  s.fillRect(0, 0, S, S);

  // dilate it into the die-cut border
  const border = mk();
  const b = border.getContext("2d")!;
  const r = q * 0.055;
  for (let i = 0; i < 24; i++) {
    const t = (i / 24) * Math.PI * 2;
    b.drawImage(sil, Math.cos(t) * r, Math.sin(t) * r);
  }
  b.drawImage(sil, 0, 0);

  const out = mk();
  const o = out.getContext("2d")!;
  o.shadowColor = "rgba(55,10,75,0.38)";
  o.shadowBlur = q * 0.06;
  o.shadowOffsetY = q * 0.03;
  o.drawImage(border, 0, 0);
  o.shadowColor = "transparent";
  o.drawImage(art, 0, 0);

  const bmp = { canvas: out, q };
  cache.set(id, bmp);
  return bmp;
}

/** Draws a die-cut sticker centred at (x, y), `size` px across its art box. */
export function drawSticker(ctx: Ctx, key: StickerArt, x: number, y: number, size: number, rot = 0, sx = 1, sy = 1) {
  const { canvas, q } = stickerBitmap(key, size);
  const k = size / q;
  const S = canvas.width;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(sx, sy);
  ctx.drawImage(canvas, (-S / 2) * k, (-S / 2) * k, S * k, S * k);
  ctx.restore();
}

// ---------- light fx (not stickers) ----------
export function drawHalo(ctx: Ctx, cx: number, cy: number, rx: number, time = 0) {
  const ry = rx * 0.24;
  const bob = Math.sin(time * 1.6) * rx * 0.04;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.rotate(-0.06);
  ctx.lineCap = "round";
  for (const pass of [
    { c: "rgba(255,214,120,0.55)", w: rx * 0.16, blur: rx * 0.5 },
    { c: "#fff1c2", w: rx * 0.08, blur: rx * 0.2 },
    { c: "#ffffff", w: rx * 0.03, blur: 0 },
  ]) {
    ctx.strokeStyle = pass.c;
    ctx.lineWidth = pass.w;
    ctx.shadowColor = "#ffd77a";
    ctx.shadowBlur = pass.blur;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawViewfinder(ctx: Ctx, w: number, h: number, mono: string, time = 0) {
  const u = Math.min(w, h);
  const m = u * 0.055;
  const len = u * 0.085;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = Math.max(2, u * 0.007);
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = u * 0.01;
  ctx.beginPath();
  for (const [x, y, dx, dy] of [
    [m, m, 1, 1],
    [w - m, m, -1, 1],
    [m, h - m, 1, -1],
    [w - m, h - m, -1, -1],
  ]) {
    ctx.moveTo(x, y + dy * len);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * len, y);
  }
  const c = u * 0.025;
  ctx.moveTo(w / 2 - c, h / 2);
  ctx.lineTo(w / 2 + c, h / 2);
  ctx.moveTo(w / 2, h / 2 - c);
  ctx.lineTo(w / 2, h / 2 + c);
  ctx.stroke();

  const fs = Math.round(u * 0.065);
  ctx.font = `${fs}px ${mono}`;
  ctx.textBaseline = "middle";
  const ty = m + len * 0.55;
  if (Math.floor(time * 1.6) % 2 === 0) {
    ctx.fillStyle = "#ff3b4f";
    ctx.beginPath();
    ctx.arc(m + len * 0.55, ty, fs * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.textAlign = "left";
  ctx.fillText("REC", m + len * 0.55 + fs * 0.45, ty);
  const bw = fs * 1.4;
  const bh = fs * 0.6;
  const bx = w - m - len * 0.4 - bw;
  ctx.strokeRect(bx, ty - bh / 2, bw, bh);
  ctx.fillRect(bx + bw, ty - bh * 0.2, bh * 0.18, bh * 0.4);
  for (let i = 0; i < 3; i++) ctx.fillRect(bx + bh * 0.15 + i * bw * 0.31, ty - bh * 0.32, bw * 0.24, bh * 0.64);
  ctx.textAlign = "right";
  ctx.fillText("SP", bx - fs * 0.4, ty);
  const secs = Math.floor(time) % 3600;
  const tc = `00:${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  ctx.textAlign = "left";
  ctx.fillText(tc, m + len * 0.4, h - m - len * 0.5);
  ctx.restore();
}
