// One-pass "dreamy CRT" post-processing shader (WebGL1 for wide device support).

export const VERT = /* glsl */ `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  // top of the output = first row of the uploaded texture (no UNPACK_FLIP needed)
  v_uv = vec2(a_pos.x + 1.0, 1.0 - a_pos.y) * 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

export const FRAG = /* glsl */ `
precision highp float;
varying vec2 v_uv;

uniform sampler2D u_tex;
uniform vec2  u_res;
uniform vec4  u_crop;     // xy = uv offset, zw = uv scale (cover fit)
uniform float u_mirror;
uniform float u_time;
uniform float u_seed;

uniform float u_exposure;
uniform float u_contrast;
uniform float u_saturation;
uniform float u_lift;
uniform vec3  u_tint;
uniform float u_tintAmt;
uniform vec3  u_shadow;
uniform vec3  u_highlight;
uniform float u_duotone;
uniform vec3  u_bloomTint;

uniform float u_bloom;
uniform float u_haze;
uniform float u_chroma;
uniform float u_grain;
uniform float u_scan;
uniform float u_vignette;
uniform float u_curve;
uniform float u_glitch;
uniform float u_leak;
uniform vec3  u_leakColor;
uniform float u_bleed;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }

vec3 samp(vec2 uv) {
  uv = clamp(uv, 0.001, 0.999);
  if (u_mirror > 0.5) uv.x = 1.0 - uv.x;
  return texture2D(u_tex, u_crop.xy + uv * u_crop.zw).rgb;
}

float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

