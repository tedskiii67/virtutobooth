"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EFFECT_LABELS, PRESETS, presetById, type Effects, type FilterParams } from "@/lib/presets";
import { FilterRenderer } from "@/lib/renderer";
import { DEFAULT_OVERLAYS, drawOverlays, drawStickerIcon, fontVar, OVERLAY_LABELS, type Overlays } from "@/lib/overlays";
import { composeStrip, LAYOUTS, layoutById, renderShot, THEMES, type LayoutId, type Shot, type ThemeId } from "@/lib/strip";
import { beep, shutter } from "@/lib/sfx";
import { sampleImage } from "@/lib/sample";
import { FilterCard, useFilterThumbs } from "./FilterThumbs";

type Phase = "setup" | "shooting" | "review";
type Decision = "keep" | "retake" | "stop";
type Look = { presetId: string; effects: Effects };
type Tab = "filter" | "effects" | "stickers" | "layout" | "frame";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function previewSize(aspect: number): [number, number] {
  return aspect >= 1 ? [960, Math.round(960 / aspect)] : [Math.round(960 * aspect), 960];
}

async function fileToCanvas(file: File) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}

function stampName() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `virtutobooth-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function downloadCanvas(c: HTMLCanvasElement, name: string, type = "image/png", q?: number) {
  c.toBlob(
    (b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    },
    type,
    q,
  );
}

export default function Booth() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [tab, setTab] = useState<Tab>("filter");
  const [layoutId, setLayoutId] = useState<LayoutId>("strip4");
  const [presetId, setPresetId] = useState("dreamhaze");
  const [effects, setEffects] = useState<Effects>(() => presetById("dreamhaze").effects);
  const [overlays, setOverlays] = useState<Overlays>(DEFAULT_OVERLAYS);
  const [caption, setCaption] = useState("virtutobooth");
  const [theme, setTheme] = useState<ThemeId>("midnight");
  const [timer, setTimer] = useState(3);
  const [mirror, setMirror] = useState(true);
  const [shots, setShots] = useState<(Shot | null)[]>([]);
  const [thumbs, setThumbs] = useState<(string | null)[]>([]);
  const [count, setCount] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [activeShot, setActiveShot] = useState(0);
  const [camState, setCamState] = useState<"loading" | "ready" | "error">("loading");
  const [camError, setCamError] = useState("");
  const [glError, setGlError] = useState("");
  const [composing, setComposing] = useState(false);
  // the shot that was just taken and waits for keep / retake
  const [checking, setChecking] = useState<{ idx: number; last: boolean } | null>(null);

  const layout = layoutById(layoutId);
  const preset = presetById(presetId);
  const params: FilterParams = useMemo(() => ({ ...preset.grade, ...effects }), [preset, effects]);

  // per-shot looks: a shot without one follows the strip's filter
  const [looks, setLooks] = useState<Record<number, Look>>({});
  const [scopeRaw, setScope] = useState<"all" | number>("all");
  const scope = scopeRaw !== "all" && scopeRaw < layout.shots ? scopeRaw : "all";
  const paramsFor = useCallback(
    (i: number): FilterParams => {
      const l = looks[i];
      return l ? { ...presetById(l.presetId).grade, ...l.effects } : params;
    },
    [looks, params],
  );
  const scopeLook = scope === "all" ? null : looks[scope] ?? null;
  const curPresetId = scopeLook?.presetId ?? presetId;
  const curPreset = presetById(curPresetId);
  const curEffects = scopeLook?.effects ?? effects;
  const scopeParams = scope === "all" ? params : paramsFor(scope);
  const liveParams = phase === "shooting" ? paramsFor(activeShot) : scopeParams;

  // per-shot sticker sets: a shot without one uses the strip's stickers
  const [shotOv, setShotOv] = useState<Record<number, Overlays>>({});
  const overlaysFor = useCallback((i: number): Overlays => shotOv[i] ?? overlays, [shotOv, overlays]);
  const curOverlays = scope === "all" ? overlays : overlaysFor(scope);
  const liveOverlays = phase === "shooting" ? overlaysFor(activeShot) : curOverlays;
  const slots = useMemo(() => Array.from({ length: layout.shots }, (_, i) => shots[i] ?? null), [shots, layout.shots]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const ovRef = useRef<HTMLCanvasElement>(null);
  const stripHostRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);

  // latest values for the render loop / async session without re-subscribing
  const frozen = checking ? (shots[checking.idx] ?? null) : null;
  const live = useRef({ params: liveParams, overlays: liveOverlays, caption, mirror, layout, phase, timer, frozen });
  useEffect(() => {
    live.current = { params: liveParams, overlays: liveOverlays, caption, mirror, layout, phase, timer, frozen };
  });

  // ---------- filter preview thumbnails ----------
  // live camera preview through every filter; the landing sample photo only while the camera is off
  const thumbRef = useFilterThumbs({
    active: tab === "filter" && phase !== "shooting",
    fps: 5,
    getSource: () => {
      const v = videoRef.current;
      if (camState === "ready" && v && v.readyState >= 2 && v.videoWidth) {
        return { src: v, w: v.videoWidth, h: v.videoHeight, mirror: live.current.mirror };
      }
      const im = sampleImage();
      return im ? { src: im, w: im.naturalWidth, h: im.naturalHeight } : null;
    },
    getOverride: () => ({ id: curPresetId, params: scopeParams }),
  });

  // ---------- camera ----------
  const startCamera = useCallback(async () => {
    setCamState("loading");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("this browser can't open a camera (needs https or localhost)");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1920 }, height: { ideal: 1440 } },
        audio: false,
      });
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();
      setCamState("ready");
    } catch (e) {
      setCamError(e instanceof Error ? e.message : String(e));
      setCamState("error");
    }
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- kicking off an external system (camera)
    void startCamera();
    return () => {
      const s = v?.srcObject as MediaStream | null;
      s?.getTracks().forEach((t) => t.stop());
    };
  }, [startCamera]);

  // ---------- live render loop ----------
  useEffect(() => {
    let renderer: FilterRenderer;
    try {
      renderer = new FilterRenderer(glRef.current!);
    } catch (e) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- surfacing a WebGL init failure
      setGlError(e instanceof Error ? e.message : String(e));
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const serif = fontVar("--font-instrument", "serif");
    const mono = fontVar("--font-vt323", "monospace");
    let lastFrame = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const L = live.current;
      if (L.phase === "review" || document.hidden) return;
      // cameras deliver ~30fps; drawing at 60 only burns battery
      if (now - lastFrame < 30) return;
      lastFrame = now;
      const v = videoRef.current;
      const t = (performance.now() - t0) / 1000;
      const [w, h] = previewSize(L.layout.aspect);
      const F = L.frozen;
      if (F) {
        // just-taken shot, held on screen while you decide
        renderer.render(F.canvas, F.canvas.width, F.canvas.height, w, h, L.params, { time: t, seed: F.seed, mirror: false });
      } else if (v && v.readyState >= 2 && v.videoWidth) {
        renderer.render(v, v.videoWidth, v.videoHeight, w, h, L.params, { time: t, seed: 0, mirror: L.mirror });
      }
      const oc = ovRef.current;
      if (oc) {
        if (oc.width !== w) oc.width = w;
        if (oc.height !== h) oc.height = h;
        const ctx = oc.getContext("2d")!;
        ctx.clearRect(0, 0, w, h);
        drawOverlays(ctx, w, h, { overlays: L.overlays, caption: L.caption, serif, mono, seed: F ? F.seed : 1, time: t });
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // ---------- capture ----------
  const grabFrame = useCallback(() => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return null;
    const aspect = live.current.layout.aspect;
    const vw = v.videoWidth;
    const vh = v.videoHeight;
    let sw = vw;
    let sh = vh;
    if (vw / vh > aspect) sw = vh * aspect;
    else sh = vw / aspect;
    const c = document.createElement("canvas");
    c.width = Math.round(sw);
    c.height = Math.round(sh);
    const ctx = c.getContext("2d")!;
    if (live.current.mirror) {
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    return c;
  }, []);

  // one shot at a time: countdown → capture → hold it on screen → keep (next) or retake
  const decideRef = useRef<((d: Decision) => void) | null>(null);
  const decide = useCallback((d: Decision) => {
    const f = decideRef.current;
    decideRef.current = null;
    f?.(d);
  }, []);

  const runSession = useCallback(
    async (indices: number[], fresh: boolean) => {
      cancelRef.current = false;
      if (fresh) setShots([]);
      setPhase("shooting");
      let k = 0;
      while (k < indices.length && !cancelRef.current) {
        const idx = indices[k];
        setActiveShot(idx);
        setChecking(null);
        await sleep(k === 0 ? 0 : 250);
        for (let s = live.current.timer; s > 0; s--) {
          if (cancelRef.current) break;
          setCount(s);
          beep(s === 1 ? 1320 : 880);
          await sleep(1000);
        }
        if (cancelRef.current) break;
        setCount(null);
        const frame = grabFrame();
        shutter();
        setFlashKey((x) => x + 1);
        if (!frame) continue;
        const seed = Math.random() * 100;
        setShots((prev) => {
          const n = [...prev];
          n[idx] = { canvas: frame, seed };
          return n;
        });
        await sleep(300);
        setChecking({ idx, last: k === indices.length - 1 });
        const d = await new Promise<Decision>((r) => (decideRef.current = r));
        setChecking(null);
        if (d === "stop") cancelRef.current = true;
        else if (d === "keep") k++;
      }
      setCount(null);
      setChecking(null);
      // stay on the camera when done; the strip opens only when you ask for it
      setPhase("setup");
    },
    [grabFrame],
  );

  const stopSession = () => {
    cancelRef.current = true;
    decide("stop");
  };

  const shootAll = useCallback(() => {
    if (camState !== "ready" || phase === "shooting") return;
    void runSession(
      Array.from({ length: layout.shots }, (_, i) => i),
      true,
    );
  }, [camState, phase, layout.shots, runSession]);

  // pick up where a stopped session left off
  const missing = useMemo(() => slots.flatMap((s, i) => (s ? [] : [i])), [slots]);
  const shootRest = useCallback(() => {
    if (camState !== "ready" || phase === "shooting" || !missing.length) return;
    void runSession(missing, false);
  }, [camState, phase, missing, runSession]);

  const retake = (i: number) => {
    if (camState !== "ready" || phase === "shooting") return;
    void runSession([i], false);
  };

  const onUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    const canvases = await Promise.all([...files].slice(0, layout.shots).map(fileToCanvas));
    const next = Array.from({ length: layout.shots }, (_, i) => shots[i] ?? null);
    let cursor = next.findIndex((s) => !s);
    if (cursor < 0) cursor = 0;
    for (const c of canvases) {
      next[cursor % layout.shots] = { canvas: c, seed: Math.random() * 100 };
      cursor++;
    }
    setShots(next);
    if (next.every(Boolean)) setPhase("review");
    if (fileRef.current) fileRef.current.value = "";
  };

  // spacebar = shutter
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") return;
      if (checking) {
        if (e.code === "Space" || e.code === "Enter") decide("keep");
        else if (e.code === "KeyR") decide("retake");
        else return;
        e.preventDefault();
        return;
      }
      if (e.code !== "Space" || el.tagName === "BUTTON") return;
      e.preventDefault();
      if (phase !== "setup") return;
      if (missing.length && missing.length < slots.length) shootRest();
      else shootAll();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, checking, decide, missing.length, slots.length, shootAll, shootRest]);

  // ---------- filtered thumbnails ----------
  useEffect(() => {
    const id = setTimeout(() => {
      const tw = 280;
      const th = Math.round(tw / layout.aspect);
      const serif = fontVar("--font-instrument", "serif");
      const mono = fontVar("--font-vt323", "monospace");
      const date = new Date();
      setThumbs(
        slots.map((s, i) =>
          s
            ? renderShot(s, tw, th, { params: paramsFor(i), overlays: overlaysFor(i), caption, serif, mono, date }).toDataURL("image/jpeg", 0.85)
            : null,
        ),
      );
    }, 160);
    return () => clearTimeout(id);
  }, [slots, paramsFor, overlaysFor, caption, layout.aspect]);

  // ---------- compose strip ----------
  useEffect(() => {
    if (phase !== "review") return;
    let cancelled = false;
    const id = setTimeout(async () => {
      setComposing(true);
      const serif = fontVar("--font-instrument", "serif");
      const mono = fontVar("--font-vt323", "monospace");
      await Promise.all([
        document.fonts.load(`700 60px ${serif}`),
        document.fonts.load(`italic 400 60px ${serif}`),
        document.fonts.load(`40px ${mono}`),
      ]).catch(() => {});
      if (cancelled) return;
      const c = composeStrip(slots, {
        layout: layoutId,
        theme,
        params,
        shotParams: slots.map((_, i) => paramsFor(i)),
        overlays,
        shotOverlays: slots.map((_, i) => overlaysFor(i)),
        caption,
        serif,
        mono,
        date: new Date(),
      });
      c.className = "block h-auto w-auto max-w-full max-h-[34dvh] lg:max-h-[calc(100dvh-210px)] rounded-md shadow-[0_30px_80px_-20px_rgba(255,79,216,0.55)]";
      stripRef.current = c;
      stripHostRef.current?.replaceChildren(c);
      setComposing(false);
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [phase, slots, layoutId, theme, params, paramsFor, overlays, overlaysFor, caption]);

  const saveStrip = () => stripRef.current && downloadCanvas(stripRef.current, `${stampName()}.png`);

  const saveSingles = () => {
    const serif = fontVar("--font-instrument", "serif");
    const mono = fontVar("--font-vt323", "monospace");
    const w = 1600;
    const h = Math.round(w / layout.aspect);
    const base = stampName();
    slots.forEach((s, i) => {
      if (!s) return;
      const c = renderShot(s, w, h, { params: paramsFor(i), overlays: overlaysFor(i), caption, serif, mono, date: new Date() });
      setTimeout(() => downloadCanvas(c, `${base}-${i + 1}.jpg`, "image/jpeg", 0.92), i * 350);
    });
  };

  const pickPreset = (id: string) => {
    if (scope === "all") {
      setPresetId(id);
      setEffects(presetById(id).effects);
    } else {
      setLooks((l) => ({ ...l, [scope]: { presetId: id, effects: presetById(id).effects } }));
    }
  };

  const setEffect = (key: keyof Effects, v: number) => {
    if (scope === "all") setEffects((ef) => ({ ...ef, [key]: v }));
    else
      setLooks((l) => {
        const base = l[scope] ?? { presetId, effects };
        return { ...l, [scope]: { ...base, effects: { ...base.effects, [key]: v } } };
      });
  };

  const resetEffects = () => {
    if (scope === "all") setEffects(preset.effects);
    else setLooks((l) => ({ ...l, [scope]: { presetId: curPresetId, effects: curPreset.effects } }));
  };

  const followStrip = (i: number) =>
    setLooks((l) => {
      const n = { ...l };
      delete n[i];
      return n;
    });

  const flip = (base: Overlays, key: keyof Overlays): Overlays => ({ ...base, [key]: !base[key] });
  const toggleOverlay = (key: keyof Overlays) => {
    if (scope === "all") setOverlays((o) => flip(o, key));
    else setShotOv((m) => ({ ...m, [scope]: flip(m[scope] ?? overlays, key) }));
  };
  const putOverlays = (v: Overlays) => (scope === "all" ? setOverlays(v) : setShotOv((m) => ({ ...m, [scope]: v })));
  const followStripStickers = (i: number) =>
    setShotOv((m) => {
      const n = { ...m };
      delete n[i];
      return n;
    });

  const selectShot = (i: number) => {
    setScope(i);
    if (tab === "layout" || tab === "frame") setTab("filter");
  };

  const filled = slots.filter(Boolean).length;
  // strip tiles fit the screen height on desktop (css var, so it reacts to resizes without js)
  const stripRows = layout.id === "grid4" ? 2 : layout.shots;
  const tileW =
    layout.id === "grid4"
      ? "clamp(52px, min(9vw, calc((100dvh - 200px) / 2 * 0.75 - 10px)), 120px)"
      : `clamp(64px, min(11vw, calc((100dvh - 200px) / ${stripRows} * ${layout.aspect} - 14px)), 210px)`;

  return (
    <div
      className="flex h-dvh flex-col overflow-hidden [--bz:10px] [--cam-h:34dvh] lg:[--bz:16px] lg:[--cam-h:calc(100dvh-230px)]"
      style={{ ["--tile-w" as string]: tileW, ["--sec-w" as string]: `min(100%, calc(var(--cam-h) * ${layout.aspect} + 2 * var(--bz)))` }}
    >
      <header className="flex shrink-0 items-center px-5 py-3 md:px-8">
        <Link href="/" className="chrome text-2xl italic md:text-3xl">
          virtutobooth
        </Link>
      </header>

      <main className="flex min-h-0 flex-1 flex-col gap-3 px-3 pb-3 md:px-8 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6 lg:pb-5">
        {/* strip + camera, centred together (camera first on phones) */}
        <div className="flex min-w-0 shrink-0 flex-col-reverse items-center justify-center gap-3 lg:col-start-1 lg:row-start-1 lg:flex-row lg:gap-7">
          {/* the strip, beside the camera: tap a shot to give it its own filter */}
          <div
            className={`flex shrink-0 justify-center lg:items-center ${phase === "review" ? "lg:hidden" : ""}`}
          >
            <div
              className={`flex gap-2 rounded-xl p-1.5 shadow-[0_20px_50px_-15px_rgba(255,79,216,0.5)] lg:gap-2.5 lg:p-2.5 lg:pb-3 ${
                layout.id === "grid4" ? "lg:grid lg:grid-cols-2" : "lg:flex-col"
              }`}
              style={{ background: THEMES.find((t) => t.id === theme)?.swatch }}
            >
            {slots.map((s, i) => {
              const look = looks[i];
              const chosen = scope === i;
              return (
                <div
                  key={i}
                  className={`group relative overflow-hidden rounded-xl border-2 transition ${
                    phase === "shooting" && activeShot === i
                      ? "border-pink shadow-[0_0_20px_#ff4fd8]"
                      : chosen
                        ? "border-cyan shadow-[0_0_18px_rgba(142,243,255,0.6)]"
                        : "border-white/15"
                  }`}
                  style={{ width: `var(--tile-w)`, aspectRatio: String(layout.aspect) }}
                >
                  <button
                    onClick={() => selectShot(i)}
                    disabled={phase === "shooting"}
                    title={`shot ${i + 1}: choose its filter`}
                    className="absolute inset-0 h-full w-full"
                  >
                    {thumbs[i] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumbs[i]!} alt={`shot ${i + 1}`} className="h-full w-full object-cover" />
                    ) : (
                      <span className="pixel grid h-full w-full place-items-center bg-white/5 text-2xl text-white/35">{i + 1}</span>
                    )}
                  </button>
                  <span className="pixel pointer-events-none absolute left-1.5 top-0.5 text-sm text-white [text-shadow:0_0_6px_#000]">
                    {i + 1}
                    {shotOv[i] && <span className="ml-1 text-pink">✦</span>}
                  </span>
                  <span
                    className={`pixel pointer-events-none absolute inset-x-0 bottom-0 hidden truncate bg-black/60 px-1.5 lg:block text-center text-[13px] leading-5 ${
                      look ? "text-cyan" : "text-white/60"
                    }`}
                  >
                    {look ? presetById(look.presetId).name : "strip filter"}
                  </span>
                  {s && camState === "ready" && phase !== "shooting" && (
                    <button
                      onClick={() => retake(i)}
                      title="retake this shot"
                      className="pixel absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/65 text-sm opacity-0 transition group-hover:opacity-100"
                    >
                      ↻
                    </button>
                  )}
                </div>
              );
            })}
            <p className="chrome hidden truncate text-center font-serif text-xl italic leading-none lg:col-span-2 lg:block">{caption || "virtutobooth"}</p>
            </div>
          </div>

        <section className="flex w-full min-w-0 flex-col items-center justify-center gap-3 lg:w-[var(--sec-w)] lg:gap-5">
          {/* live crt monitor (kept mounted so the WebGL context survives) */}
          <div
            className={`crt ${phase === "review" ? "hidden" : ""}`}
            style={{ padding: "var(--bz)", width: `min(100%, calc(var(--cam-h) * ${layout.aspect} + 2 * var(--bz)))` }}
          >
            <div className="crt-screen w-full" style={{ aspectRatio: String(layout.aspect) }}>
              <video ref={videoRef} playsInline muted className="hidden" />
              <canvas ref={glRef} className="absolute inset-0 h-full w-full" />
              <canvas ref={ovRef} className="absolute inset-0 h-full w-full" />

              {camState !== "ready" && (
                <div className="tv-static absolute inset-0 grid place-items-center p-6 text-center">
                  <div className="panel max-w-sm rounded-2xl p-5">
                    {camState === "loading" ? (
                      <p className="pixel text-2xl">tuning in to your camera…</p>
                    ) : (
                      <>
                        <p className="pixel text-2xl neon-pink">NO SIGNAL</p>
                        <p className="mt-2 text-sm text-paper/80">{camError || "camera unavailable"}</p>
                        <div className="mt-4 flex flex-wrap justify-center gap-2">
                          <button onClick={startCamera} className="chip rounded-full px-4 py-2 text-sm">
                            try again
                          </button>
                          <button onClick={() => fileRef.current?.click()} className="chip rounded-full px-4 py-2 text-sm" data-on="true">
                            upload photos instead
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
              {glError && (
                <div className="absolute inset-0 grid place-items-center bg-black/80 p-6 text-center text-sm">{glError}</div>
              )}

              {count !== null && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="pixel text-2xl tracking-[0.3em] text-white [text-shadow:0_0_10px_#ff4fd8]">
                    SHOT {activeShot + 1} / {layout.shots}
                  </span>
                  <span key={count} className="pop-in chrome text-[min(32vw,240px)] leading-none">
                    {count}
                  </span>
                </div>
              )}
              {checking && (
                <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 bg-gradient-to-t from-black/85 via-black/50 to-transparent px-4 pb-5 pt-20">
                  <p className="pixel text-2xl text-white [text-shadow:0_0_10px_#ff4fd8]">
                    shot {checking.idx + 1} of {layout.shots} — keep it?
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <button onClick={() => decide("retake")} className="chip rounded-full px-5 py-2.5 text-sm">
                      ↻ retake
                    </button>
                    <button onClick={() => decide("keep")} className="shoot-btn rounded-full px-6 py-2.5 font-semibold text-[#3a0633]">
                      {checking.last ? "✓ keep" : `✓ keep · shot ${checking.idx + 2} →`}
                    </button>
                  </div>
                  <p className="pixel text-sm text-white/50">SPACE keep · R retake</p>
                </div>
              )}
              {flashKey > 0 && <div key={flashKey} className="flash pointer-events-none absolute inset-0 bg-white" />}

              <div className="pixel pointer-events-none absolute left-5 top-3 text-xl text-white/90 [text-shadow:0_0_8px_#000]">
                {phase === "shooting" ? (
                  checking ? <span className="text-cyan">❚❚ HOLD</span> : <span className="text-[#ff5a7a]">● REC</span>
                ) : (
                  "PLAY ▶"
                )}  CH-{String(activeShot + 1).padStart(2, "0")}
              </div>
              <div className="pixel pointer-events-none absolute right-5 top-3 text-xl text-white/90 [text-shadow:0_0_8px_#000]">
                {presetById(phase === "shooting" ? (looks[activeShot]?.presetId ?? presetId) : curPresetId).name.toUpperCase()}
              </div>
            </div>
          </div>

          {/* strip preview */}
          {phase === "review" && (
            <div className="relative flex w-full justify-center">
              <div ref={stripHostRef} className="flex items-center justify-center" />
              {composing && <div className="pixel absolute right-2 top-2 text-lg text-cyan flicker">developing…</div>}
            </div>
          )}

          {/* actions */}
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-3 lg:gap-4">
            {phase === "setup" && (
              <>
                <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1">
                  {[3, 5, 10].map((t) => (
                    <button key={t} data-on={timer === t} onClick={() => setTimer(t)} className="chip pixel rounded-full px-3 py-1 text-lg">
                      {t}s
                    </button>
                  ))}
                </div>
                {missing.length > 0 && missing.length < slots.length ? (
                  <>
                    <button
                      onClick={shootRest}
                      disabled={camState !== "ready"}
                      aria-label={`continue with shot ${missing[0] + 1}`}
                      className="shoot-btn grid h-20 w-20 place-items-center rounded-full disabled:opacity-40 lg:h-24 lg:w-24"
                    >
                      <span className="pixel text-base font-bold leading-4 text-[#3a0633]">
                        SHOT
                        <br />#{missing[0] + 1}
                      </span>
                    </button>
                    <button onClick={shootAll} disabled={camState !== "ready"} className="chip rounded-full px-4 py-2 text-sm disabled:opacity-40">
                      ↻ start over
                    </button>
                  </>
                ) : (
                  <button
                    onClick={shootAll}
                    disabled={camState !== "ready"}
                    aria-label="start photobooth"
                    className="shoot-btn grid h-20 w-20 place-items-center rounded-full disabled:opacity-40 lg:h-24 lg:w-24"
                  >
                    <span className="pixel text-xl font-bold text-[#3a0633] lg:text-2xl">SHOOT</span>
                  </button>
                )}
                <button onClick={() => fileRef.current?.click()} className="chip rounded-full px-4 py-2 text-sm">
                  ⇪ upload
                </button>
                {filled === layout.shots && (
                  <button onClick={() => setPhase("review")} className="chip rounded-full px-4 py-2 text-sm" data-on="true">
                    view strip →
                  </button>
                )}
              </>
            )}
            {phase === "shooting" && (
              <button onClick={stopSession} className="chip rounded-full px-5 py-2 text-sm">
                ✕ stop
              </button>
            )}
            {phase === "review" && (
              <>
                <button onClick={saveStrip} className="shoot-btn rounded-full px-6 py-3 font-semibold text-[#3a0633]">
                  ⤓ save photostrip
                </button>
                <button onClick={saveSingles} className="chip rounded-full px-4 py-2 text-sm">
                  save single photos
                </button>
                <button onClick={() => setPhase("setup")} className="chip rounded-full px-4 py-2 text-sm">
                  ← back to camera
                </button>
                <button onClick={shootAll} disabled={camState !== "ready"} className="chip rounded-full px-4 py-2 text-sm disabled:opacity-40">
                  ↻ retake all
                </button>
              </>
            )}
          </div>

          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onUpload(e.target.files)} />
        </section>
        </div>

        {/* control panel */}
        <aside className="panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl p-3 lg:col-start-2 lg:row-start-1 lg:p-4">
          <nav className="mb-3 grid shrink-0 grid-cols-5 gap-1 rounded-2xl bg-black/30 p-1">
            {(["filter", "effects", "stickers", "layout", "frame"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                data-on={tab === t}
                className="chip pixel rounded-xl px-1 py-1.5 text-base capitalize"
              >
                {t}
              </button>
            ))}
          </nav>

          {(tab === "filter" || tab === "effects" || tab === "stickers") && (
            <ScopeBar
              shots={layout.shots}
              scope={scope}
              custom={(i) => (tab === "stickers" ? i in shotOv : i in looks)}
              followLabel={tab === "stickers" ? "↺ use strip stickers" : "↺ follow strip"}
              onScope={setScope}
              onFollow={tab === "stickers" ? followStripStickers : followStrip}
            />
          )}

          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {tab === "filter" && (
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((p, i) => (
                <FilterCard
                  key={p.id}
                  preset={p}
                  index={i}
                  selected={curPresetId === p.id}
                  canvasRef={thumbRef(p.id)}
                  onClick={() => pickPreset(p.id)}
                />
              ))}
            </div>
          )}

          {tab === "effects" && (
            <div className="space-y-3">
              {EFFECT_LABELS.map(({ key, label }) => (
                <label key={key} className="block">
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="pixel text-base">{label}</span>
                    <span className="pixel text-base text-pink">{Math.round(curEffects[key] * 100)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={curEffects[key]}
                    onChange={(e) => setEffect(key, Number(e.target.value))}
                    className="slider"
                    style={{ ["--v" as string]: `${curEffects[key] * 100}%` }}
                  />
                </label>
              ))}
              <div className="flex gap-2 pt-2">
                <button onClick={resetEffects} className="chip flex-1 rounded-full px-3 py-2 text-sm">
                  reset to “{curPreset.name}”
                </button>
                <button onClick={() => setMirror((m) => !m)} data-on={mirror} className="chip rounded-full px-3 py-2 text-sm">
                  ⇋ mirror
                </button>
              </div>
            </div>
          )}

          {tab === "stickers" && (
            <div className="space-y-4">
              <div className="space-y-3">
                {(
                  [
                    ["sticker", "sticker sheet"],
                    ["fx", "light fx"],
                  ] as const
                ).map(([group, title]) => (
                  <div key={group}>
                    <p className="pixel mb-1.5 px-1 text-base text-paper/60">{title}</p>
                    <div className="grid grid-cols-3 gap-2">
                      {OVERLAY_LABELS.filter((x) => x.group === group).map(({ key, label }) => (
                        <button
                          key={key}
                          data-on={curOverlays[key]}
                          aria-pressed={curOverlays[key]}
                          onClick={() => toggleOverlay(key)}
                          className="chip flex flex-col items-center gap-1 rounded-2xl p-2 text-center"
                        >
                          <StickerIcon id={key} />
                          <span className="text-[11px] leading-tight">{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => putOverlays(Object.fromEntries(OVERLAY_LABELS.map(({ key }) => [key, false])) as Overlays)}
                  className="chip flex-1 rounded-full px-3 py-1.5 text-xs"
                >
                  clear all
                </button>
                <button onClick={() => putOverlays(DEFAULT_OVERLAYS)} className="chip flex-1 rounded-full px-3 py-1.5 text-xs">
                  reset
                </button>
              </div>
              <CaptionInput value={caption} onChange={setCaption} />
            </div>
          )}

          {tab === "layout" && (
            <div className="space-y-2">
              {LAYOUTS.map((l) => (
                <button
                  key={l.id}
                  data-on={layoutId === l.id}
                  disabled={phase === "shooting"}
                  onClick={() => setLayoutId(l.id)}
                  className="chip flex w-full items-center gap-3 rounded-2xl p-3 text-left disabled:opacity-50"
                >
                  <LayoutIcon id={l.id} />
                  <span className="flex-1">
                    <span className="block font-serif text-xl italic leading-none">{l.name}</span>
                    <span className="pixel text-base text-paper/55">{l.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          )}

          {tab === "frame" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    data-on={theme === t.id}
                    onClick={() => setTheme(t.id)}
                    className="chip flex items-center gap-3 rounded-xl p-2.5 text-left text-sm"
                  >
                    <span className="h-8 w-8 rounded-lg border border-white/20" style={{ background: t.swatch }} />
                    {t.name}
                  </button>
                ))}
              </div>
              <CaptionInput value={caption} onChange={setCaption} />
              <p className="text-xs leading-relaxed text-paper/50">
                the frame shows up after your shots are in. you can still swap filters, effects &amp; stickers on the finished strip.
              </p>
            </div>
          )}
          </div>
        </aside>
      </main>
    </div>
  );
}

function StickerIcon({ id }: { id: keyof Overlays }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const draw = () => {
      const c = ref.current;
      if (!c) return;
      drawStickerIcon(c.getContext("2d")!, id, c.width, fontVar("--font-instrument", "serif"), fontVar("--font-vt323", "monospace"));
    };
    draw();
    void document.fonts.ready.then(draw);
  }, [id]);
  return (
    <span className="grid aspect-square w-full place-items-center rounded-xl bg-[radial-gradient(circle_at_50%_40%,rgba(120,90,220,0.35),rgba(0,0,0,0.45))]">
      <canvas ref={ref} width={120} height={120} className="h-[72%] w-[72%]" />
    </span>
  );
}

function ScopeBar({
  shots,
  scope,
  custom,
  followLabel,
  onScope,
  onFollow,
}: {
  shots: number;
  scope: "all" | number;
  custom: (i: number) => boolean;
  followLabel: string;
  onScope: (s: "all" | number) => void;
  onFollow: (i: number) => void;
}) {
  return (
    <div className="mb-3 rounded-2xl bg-black/25 p-2">
      <div className="mb-1.5 flex items-center justify-between px-1">
        <span className="pixel text-base text-paper/70">apply to</span>
        {scope !== "all" && custom(scope) && (
          <button onClick={() => onFollow(scope)} className="pixel text-sm text-cyan hover:underline">
            {followLabel}
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1">
        <button onClick={() => onScope("all")} data-on={scope === "all"} className="chip pixel rounded-lg px-2.5 py-1 text-base">
          whole strip
        </button>
        {Array.from({ length: shots }, (_, i) => (
          <button
            key={i}
            onClick={() => onScope(i)}
            data-on={scope === i}
            className="chip pixel relative rounded-lg px-2.5 py-1 text-base"
          >
            #{i + 1}
            {custom(i) && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-cyan shadow-[0_0_6px_#8ef3ff]" />}
          </button>
        ))}
      </div>
    </div>
  );
}

function CaptionInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="pixel mb-1 block text-base text-paper/70">caption</span>
      <input
        value={value}
        maxLength={40}
        onChange={(e) => onChange(e.target.value)}
        placeholder="virtutobooth"
        className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 font-serif text-lg italic outline-none focus:border-pink focus:shadow-[0_0_14px_rgba(255,79,216,0.5)]"
      />
    </label>
  );
}

function LayoutIcon({ id }: { id: LayoutId }) {
  const box = "rounded-[3px] bg-gradient-to-br from-pink/80 to-blue/80";
  if (id === "strip4" || id === "strip3")
    return (
      <span className="flex h-14 w-7 flex-col gap-[3px] rounded-md bg-white/10 p-[3px]">
        {Array.from({ length: id === "strip4" ? 4 : 3 }).map((_, i) => (
          <span key={i} className={`flex-1 ${box}`} />
        ))}
      </span>
    );
  if (id === "grid4" || id === "tvwall")
    return (
      <span className={`grid h-14 w-12 grid-cols-2 gap-[3px] rounded-md p-[3px] ${id === "tvwall" ? "bg-[#2a2530]" : "bg-white/10"}`}>
        {Array.from({ length: 4 }).map((_, i) => (
          <span key={i} className={`${box} ${id === "tvwall" ? "rounded-[5px]" : ""}`} />
        ))}
      </span>
    );
  return (
    <span className="flex h-14 w-12 flex-col rounded-md bg-white/10 p-[4px] pb-3">
      <span className={`flex-1 ${box}`} />
    </span>
  );
}
