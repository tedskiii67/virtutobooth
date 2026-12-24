"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_OVERLAYS, fontVar, type OverlayKey, type Overlays } from "@/lib/overlays";
import { PRESETS, presetById } from "@/lib/presets";
import { exportRenderer, FilterRenderer } from "@/lib/renderer";
import { SAMPLE_SRC } from "@/lib/sample";
import { drawSticker, type StickerArt } from "@/lib/stickers";
import { composeStrip } from "@/lib/strip";

/**
 * The landing page as one long scroll through a single fullscreen stage:
 *   1. a photobooth standing in the crt room — scroll walks you up to it, the curtain parts
 *   2. you fall into the tv inside; every channel (filter) slides past behind a blurred peephole
 *   3. stickers slap onto the photo one by one
 *   4. the finished strip prints out of a slot
 * then a plain-scrolling list of every channel and the way in.
 */

const CHANNELS = PRESETS.filter((p) => p.id !== "raw");
const N = CHANNELS.length;

const T = {
  walk: [0, 0.06],
  curtain: [0.022, 0.062],
  dive: [0.058, 0.115],
  channels: [0.12, 0.6],
  toStickers: [0.605, 0.625],
  stickers: [0.63, 0.75],
  toStrip: [0.765, 0.79],
  print: [0.79, 0.86],
  outro: [0.88, 0.97],
} as const;