vec3 softLight(vec3 a, vec3 b) {
  return mix(2.0 * a * b + a * a * (1.0 - 2.0 * b),
             sqrt(a) * (2.0 * b - 1.0) + 2.0 * a * (1.0 - b),
             step(0.5, b));
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / u_res.y;

  // --- CRT barrel curve ---
  float edgeMask = 1.0;
  if (u_curve > 0.001) {
    vec2 cc = uv - 0.5;
    float r2 = dot(cc * vec2(aspect, 1.0), cc * vec2(aspect, 1.0)) / (aspect * aspect * 0.25 + 0.25);
    uv = 0.5 + cc * (1.0 + u_curve * 0.22 * r2) / (1.0 + u_curve * 0.11);
    float soft = 0.004 + 0.02 * u_curve;
    edgeMask = smoothstep(0.0, soft, uv.x) * smoothstep(0.0, soft, 1.0 - uv.x) *
               smoothstep(0.0, soft, uv.y) * smoothstep(0.0, soft, 1.0 - uv.y);
  }

  // --- glitch: horizontal band tearing ---
  float gT = floor(u_time * 9.0 + u_seed * 17.0);
  float band = floor(uv.y * 28.0);
  float gr = hash(vec2(band, gT));
  float tear = step(1.0 - u_glitch * 0.28, gr) * (hash(vec2(gT, band + 7.0)) - 0.5) * 0.14 * u_glitch;
  float bigBand = step(0.9, hash(vec2(floor(uv.y * 6.0), gT + 3.0))) * u_glitch;
  uv.x += tear + bigBand * 0.015 * sin(gT);
  float glitchChroma = abs(tear) * 3.0 + bigBand * 0.01;

  // --- chromatic aberration ---
  vec2 dir = uv - 0.5;
  float ca = u_chroma * 0.009 + glitchChroma;
  vec2 off = vec2(ca, ca * 0.15) + dir * ca * 0.8;
  vec3 col = vec3(samp(uv + off).r, samp(uv).g, samp(uv - off).b);

  // --- VHS chroma bleed (keep luma, smear colour horizontally) ---
  if (u_bleed > 0.001) {
    vec3 acc = vec3(0.0);
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      acc += samp(uv - vec2(fi * 0.0035 * u_bleed, 0.0));
    }
    acc /= 6.0;
    col = mix(col, vec3(luma(col)) + (acc - vec3(luma(acc))), clamp(u_bleed, 0.0, 1.0));
  }

  // --- soft haze + bloom (golden-angle disk) ---
  if (u_bloom > 0.001 || u_haze > 0.001) {
    vec3 blur = vec3(0.0);
    vec3 bright = vec3(0.0);
    float rad = 0.012 + 0.03 * max(u_bloom, u_haze);
    for (int i = 0; i < 20; i++) {
      float fi = float(i);
      float a = fi * 2.39996323;
      float r = sqrt((fi + 0.5) / 20.0) * rad;
      vec2 o = vec2(cos(a) / aspect, sin(a)) * r;
      vec3 s = samp(uv + o);
      blur += s;
      bright += max(s - vec3(0.5), 0.0);
    }
    blur /= 20.0;
    bright /= 20.0;
    col = mix(col, blur, u_haze * 0.75);
    vec3 glow = (bright * 2.6 + blur * 0.25) * u_bloom * u_bloomTint;
    col = 1.0 - (1.0 - col) * (1.0 - clamp(glow, 0.0, 1.0));
  }

  // --- colour grade ---
  col *= u_exposure;
  col = (col - 0.5) * u_contrast + 0.5;
  col = clamp(col, 0.0, 1.0);
  float l = luma(col);
  col = mix(vec3(l), col, u_saturation);
  vec3 duo = mix(u_shadow, u_highlight, smoothstep(0.02, 0.98, l));
  col = mix(col, duo, u_duotone);
  col = mix(col, softLight(clamp(col, 0.0, 1.0), u_tint), u_tintAmt);
  col = col * (1.0 - u_lift) + u_lift * mix(u_shadow, vec3(0.5), 0.35) * 1.4;

  // --- light leak ---
  if (u_leak > 0.001) {
    vec2 p = uv * vec2(aspect, 1.0);
    vec2 l1 = vec2((0.1 + 0.8 * hash(vec2(u_seed, 1.3))) * aspect, -0.15);
    vec2 l2 = vec2(aspect * (hash(vec2(u_seed, 4.1)) > 0.5 ? 1.12 : -0.12), 0.3 + 0.5 * hash(vec2(u_seed, 2.7)));
    float lk = exp(-pow(distance(p, l1), 2.0) * 3.2) + 0.8 * exp(-pow(distance(p, l2), 2.0) * 4.5);
    vec3 leak = u_leakColor * lk * u_leak;
    col = 1.0 - (1.0 - clamp(col, 0.0, 1.0)) * (1.0 - clamp(leak, 0.0, 1.0));
  }

  // --- scanlines + rolling band + phosphor mask ---
  if (u_scan > 0.001) {
    float lines = 320.0;
    float s = 0.5 + 0.5 * sin(uv.y * lines * 6.2831853);
    col *= 1.0 - u_scan * 0.38 * (1.0 - s);
    col *= 1.0 + u_scan * 0.07 * sin((uv.y - u_time * 0.25) * 7.0);
    float m = mod(floor(v_uv.x * u_res.x / max(1.0, u_res.y / 540.0)), 3.0);
    vec3 mask = vec3(m < 0.5 ? 1.0 : 0.85, (m > 0.5 && m < 1.5) ? 1.0 : 0.85, m > 1.5 ? 1.0 : 0.85);
    col *= mix(vec3(1.0), mask, u_scan * 0.5);
  }

  // --- vignette ---
  vec2 vv = v_uv - 0.5;
  float vig = smoothstep(0.85, 0.15, length(vv) * 1.15);
  col *= mix(1.0, vig, u_vignette);

  // --- film grain ---
  float gs = max(1.0, u_res.y / 720.0);
  vec2 gp = floor(v_uv * u_res / gs);
  float n = hash(gp + vec2(fract(u_time * 0.73) * 311.0, u_seed * 91.0)) - 0.5;
  float n2 = hash(gp * 1.7 + vec2(u_seed * 13.0, fract(u_time) * 97.0)) - 0.5;
  col += vec3(n + n2 * 0.4, n, n - n2 * 0.4) * u_grain * 0.26;

  col *= edgeMask;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
