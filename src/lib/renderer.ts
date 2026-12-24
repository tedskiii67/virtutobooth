import { FRAG, VERT } from "./shader";
import type { FilterParams } from "./presets";

type Src = HTMLVideoElement | HTMLCanvasElement | HTMLImageElement | ImageBitmap;

export type RenderOpts = {
  time?: number;
  seed?: number;
  mirror?: boolean;
};

const UNIFORMS = [
  "u_res", "u_crop", "u_mirror", "u_time", "u_seed",
  "u_exposure", "u_contrast", "u_saturation", "u_lift", "u_tint", "u_tintAmt",
  "u_shadow", "u_highlight", "u_duotone", "u_bloomTint",
  "u_bloom", "u_haze", "u_chroma", "u_grain", "u_scan", "u_vignette",
  "u_curve", "u_glitch", "u_leak", "u_leakColor", "u_bleed",
] as const;

type U = (typeof UNIFORMS)[number];

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error("shader compile failed: " + log);
  }
  return s;
}

export class FilterRenderer {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext;
  private loc = {} as Record<U, WebGLUniformLocation | null>;
  private tex: WebGLTexture;

  constructor(canvas?: HTMLCanvasElement) {
    this.canvas = canvas ?? document.createElement("canvas");
    const gl = this.canvas.getContext("webgl", {
      preserveDrawingBuffer: true,
      premultipliedAlpha: false,
      antialias: false,
    });
    if (!gl) throw new Error("WebGL is not available in this browser");
    this.gl = gl;

    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error("program link failed: " + gl.getProgramInfoLog(prog));
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    for (const u of UNIFORMS) this.loc[u] = gl.getUniformLocation(prog, u);

    this.tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(prog, "u_tex"), 0);
  }

  /** Draws `src` cover-fitted into an outW × outH frame with the given look. */
  render(src: Src, srcW: number, srcH: number, outW: number, outH: number, p: FilterParams, o: RenderOpts = {}) {
    const gl = this.gl;
    if (this.canvas.width !== outW) this.canvas.width = outW;
    if (this.canvas.height !== outH) this.canvas.height = outH;
    gl.viewport(0, 0, outW, outH);

    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src as TexImageSource);

    // cover fit
    const sa = srcW / srcH;
    const oa = outW / outH;
    let sx = 1, sy = 1;
    if (sa > oa) sx = oa / sa;
    else sy = sa / oa;
    const L = this.loc;
    gl.uniform4f(L.u_crop, (1 - sx) / 2, (1 - sy) / 2, sx, sy);
    gl.uniform2f(L.u_res, outW, outH);
    gl.uniform1f(L.u_mirror, o.mirror ? 1 : 0);
    gl.uniform1f(L.u_time, o.time ?? 0);
    gl.uniform1f(L.u_seed, o.seed ?? 0);

    gl.uniform1f(L.u_exposure, p.exposure);
    gl.uniform1f(L.u_contrast, p.contrast);
    gl.uniform1f(L.u_saturation, p.saturation);
    gl.uniform1f(L.u_lift, p.lift);
    gl.uniform3fv(L.u_tint, p.tint);
    gl.uniform1f(L.u_tintAmt, p.tintAmt);
    gl.uniform3fv(L.u_shadow, p.shadow);
    gl.uniform3fv(L.u_highlight, p.highlight);
    gl.uniform1f(L.u_duotone, p.duotone);
    gl.uniform3fv(L.u_bloomTint, p.bloomTint);
    gl.uniform1f(L.u_bloom, p.bloom);
    gl.uniform1f(L.u_haze, p.haze);
    gl.uniform1f(L.u_chroma, p.chroma);
    gl.uniform1f(L.u_grain, p.grain);
    gl.uniform1f(L.u_scan, p.scan);
    gl.uniform1f(L.u_vignette, p.vignette);
    gl.uniform1f(L.u_curve, p.curve);
    gl.uniform1f(L.u_glitch, p.glitch);
    gl.uniform1f(L.u_leak, p.leak);
    gl.uniform3fv(L.u_leakColor, p.leakColor);
    gl.uniform1f(L.u_bleed, p.bleed);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return this.canvas;
  }
}

let shared: FilterRenderer | null = null;
/** Offscreen renderer reused for exports. */
export function exportRenderer() {
  if (!shared) shared = new FilterRenderer();
  return shared;
}
