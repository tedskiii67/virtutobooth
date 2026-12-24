"use client";

import { useCallback, useEffect, useRef } from "react";
import { PRESETS, type FilterParams, type Preset } from "@/lib/presets";
import { exportRenderer } from "@/lib/renderer";

export const THUMB_W = 320;
export const THUMB_H = 240;

export type ThumbSource = {
  src: CanvasImageSource;
  w: number;
  h: number;
  mirror?: boolean;
};

type Opts = {
  /** Called every tick; return what to preview (camera, a photo, the sample scene). */
  getSource: () => ThumbSource | null;
  /** Optional live params for one preset (e.g. the selected one with the user's tweaks). */
  getOverride?: () => { id: string; params: FilterParams } | null;
  active: boolean;
  fps?: number;
  /** render size of each preview; defaults to 320 × 240 */
  size?: [number, number];
};

/**
 * Renders every preset onto its own little 2D canvas from one shared WebGL renderer.
 * The source is cover-cropped and downscaled once per tick, so ten previews stay cheap.
 */
export function useFilterThumbs({ getSource, getOverride, active, fps = 10, size }: Opts) {
  const TW = size?.[0] ?? THUMB_W;
  const TH = size?.[1] ?? THUMB_H;
  const canvases = useRef(new Map<string, HTMLCanvasElement>());
  const refFns = useRef(new Map<string, (el: HTMLCanvasElement | null) => void>());
  const srcRef = useRef(getSource);
  const ovRef = useRef(getOverride);
  useEffect(() => {
    srcRef.current = getSource;
    ovRef.current = getOverride;
  });

  const register = useCallback((id: string) => {
    let fn = refFns.current.get(id);
    if (!fn) {
      fn = (el) => {
        if (el) canvases.current.set(id, el);
        else canvases.current.delete(id);
      };
      refFns.current.set(id, fn);
    }
    return fn;
  }, []);

  useEffect(() => {
    if (!active) return;
    let renderer: ReturnType<typeof exportRenderer>;
    try {
      renderer = exportRenderer();
    } catch {
      return; // no WebGL: cards fall back to their css swatch
    }
    const small = document.createElement("canvas");
    small.width = TW;
    small.height = TH;
    const sctx = small.getContext("2d")!;
    sctx.imageSmoothingQuality = "high";

    let raf = 0;
    let last = -Infinity;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 1000 / fps) return;
      if (document.hidden) return;
      const s = srcRef.current();
      if (!s || !s.w || !s.h) return;
      // a still photo barely changes (only the grain): refresh it far less often
      if (!(s.src instanceof HTMLVideoElement) && now - last < 1000 / Math.min(fps, 2)) return;
      // reduced motion: slow, calm refresh
      if (still && now - last < 1000) return;

      // cover-crop the source into the small working canvas
      const aspect = TW / TH;
      let cw = s.w;
      let ch = s.h;
      if (s.w / s.h > aspect) cw = s.h * aspect;
      else ch = s.w / aspect;
      sctx.save();
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      if (s.mirror) {
        sctx.translate(TW, 0);
        sctx.scale(-1, 1);
      }
      sctx.drawImage(s.src, (s.w - cw) / 2, (s.h - ch) / 2, cw, ch, 0, 0, TW, TH);
      sctx.restore();

      last = now;
      const t = (now - t0) / 1000;
      const ov = ovRef.current?.() ?? null;
      PRESETS.forEach((p, i) => {
        const el = canvases.current.get(p.id);
        if (!el) return;
        // only the cards you can see (the panel scrolls)
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.bottom < 0 || r.top > window.innerHeight) return;
        const params = ov && ov.id === p.id ? ov.params : { ...p.grade, ...p.effects };
        const gl = renderer.render(small, TW, TH, TW, TH, params, { time: t, seed: i * 7.31 + 1 });
        const ctx = el.getContext("2d");
        ctx?.drawImage(gl, 0, 0);
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, fps, TW, TH]);

  return register;
}

type CardProps = {
  preset: Preset;
  index: number;
  selected?: boolean;
  showMood?: boolean;
  size?: "sm" | "lg";
  canvasRef: (el: HTMLCanvasElement | null) => void;
  onClick?: () => void;
};

export function FilterCard({ preset, index, selected, showMood = true, size = "sm", canvasRef, onClick }: CardProps) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      data-on={selected ? "true" : undefined}
      aria-pressed={onClick ? !!selected : undefined}
      className="chip group flex flex-col rounded-2xl p-1.5 text-left"
    >
      <div className="thumb-screen relative aspect-[4/3] w-full overflow-hidden rounded-xl" style={{ background: preset.swatch }}>
        <canvas ref={canvasRef} width={THUMB_W} height={THUMB_H} className="absolute inset-0 h-full w-full" />
        <span className="pixel absolute left-2 top-1 z-10 text-sm text-white/90 [text-shadow:0_0_6px_#000]">
          CH {String(index + 1).padStart(2, "0")}
        </span>
        {selected && (
          <span className="pixel absolute right-2 top-1 z-10 text-sm text-[#ff7a96] [text-shadow:0_0_8px_#ff2d6f]">● ON AIR</span>
        )}
        <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-2.5 pb-1.5 pt-8">
          <span className={`block font-serif italic leading-none text-white [text-shadow:0_0_10px_rgba(201,184,255,0.8)] ${size === "lg" ? "text-2xl" : "text-xl"}`}>
            {preset.name}
          </span>
        </div>
      </div>
      {showMood && <p className="px-1.5 pb-1 pt-2 text-[11px] leading-snug text-paper/55">{preset.mood}</p>}
    </Tag>
  );
}
