export type RGB = [number, number, number];

export type Grade = {
  exposure: number;
  contrast: number;
  saturation: number;
  lift: number;
  tint: RGB;
  tintAmt: number;
  shadow: RGB;
  highlight: RGB;
  duotone: number;
  bloomTint: RGB;
  leakColor: RGB;
};

export type Effects = {
  bloom: number;
  haze: number;
  chroma: number;
  grain: number;
  scan: number;
  vignette: number;
  curve: number;
  glitch: number;
  leak: number;
  bleed: number;
};

export type FilterParams = Grade & Effects;

export type Preset = {
  id: string;
  name: string;
  mood: string;
  swatch: string; // css gradient for the picker chip
  grade: Grade;
  effects: Effects;
};

const hex = (h: string): RGB => {
  const n = parseInt(h.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const base: Grade = {
  exposure: 1,
  contrast: 1,
  saturation: 1,
  lift: 0,
  tint: [0.5, 0.5, 0.5],
  tintAmt: 0,
  shadow: [0, 0, 0],
  highlight: [1, 1, 1],
  duotone: 0,
  bloomTint: [1, 1, 1],
  leakColor: hex("#ff7ad9"),
};

const none: Effects = {
  bloom: 0,
  haze: 0,
  chroma: 0,
  grain: 0,
  scan: 0,
  vignette: 0,
  curve: 0,
  glitch: 0,
  leak: 0,
  bleed: 0,
};

export const PRESETS: Preset[] = [
  {
    id: "dreamhaze",
    name: "dreamhaze",
    mood: "lavender fog, soft glow, stardust",
    swatch: "linear-gradient(135deg,#f6d7ff,#b9a6ff 45%,#2a2a8f)",
    grade: {
      ...base,
      exposure: 1.08,
      contrast: 0.9,
      saturation: 0.85,
      lift: 0.12,
      tint: hex("#c8a6ff"),
      tintAmt: 0.55,
      shadow: hex("#2b2a8a"),
      highlight: hex("#fff1fb"),
      duotone: 0.12,
      bloomTint: hex("#ffd6f5"),
      leakColor: hex("#ff9be6"),
    },
    effects: { ...none, bloom: 0.75, haze: 0.45, chroma: 0.35, grain: 0.45, vignette: 0.35, leak: 0.35 },
  },
  {
    id: "crt",
    name: "crt channel",
    mood: "old tv glow, scanlines, blown whites",
    swatch: "linear-gradient(135deg,#e8f3ff,#7aa8ff 50%,#0b0b2a)",
    grade: {
      ...base,
      exposure: 1.18,
      contrast: 1.12,
      saturation: 0.7,
      lift: 0.05,
      tint: hex("#9cc4ff"),
      tintAmt: 0.6,
      shadow: hex("#14113d"),
      highlight: hex("#f1f6ff"),
      duotone: 0.2,
      bloomTint: hex("#cfe0ff"),
    },
    effects: { ...none, bloom: 0.6, haze: 0.15, chroma: 0.45, grain: 0.35, scan: 0.75, vignette: 0.7, curve: 0.8, bleed: 0.3 },
  },
  {
    id: "skychannel",
    name: "sky channel",
    mood: "electric blue heaven, cloud fog",
    swatch: "linear-gradient(135deg,#d8f4ff,#3f7bff 50%,#0a1a8a)",
    grade: {
      ...base,
      exposure: 1.1,
      contrast: 1.05,
      saturation: 1,
      lift: 0.06,
      shadow: hex("#0a1c9e"),
      highlight: hex("#e8fbff"),
      duotone: 0.82,
      bloomTint: hex("#9fd2ff"),
      leakColor: hex("#7fe0ff"),
    },
    effects: { ...none, bloom: 0.8, haze: 0.35, chroma: 0.25, grain: 0.35, scan: 0.25, vignette: 0.55, leak: 0.2 },
  },
  {
    id: "neonroom",
    name: "neon room",
    mood: "hot pink wash, teddy bear glow",
    swatch: "linear-gradient(135deg,#ffd0f0,#ff3fb4 50%,#5a0b3f)",
    grade: {
      ...base,
      exposure: 1.06,
      contrast: 1.08,
      saturation: 1.25,
      lift: 0.06,
      tint: hex("#ff4fc0"),
      tintAmt: 0.85,
      shadow: hex("#4a0a3a"),
      highlight: hex("#ffe6f7"),
      duotone: 0.18,
      bloomTint: hex("#ff8ad8"),
      leakColor: hex("#ff5a8a"),
    },
    effects: { ...none, bloom: 0.55, haze: 0.2, chroma: 0.3, grain: 0.4, vignette: 0.5, leak: 0.45 },
  },
  {
    id: "halostatic",
    name: "halo static",
    mood: "pink room × blue screen light",
    swatch: "linear-gradient(135deg,#ffc6ea,#c98bff 45%,#3b56ff)",
    grade: {
      ...base,
      exposure: 1.04,
      contrast: 0.95,
      saturation: 1.1,
      lift: 0.1,
      tint: hex("#e59cff"),
      tintAmt: 0.6,
      shadow: hex("#2a1a7a"),
      highlight: hex("#ffe9fb"),
      duotone: 0.15,
      bloomTint: hex("#9fb4ff"),
      leakColor: hex("#5d7bff"),
    },
    effects: { ...none, bloom: 0.65, haze: 0.4, chroma: 0.4, grain: 0.55, vignette: 0.45, leak: 0.55 },
  },
  {
    id: "clubsignal",
    name: "club signal",
    mood: "teal night, red neon, vhs bleed",
    swatch: "linear-gradient(135deg,#ff4a5a,#1a6f78 50%,#03161a)",
    grade: {
      ...base,
      exposure: 1,
      contrast: 1.15,
      saturation: 1.05,
      lift: 0.04,
      tint: hex("#3fc6c9"),
      tintAmt: 0.5,
      shadow: hex("#04262b"),
      highlight: hex("#ffd1cf"),
      duotone: 0.28,
      bloomTint: hex("#ff6a6a"),
      leakColor: hex("#ff3b4f"),
    },
    effects: { ...none, bloom: 0.5, chroma: 0.55, grain: 0.6, scan: 0.35, vignette: 0.6, bleed: 0.7, glitch: 0.15 },
  },
  {
    id: "hologlitch",
    name: "holo glitch",
    mood: "rgb split, chrome tears, hologram",
    swatch: "linear-gradient(135deg,#7dfcff,#b084ff 50%,#ff5fd2)",
    grade: {
      ...base,
      exposure: 1.06,
      contrast: 1.05,
      saturation: 1.15,
      lift: 0.05,
      tint: hex("#9a8cff"),
      tintAmt: 0.45,
      shadow: hex("#140a4a"),
      highlight: hex("#f0fdff"),
      duotone: 0.12,
      bloomTint: hex("#a8f3ff"),
    },
    effects: { ...none, bloom: 0.55, chroma: 1, grain: 0.45, scan: 0.45, vignette: 0.4, glitch: 0.75 },
  },
  {
    id: "flashvoid",
    name: "flash void",
    mood: "direct flash into the dark",
    swatch: "linear-gradient(135deg,#ffffff,#8ef3ff 40%,#000000)",
    grade: {
      ...base,
      exposure: 1.2,
      contrast: 1.35,
      saturation: 0.9,
      tint: hex("#8ee9ff"),
      tintAmt: 0.45,
      shadow: hex("#02020a"),
      highlight: hex("#ffffff"),
      duotone: 0.05,
      bloomTint: hex("#e9f8ff"),
    },
    effects: { ...none, bloom: 0.7, chroma: 0.35, grain: 0.5, vignette: 0.85 },
  },
  {
    id: "filmwings",
    name: "film wings",
    mood: "faded 35mm, halation, warm dust",
    swatch: "linear-gradient(135deg,#ffe7c9,#d99a9a 50%,#3b3346)",
    grade: {
      ...base,
      exposure: 1.04,
      contrast: 0.92,
      saturation: 0.82,
      lift: 0.14,
      tint: hex("#ffb59a"),
      tintAmt: 0.4,
      shadow: hex("#2e2a44"),
      highlight: hex("#fff3e2"),
      duotone: 0.1,
      bloomTint: hex("#ff9a7a"),
      leakColor: hex("#ffae6b"),
    },
    effects: { ...none, bloom: 0.4, haze: 0.15, chroma: 0.2, grain: 0.85, vignette: 0.45, leak: 0.4 },
  },
  {
    id: "digicam",
    name: "digicam y2k",
    mood: "direct flash, blushy cheeks, 2003 cybershot",
    swatch: "linear-gradient(135deg,#ffffff,#ffc2d6 45%,#3a4a7a)",
    grade: {
      ...base,
      exposure: 1.12,
      contrast: 1.14,
      saturation: 1.12,
      lift: 0.03,
      tint: hex("#ffb6cf"),
      tintAmt: 0.35,
      shadow: hex("#1a2140"),
      highlight: hex("#fffaf6"),
      duotone: 0.06,
      bloomTint: hex("#ffffff"),
    },
    effects: { ...none, bloom: 0.35, chroma: 0.2, grain: 0.35, vignette: 0.3 },
  },
  {
    id: "cyberangel",
    name: "cyber angel",
    mood: "icy chrome, silver halo, cold glow",
    swatch: "linear-gradient(135deg,#ffffff,#c4dcff 45%,#5d6fa8)",
    grade: {
      ...base,
      exposure: 1.14,
      contrast: 1.02,
      saturation: 0.55,
      lift: 0.1,
      tint: hex("#b8d4ff"),
      tintAmt: 0.65,
      shadow: hex("#25305e"),
      highlight: hex("#f4f9ff"),
      duotone: 0.3,
      bloomTint: hex("#dbe9ff"),
      leakColor: hex("#bfe2ff"),
    },
    effects: { ...none, bloom: 0.85, haze: 0.3, chroma: 0.5, grain: 0.3, vignette: 0.35, leak: 0.2 },
  },
  {
    id: "bubblegum",
    name: "bubblegum",
    mood: "pastel pink candy, soft & milky",
    swatch: "linear-gradient(135deg,#fff0f8,#ffb3dc 50%,#ff7fc4)",
    grade: {
      ...base,
      exposure: 1.1,
      contrast: 0.86,
      saturation: 1.05,
      lift: 0.18,
      tint: hex("#ffa6d8"),
      tintAmt: 0.7,
      shadow: hex("#8a3a72"),
      highlight: hex("#fff5fb"),
      duotone: 0.12,
      bloomTint: hex("#ffd1ec"),
      leakColor: hex("#ffc2e6"),
    },
    effects: { ...none, bloom: 0.5, haze: 0.35, chroma: 0.15, grain: 0.25, vignette: 0.15, leak: 0.3 },
  },
  {
    id: "ghosttape",
    name: "ghost tape",
    mood: "found vhs, lavender mono, tracking errors",
    swatch: "linear-gradient(135deg,#e7defa,#8a7fb0 50%,#1c1830)",
    grade: {
      ...base,
      exposure: 1.05,
      contrast: 1.1,
      saturation: 0.15,
      lift: 0.1,
      tint: hex("#b9a6e6"),
      tintAmt: 0.5,
      shadow: hex("#1a1530"),
      highlight: hex("#efe8ff"),
      duotone: 0.55,
      bloomTint: hex("#d6c8ff"),
    },
    effects: { ...none, bloom: 0.4, haze: 0.2, chroma: 0.6, grain: 0.75, scan: 0.6, vignette: 0.55, glitch: 0.35, bleed: 0.8 },
  },
  {
    id: "redroom",
    name: "red room",
    mood: "crimson neon, after-hours, deep shadow",
    swatch: "linear-gradient(135deg,#ff6a6a,#b3002d 50%,#1a0008)",
    grade: {
      ...base,
      exposure: 1.02,
      contrast: 1.25,
      saturation: 1.2,
      lift: 0.02,
      tint: hex("#ff2a4a"),
      tintAmt: 0.85,
      shadow: hex("#1f0009"),
      highlight: hex("#ffd9d9"),
      duotone: 0.3,
      bloomTint: hex("#ff4a5e"),
      leakColor: hex("#ff2244"),
    },
    effects: { ...none, bloom: 0.6, chroma: 0.35, grain: 0.5, vignette: 0.75, leak: 0.3 },
  },
  {
    id: "moonstatic",
    name: "moon static",
    mood: "silver-blue night, quiet grain",
    swatch: "linear-gradient(135deg,#dfe6f2,#6d7fa6 50%,#0c1222)",
    grade: {
      ...base,
      exposure: 0.98,
      contrast: 1.08,
      saturation: 0.35,
      lift: 0.07,
      tint: hex("#8fa6d6"),
      tintAmt: 0.6,
      shadow: hex("#0b1430"),
      highlight: hex("#e9f0ff"),
      duotone: 0.4,
      bloomTint: hex("#c4d4ff"),
    },
    effects: { ...none, bloom: 0.45, haze: 0.2, chroma: 0.2, grain: 0.7, scan: 0.15, vignette: 0.65 },
  },
  {
    id: "raw",
    name: "no filter",
    mood: "just you",
    swatch: "linear-gradient(135deg,#ddd,#888 50%,#222)",
    grade: { ...base },
    effects: { ...none },
  },
];

export const EFFECT_LABELS: { key: keyof Effects; label: string }[] = [
  { key: "bloom", label: "glow" },
  { key: "haze", label: "haze" },
  { key: "chroma", label: "rgb split" },
  { key: "grain", label: "grain" },
  { key: "scan", label: "scanlines" },
  { key: "curve", label: "crt curve" },
  { key: "vignette", label: "vignette" },
  { key: "glitch", label: "glitch" },
  { key: "leak", label: "light leak" },
  { key: "bleed", label: "vhs bleed" },
];

export function presetById(id: string) {
  return PRESETS.find((p) => p.id === id) ?? PRESETS[0];
}