type Range = readonly [number, number];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p: number, [a, b]: Range) => clamp((p - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const backOut = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

// stuck around the photo in the sticker scene: x/y as fractions of the screen, s = size vs screen width
const PHOTO_STICKERS: { art: StickerArt; x: number; y: number; s: number; r: number }[] = [
  // decorated like a purikura print: on the photo, around the faces (which sit centre / upper-middle)
  { art: "wingHeart", x: 0.15, y: 0.15, s: 0.27, r: -0.25 },
  { art: "bow", x: 0.87, y: 0.14, s: 0.21, r: 0.3 },
  { art: "teddy", x: 0.85, y: 0.79, s: 0.27, r: 0.14 },
  { art: "star", x: 0.12, y: 0.83, s: 0.18, r: -0.2 },
  { art: "phone", x: 0.08, y: 0.48, s: 0.19, r: -0.35 },
  { art: "disc", x: 0.93, y: 0.47, s: 0.19, r: 0.2 },
  { art: "cross", x: 0.5, y: 0.07, s: 0.15, r: 0.06 },
  { art: "butterfly", x: 0.33, y: 0.9, s: 0.17, r: -0.12 },
  { art: "pixelHeart", x: 0.64, y: 0.91, s: 0.15, r: 0.18 },
  { art: "tv", x: 0.69, y: 0.09, s: 0.17, r: -0.15 },
  { art: "liquidHeart", x: 0.31, y: 0.08, s: 0.15, r: 0.25 },
  { art: "bow", x: 0.13, y: 0.66, s: 0.15, r: -0.2 },
];

const STRIP_LOOKS = ["dreamhaze", "neonroom", "skychannel", "digicam"];
const ov = (...keys: OverlayKey[]): Overlays => ({ ...DEFAULT_OVERLAYS, ...Object.fromEntries(keys.map((k) => [k, true])) });
const STRIP_STICKERS = [ov("wingHeart", "bow"), ov("teddy", "date"), ov("butterfly", "halo"), ov("tv", "disc")];

function Decal({ art, size, rot, className, style }: { art: StickerArt; size: number; rot: number; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const px = Math.max(16, Math.round(size));
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    drawSticker(ctx, art, c.width / 2, c.height / 2, c.width * 0.74, rot, 1);
  }, [art, rot, px]);
  return <canvas ref={ref} width={px * 2} height={px * 2} style={{ width: px, height: px, ...style }} className={className} />;
}

export default function Scrolly() {
  const stageRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const liveId = useRef("dreamhaze");
  const liveOn = useRef(true);
  const [p, setP] = useState(0);
  const [vp, setVp] = useState({ w: 1280, h: 800 });
  const [frames, setFrames] = useState<Record<string, string>>({});
  const [strip, setStrip] = useState<{ src: string; aspect: number } | null>(null);

  // ---------- scroll → progress ----------
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = stageRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      setP(total > 0 ? clamp(-r.top / total) : 0);
      setVp((v) => (v.w === window.innerWidth && v.h === window.innerHeight ? v : { w: window.innerWidth, h: window.innerHeight }));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);

  // ---------- sample photo → a still per channel + the demo strip ----------
  useEffect(() => {
    let dead = false;
    const img = new Image();
    img.src = SAMPLE_SRC;
    const urls: string[] = [];
    // one still at a time, in the browser's spare moments, encoded off the main thread
    // (toBlob), so the first seconds of scrolling stay smooth
    const idle = () =>
      new Promise<void>((res) =>
        "requestIdleCallback" in window ? window.requestIdleCallback(() => res(), { timeout: 400 }) : setTimeout(res, 16),
      );
    const encode = (c: HTMLCanvasElement, q: number) =>
      new Promise<string>((res) =>
        c.toBlob((b) => {
          const u = b ? URL.createObjectURL(b) : c.toDataURL("image/jpeg", q);
          if (b) urls.push(u);
          res(u);
        }, "image/jpeg", q),
      );
    img.onload = async () => {
      if (dead) return;
      imgRef.current = img;
      const r = exportRenderer();
      for (const ch of CHANNELS) {
        await idle();
        if (dead) return;
        const c = r.render(img, img.naturalWidth, img.naturalHeight, 640, 480, { ...ch.grade, ...ch.effects }, { time: 1.3, seed: 4 });
        const u = await encode(c, 0.86);
        if (dead) return;
        setFrames((f) => ({ ...f, [ch.id]: u }));
      }

      await document.fonts.ready;
      await idle();
      if (dead) return;
      const base = document.createElement("canvas");
      base.width = img.naturalWidth;
      base.height = img.naturalHeight;
      base.getContext("2d")!.drawImage(img, 0, 0);
      const looks = STRIP_LOOKS.map((id) => presetById(id));
      const sc = composeStrip(
        looks.map((_, i) => ({ canvas: base, seed: 3 + i * 17 })),
        {
          layout: "strip4",
          theme: "midnight",
          params: { ...looks[0].grade, ...looks[0].effects },
          shotParams: looks.map((l) => ({ ...l.grade, ...l.effects })),
          overlays: DEFAULT_OVERLAYS,
          shotOverlays: STRIP_STICKERS,
          caption: "virtutobooth",
          serif: fontVar("--font-instrument", "serif"),
          mono: fontVar("--font-vt323", "monospace"),
          date: new Date(),
        },
      );
      const u = await encode(sc, 0.9);
      if (!dead) setStrip({ src: u, aspect: sc.width / sc.height });
    };
    return () => {
      dead = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // ---------- the one live screen in the middle ----------
  useEffect(() => {
    const c = liveRef.current;
    if (!c) return;
    let renderer: FilterRenderer;
    try {
      renderer = new FilterRenderer(c);
    } catch {
      return;
    }
    let raf = 0;
    let last = 0;
    let drawn = "";
    const t0 = performance.now();
    // reduced motion: a still frame per channel instead of animated grain
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 33 || !liveOn.current || document.hidden) return;
      const img = imgRef.current;
      if (!img) return;
      if (still && drawn === liveId.current) return;
      last = now;
      drawn = liveId.current;
      const pr = presetById(liveId.current);
      renderer.render(img, img.naturalWidth, img.naturalHeight, 800, 600, { ...pr.grade, ...pr.effects }, { time: (now - t0) / 1000, seed: 2 });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // ---------- geometry ----------
  const { w: W, h: H } = vp;
  const mobile = W < 700;
  const pw = mobile ? W * 0.86 : Math.min(W * 0.54, H * 0.54 * (4 / 3));
  const ph = pw * 0.75;
  const gap = mobile ? 16 : pw * 0.06;
  const cx = W / 2;

  // booth (sizes relative to its doorway), big enough to fill the first screen
  const dw = mobile ? W * 0.44 : Math.min(W * 0.27, H * 0.35);
  const dh = dw * 1.5;
  const side = dw * 0.62;
  const marquee = dw * 0.46;
  const fr = dw * 0.07;
  const kick = dw * 0.34;
  const bw = dw + side * 2;
  const bh = marquee + fr * 2 + dh + kick;
  const bx = -bw / 2;
  const by = -dh * 0.45 - marquee - fr * 2;
  const doorX = -dw / 2;
  const doorY = -dh * 0.45;
  const cyBooth = Math.max(H * 0.09, (H - bh) / 2 + H * 0.02) - by;
  const cyScreen = H * (mobile ? 0.4 : 0.43);

  // ---------- timeline ----------
  const walk = ease(seg(p, T.walk));
  const curtain = ease(seg(p, T.curtain));
  const dive = ease(seg(p, T.dive));
  const chT = seg(p, T.channels);
  const f = chT * (N - 1);
  const idx = Math.round(f);
  const off = Math.abs(f - idx);
  const toStk = ease(seg(p, T.toStickers));
  const stkT = seg(p, T.stickers);
  const toStrip = ease(seg(p, T.toStrip));
  const print = ease(seg(p, T.print));
  const outro = ease(seg(p, T.outro));

  const scene =
    p < T.channels[0] - 0.004
      ? "intro"
      : p < T.toStickers[1]
        ? "channels"
        : p < T.toStrip[0]
          ? "stickers"
          : p < T.outro[0] + 0.02
            ? "strip"
            : "outro";
  // the booth's doorway and the tv screen share one centre, which slides from booth to screen
  const inside = p < 0.5 ? dive : 1 - outro;
  const cy = lerp(cyBooth, cyScreen, inside);
  const liveKey = scene === "stickers" || scene === "strip" || scene === "outro" ? "digicam" : CHANNELS[idx].id;

  // the booth walks closer, then flies past; at the end you step back out of it
  const boothScale = p < 0.5 ? lerp(1, 1.7, walk) * lerp(1, 3.4, dive) : lerp(2.6, 1, outro);
  const boothOpacity = p < 0.5 ? 1 - seg(dive, [0.25, 0.75]) : seg(outro, [0, 0.45]);
  const curtainOpen = p < 0.5 ? curtain : 1 - seg(outro, [0.45, 0.95]);
  // tv inside the booth: starts doorway-sized, ends as the full screen
  const pad = Math.max(12, pw * 0.026);
  const tvStart = (dw * 0.8) / (pw + pad * 2);
  const ws = lerp(tvStart * lerp(1, 1.7, walk), 1, dive) * lerp(1, 0.42, toStrip);
  const bezel = lerp(tvStart * 1.7, 2.8, dive);
  const bezelOpacity = (1 - seg(dive, [0.5, 0.92])) * (p < T.walk[0] ? 0 : 1);
  const neighbours = seg(dive, [0.55, 1]) * (1 - toStk);
  const screenOpacity = 1 - toStrip;
  const liveOpacity = scene === "channels" ? 1 - clamp(off * 5) * (1 - toStk) : 1;
  const peep = seg(dive, [0.6, 1]) * (1 - toStrip);
  // the live screen only renders while you can actually see it
  const liveVisible = curtain > 0.05 && toStrip < 1 && liveOpacity > 0.02;
  useEffect(() => {
    liveId.current = liveKey;
    liveOn.current = liveVisible;
  }, [liveKey, liveVisible]);

  const scrollToP = (target: number) => {
    const el = stageRef.current;
    if (!el) return;
    const top = el.offsetTop + target * (el.offsetHeight - window.innerHeight);
    window.scrollTo({ top, behavior: "smooth" });
  };
  const goChannel = (i: number) => scrollToP(T.channels[0] + (clamp(i, 0, N - 1) / (N - 1)) * (T.channels[1] - T.channels[0]) + 0.0005);

  let title = "";
  let counter: [string, string] | null = null;
  if (scene === "channels") {
    title = CHANNELS[idx].name;
    counter = [String(idx + 1).padStart(2, "0"), String(N)];
  } else if (scene === "stickers") {
    counter = [String(clamp(Math.floor(stkT * 13), 0, 12)).padStart(2, "0"), "12"];
  }
  // the opening is just the booth — no title card until you're inside
  // the big bottom-left title card is only the channel name; other scenes use the top caption
  const showTitle = scene === "channels";
  const caption =
    p < 0.03 ? "" : scene === "intro" || scene === "channels" ? "try all 15 filters" : scene === "stickers" ? "add cute stickers" : scene === "strip" ? "print your photostrip" : "";
  const captionOpacity = scene === "intro" ? seg(p, [0.03, 0.05]) : 1;
  const titleOpacity = scene === "channels" ? seg(dive, [0.8, 1]) : 1;

  const screenLeft = cx - pw / 2;
  const screenTop = cy - ph / 2;

  return (
    <div className="relative">

      {/* ================= the stage ================= */}
      <div ref={stageRef} className="relative h-[720vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          {/* booth interior (behind the tv) */}
          <div
            className="absolute"
            style={{ left: cx, top: cy, transform: `scale(${boothScale})`, transformOrigin: "0 0", opacity: boothOpacity }}
          >
            <div
              className="absolute bg-[radial-gradient(90%_60%_at_50%_0%,rgba(255,120,220,0.35),transparent_70%),linear-gradient(#140822,#05030c)]"
              style={{ left: doorX, top: doorY, width: dw, height: dh }}
            />
          </div>

          {/* the screen system: tv bezel, channel track, live screen, stickers */}
          <div
            className="absolute inset-0"
            style={{ transform: `scale(${ws})`, transformOrigin: `${cx}px ${cy}px`, opacity: screenOpacity }}
          >
            {/* tv body */}
            <div
              className="crt absolute"
              style={{
                position: "absolute",
                left: screenLeft - pad,
                top: screenTop - pad,
                width: pw + pad * 2,
                height: ph + pad * 2 + pad * 2.4,
                padding: pad,
                transform: `scale(${bezel / ws})`,
                transformOrigin: `${pad + pw / 2}px ${pad + ph / 2}px`,
                opacity: bezelOpacity,
              }}
            >
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-end" style={{ height: pad * 2.6, paddingInline: pad * 1.4 }}>
                <span className="flex gap-2">
                  <span className="rounded-full bg-[#ff3b6b] shadow-[0_0_10px_#ff3b6b]" style={{ width: pad * 0.6, height: pad * 0.6 }} />
                  <span className="rounded-full bg-white/20" style={{ width: pad * 0.6, height: pad * 0.6 }} />
                </span>
              </div>
            </div>

            {/* channel track */}
            <div className="absolute left-0" style={{ top: screenTop, transform: `translateX(${screenLeft - f * (pw + gap)}px)` }}>
              {CHANNELS.map((ch, i) => {
                const d = Math.abs(i - f);
                if (d > 3.2) return null;
                return (
                  <div
                    key={ch.id}
                    className="crt-screen absolute"
                    style={{
                position: "absolute",
                      left: i * (pw + gap),
                      width: pw,
                      height: ph,
                      transform: `scale(${1 - Math.min(1, d) * 0.1})`,
                      opacity: d < 0.5 ? 1 : neighbours,
                    }}
                  >
                    {frames[ch.id] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={frames[ch.id]}
                        alt=""
                        className="h-full w-full object-cover"
                        // static blur on its own layer: rasterised once, then only moved
                        style={{ filter: d < 0.5 ? undefined : "blur(5px)", willChange: "transform" }}
                      />
                    ) : (
                      <div className="tv-static h-full w-full" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* live screen */}
            <div className="crt-screen absolute" style={{ position: "absolute", left: screenLeft, top: screenTop, width: pw, height: ph, opacity: liveOpacity }}>
              <canvas ref={liveRef} width={800} height={600} className="absolute inset-0 h-full w-full" />
              <div key={liveKey} className="tv-static static-flash pointer-events-none absolute inset-0" />
            </div>

            {/* stickers slapping on */}
            {scene !== "channels" &&
              scene !== "intro" &&
              PHOTO_STICKERS.map((s, k) => {
                const a = clamp(stkT * 13 - k);
                if (a <= 0) return null;
                const size = s.s * pw;
                return (
                  <Decal
                    key={`${s.art}-${k}`}
                    art={s.art}
                    size={size}
                    rot={s.r}
                    className="pointer-events-none absolute"
                    style={{
                      left: screenLeft + s.x * pw - size / 2,
                      top: screenTop + s.y * ph - size / 2,
                      opacity: clamp(a * 4),
                      transform: `translateY(${(1 - backOut(a)) * -40}px) scale(${lerp(2.1, 1, backOut(a))}) rotate(${(1 - a) * 0.6}rad)`,
                      filter: `drop-shadow(0 ${lerp(26, 4, a)}px ${lerp(22, 5, a)}px rgba(40,0,40,${lerp(0.25, 0.45, a)}))`,
                    }}
                  />
                );
              })}
          </div>

          {/* booth front (frame, curtain, signage) */}
          <div
            className="absolute"
            style={{
              left: cx,
              top: cy,
              transform: `scale(${boothScale})`,
              transformOrigin: "0 0",
              opacity: boothOpacity,
              pointerEvents: (p < 0.5 && curtain < 0.3) || outro > 0.6 ? "auto" : "none",
            }}
          >
            <Booth
              x={bx}
              y={by}
              w={bw}
              h={bh}
              dw={dw}
              dh={dh}
              doorX={doorX}
              doorY={doorY}
              marquee={marquee}
              fr={fr}
              side={side}
              kick={kick}
              curtain={curtainOpen}
              strip={strip}
              onEnter={p < 0.5 ? () => goChannel(0) : undefined}
            />
          </div>

          {/* peephole: everything outside the screen goes soft and dark */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: peep,
              // a plain tint (no backdrop-filter): the neighbouring channels blur themselves once
              background: "rgba(7,6,26,0.55)",
              maskImage: `radial-gradient(ellipse ${pw * 0.68}px ${ph * 0.72}px at ${cx}px ${cy}px, transparent 78%, #000 100%)`,
              WebkitMaskImage: `radial-gradient(ellipse ${pw * 0.68}px ${ph * 0.72}px at ${cx}px ${cy}px, transparent 78%, #000 100%)`,
            }}
          />

          {/* the printer */}
          {toStrip > 0 && (
            <Printer W={W} H={H} mobile={mobile} appear={toStrip * (1 - seg(outro, [0, 0.4]))} print={print} strip={strip} />
          )}

          {/* caption, top centre: what this part of the booth does */}
          {caption && (
            <div className="pointer-events-none absolute inset-x-0 top-[3vh] z-20 flex justify-center overflow-hidden px-6 pb-2">
              <p
                key={caption}
                className="chrome title-in text-center italic leading-none text-[clamp(2rem,4.6vw,3.8rem)]"
                style={{ opacity: captionOpacity }}
              >
                {caption}
              </p>
            </div>
          )}

          {/* the way in, always one click away */}
          <Link
            href="/booth"
            className={`shoot-btn absolute bottom-[19vh] right-5 z-10 rounded-full px-6 py-3 text-base font-semibold text-[#3a0633] md:bottom-[5vh] md:right-10 md:block md:px-7 md:py-3.5 md:text-lg ${
              scene === "outro" ? "!hidden" : scene === "channels" || scene === "stickers" ? "hidden" : "block"
            }`}
          >
            try it for yourself ✦
          </Link>

          {/* ---------- type ---------- */}
          {showTitle && (
            <div className="pointer-events-none absolute bottom-[3vh] left-5 right-5 md:left-10 md:right-10" style={{ opacity: titleOpacity }}>
              <div className="overflow-hidden pb-[0.06em]">
                <h1
                  key={`t-${title}`}
                  className="display display-chrome title-in text-[clamp(3.2rem,11vw,11rem)]"
                >
                  {title}
                </h1>
              </div>
            </div>
          )}

          {counter && (
            <div className="absolute bottom-[24vh] right-5 flex flex-row-reverse items-end gap-4 md:bottom-auto md:right-10 md:top-1/2 md:-translate-y-1/2 md:flex-col md:items-end md:gap-3">
              <div className="text-right">
                <p className="display display-chrome text-5xl md:text-6xl">{counter[0]}</p>
                <p className="display text-2xl text-white/35 md:text-3xl">{counter[1]}</p>
              </div>
              {scene === "channels" && (
                <>
                  <div className="hidden flex-col items-end gap-[5px] md:flex">
                    {CHANNELS.map((ch, i) => (
                      <button
                        key={ch.id}
                        onClick={() => goChannel(i)}
                        aria-label={`go to ${ch.name}`}
                        className={`h-[3px] rounded-full transition-all ${i === idx ? "w-7 bg-pink shadow-[0_0_8px_#ff4fd8]" : "w-3 bg-white/30 hover:bg-white/60"}`}
                      />
                    ))}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex gap-2">
                      <button onClick={() => goChannel(idx - 1)} aria-label="previous channel" className="chip grid h-9 w-9 place-items-center rounded-full">
                        ↑
                      </button>
                      <button onClick={() => goChannel(idx + 1)} aria-label="next channel" className="chip grid h-9 w-9 place-items-center rounded-full">
                        ↓
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}

function Booth(b: {
  x: number;
  y: number;
  w: number;
  h: number;
  dw: number;
  dh: number;
  doorX: number;
  doorY: number;
  marquee: number;
  fr: number;
  side: number;
  kick: number;
  curtain: number;
  strip: { src: string; aspect: number } | null;
  onEnter?: () => void;
}) {
  const r = b.dw * 0.08;
  // body with the doorway cut out
  const hx = b.doorX - b.x;
  const hy = b.doorY - b.y;
  const clip =
    `path(evenodd, "M${r} 0 H${b.w - r} A${r} ${r} 0 0 1 ${b.w} ${r} V${b.h} H0 V${r} A${r} ${r} 0 0 1 ${r} 0 Z ` +
    `M${hx} ${hy} H${hx + b.dw} V${hy + b.dh} H${hx} Z")`;
  const u = b.dw / 100; // type unit
  const stripH = b.dh * 0.82;
  const stripW = b.strip ? stripH * b.strip.aspect : stripH * 0.3;
  return (
    <div className="absolute" style={{ left: b.x, top: b.y, width: b.w, height: b.h }}>
      {/* curtain in the doorway — tap it to go straight in */}
      <Door onEnter={b.onEnter} style={{ left: hx, top: hy, width: b.dw, height: b.dh }}>
        <div className="curtain absolute inset-y-0 left-0 w-[53%]" style={{ transform: `translateX(${-b.curtain * 100}%) skewX(${b.curtain * 4}deg)` }} />
        <div className="curtain absolute inset-y-0 right-0 w-[53%]" style={{ transform: `translateX(${b.curtain * 100}%) skewX(${-b.curtain * 4}deg)` }} />
        <div className="absolute inset-x-0 top-0 h-[7%] bg-gradient-to-b from-black/70 to-transparent" />
        <div className="absolute inset-0 bg-pink/0 transition group-hover:bg-pink/15" />
        {!b.onEnter && (
          <span
            className="chrome absolute inset-x-0 top-1/2 -translate-y-1/2 text-center italic leading-[0.95] transition-transform group-hover:scale-105"
            style={{ fontSize: b.dw * 0.17, opacity: clamp(1 - b.curtain * 3) }}
          >
            try it
            <br />
            for yourself
            <br />
            <span style={{ fontSize: b.dw * 0.1 }}>✦</span>
          </span>
        )}
      </Door>

      {/* body */}
      <div className="booth-body absolute inset-0" style={{ clipPath: clip, borderRadius: r }} />
      {/* doorway trim */}
      <div
        className="pointer-events-none absolute rounded-[3px] shadow-[0_0_0_2px_rgba(255,255,255,0.85),0_0_18px_4px_rgba(255,180,240,0.8),inset_0_0_24px_rgba(0,0,0,0.6)]"
        style={{ left: hx, top: hy, width: b.dw, height: b.dh }}
      />

      {/* marquee */}
      <div
        className="booth-marquee absolute flex flex-col items-center justify-center"
        style={{ left: b.fr, top: b.fr, width: b.w - b.fr * 2, height: b.marquee, borderRadius: r * 0.8 }}
      >
        <span className="chrome italic leading-none" style={{ fontSize: u * 27 }}>
          virtutobooth
        </span>
      </div>
      <Decal art="wingHeart" size={b.dw * 0.42} rot={-0.3} className="absolute" style={{ left: -b.dw * 0.1, top: -b.dw * 0.14 }} />

      {/* left panel: coin slot & sign */}
      <div className="absolute flex flex-col items-center" style={{ left: 0, top: hy, width: hx, height: b.dh, gap: u * 8, paddingTop: u * 10 }}>
        <span className="rounded-full bg-[#2a0526] shadow-[inset_0_2px_4px_rgba(0,0,0,0.8),0_0_10px_rgba(142,243,255,0.8)]" style={{ width: u * 7, height: u * 26 }} />
        <Decal art="bow" size={b.dw * 0.34} rot={0.25} />
      </div>

      {/* right panel: sample strip in a display case */}
      <div className="absolute flex items-start justify-center" style={{ left: hx + b.dw, top: hy, width: b.side, height: b.dh, paddingTop: u * 6 }}>
        <div className="rounded-[4px] bg-black/50 p-[3%] shadow-[inset_0_0_10px_rgba(0,0,0,0.8),0_0_0_2px_rgba(255,255,255,0.6)]" style={{ height: stripH }}>
          {b.strip ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.strip.src} alt="" style={{ height: "100%", width: stripW }} className="block" />
          ) : (
            <div className="tv-static h-full" style={{ width: stripW }} />
          )}
        </div>
      </div>

      {/* kick panel */}
      <div
        className="absolute flex items-center justify-center"
        style={{ left: 0, right: 0, bottom: 0, height: b.kick, gap: u * 8 }}
      >
        <span className="h-px w-[60%] bg-white/50" />
      </div>
      <Decal art="star" size={b.dw * 0.26} rot={0.3} className="absolute" style={{ right: -b.dw * 0.06, bottom: b.kick * 0.5 }} />
    </div>
  );
}

function Printer({
  W,
  H,
  mobile,
  appear,
  print,
  strip,
}: {
  W: number;
  H: number;
  mobile: boolean;
  appear: number;
  print: number;
  strip: { src: string; aspect: number } | null;
}) {
  const sh = H * (mobile ? 0.56 : 0.6);
  const sw = strip ? sh * strip.aspect : sh * 0.3;
  const x = W / 2;
  const slotY = H * 0.13;
  return (
    <div className="pointer-events-none absolute inset-0" style={{ opacity: appear }}>
      {/* slot */}
      <div
        className="absolute rounded-full bg-[#05030b] shadow-[0_0_0_2px_rgba(255,255,255,0.15),0_0_30px_rgba(255,79,216,0.7)]"
        style={{ left: x - sw / 2 - 26, top: slotY - 9, width: sw + 52, height: 18 }}
      >
        <div className="absolute inset-x-6 top-1/2 h-[2px] -translate-y-1/2 bg-pink shadow-[0_0_10px_#ff4fd8]" />
      </div>
      <div className="absolute overflow-hidden" style={{ left: x - sw / 2, top: slotY, width: sw, height: H - slotY }}>
        <div style={{ transform: `translateY(${(print - 1) * 100}%)` }}>
          {strip ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={strip.src} alt="a printed virtutobooth photostrip" style={{ width: sw, height: sh }} className="block shadow-[0_30px_80px_-20px_rgba(255,79,216,0.6)]" />
          ) : (
            <div className="tv-static" style={{ width: sw, height: sh }} />
          )}
        </div>
      </div>
    </div>
  );
}

/** The booth's doorway: on the way in it scrolls you inside, at the end it opens the real booth. */
function Door({ onEnter, style, children }: { onEnter?: () => void; style: React.CSSProperties; children: React.ReactNode }) {
  const cls = "group absolute block cursor-pointer overflow-hidden";
  if (onEnter)
    return (
      <button type="button" onClick={onEnter} aria-label="look inside the booth" className={cls} style={style}>
        {children}
      </button>
    );
  return (
    <Link href="/booth" aria-label="enter the booth" className={cls} style={style}>
      {children}
    </Link>
  );
}
