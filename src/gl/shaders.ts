// GLSL ES 3.00. three.js prepends "#version 300 es" because we use RawShaderMaterial + GLSL3.

export const PORTRAIT_VS = /* glsl */ `
precision highp float;
in vec3 position;
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`

// Full-screen pass: red/white topographic backdrop + depth-parallax cutout portrait.
export const PORTRAIT_FS = /* glsl */ `
precision highp float;
uniform sampler2D uColor, uDepth, uHelmet, uWire;
uniform vec2 uRes, uMouse;
uniform float uTime, uImgAspect, uZoom, uParallax, uRadius, uHelmetOn, uHelmetY, uWireOn;
uniform vec2 uHelmetSize;
uniform vec3 uTrail[20];
out vec4 outColor;

const vec3 PAPER = vec3(0.957, 0.945, 0.925);
const vec3 LINE  = vec3(0.70, 0.69, 0.68);

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
  return v;
}

// lava-lamp backdrop: outlined blobs that drift, merge and split on slow loops (time only, independent of the cursor)
vec3 topo(vec2 s, float aspect) {
  vec2 q = (s - 0.5) * vec2(aspect, 1.0);
  q += 0.07 * vec2(vnoise(q * 1.8 + uTime * 0.05), vnoise(q * 1.8 + 7.0 - uTime * 0.04)) - 0.035;
  float f = 0.0;
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    float ph = fi * 2.399;
    vec2 c = vec2(sin(uTime * (0.05 + 0.011 * mod(fi, 4.0)) + ph * 1.7) * aspect * 0.46,
                  sin(uTime * (0.04 + 0.009 * mod(fi, 3.0)) + ph * 1.3) * 0.44);
    float r = 0.105 + 0.05 * sin(fi * 5.1) + 0.025 * sin(uTime * 0.2 + fi);
    vec2 d = q - c;
    f += r * r / (dot(d, d) + 1e-4);
  }
  float g = log(f) / log(1.9);
  float w = fwidth(g);
  float line = 1.0 - smoothstep(0.0, 1.0, abs(fract(g - 0.5) - 0.5) / max(w, 1e-4) - 0.8);
  line *= step(-1.6, g) * step(g, 3.2);
  return mix(PAPER, LINE, line * 0.55);
}

// liquid reveal mask: a union of soft blobs along the cursor trail, edge warped by noise
float revealMask(vec2 s, float aspect) {
  float f = 0.0;
  for (int i = 0; i < 20; i++) {
    vec3 t = uTrail[i];
    vec2 d = (s - t.xy) * vec2(aspect, 1.0);
    f = max(f, t.z * exp(-dot(d, d) / (uRadius * uRadius)));
  }
  float n = fbm(s * vec2(aspect, 1.0) * 7.0 + vec2(uTime * 0.35, -uTime * 0.25)) - 0.5;
  return smoothstep(0.42, 0.52, f + n * 0.7 * smoothstep(0.0, 0.5, f));
}

void main() {
  vec2 s = gl_FragCoord.xy / uRes;
  float a = uRes.x / uRes.y;
  vec3 bg = topo(s, a);

  // portrait is bottom-anchored; zoom < 1 on narrow screens so the whole head fits
  vec2 uv0 = vec2(0.5 + (s.x - 0.5) * a / (uImgAspect * uZoom), s.y / uZoom);
  vec2 par = uMouse * vec2(0.020, 0.014) * uParallax;
  float d1 = texture(uDepth, uv0).r;
  float d2 = texture(uDepth, uv0 - par * d1).r;
  vec2 uv = uv0 - par * mix(d1, d2, 0.65);

  vec4 p = texture(uColor, uv);
  float inside = step(0.0, uv.x) * step(uv.x, 1.0); // rows clamp, so the sweater runs off the bottom cleanly
  float fade = smoothstep(0.0, 0.07, uv0.x) * smoothstep(1.0, 0.93, uv0.x);
  float alpha = p.a * inside * fade * step(uv0.y, 1.0);

  vec3 col = mix(bg, p.rgb, alpha);

  // helmet photo, placed over the head (screen-height units), nudged by the cursor for a little depth
  vec2 q = (s - 0.5) * vec2(a, 1.0);
  vec2 hs = vec2(uHelmetSize.x, uHelmetSize.y);
  vec2 hu = (q - vec2(0.0, uHelmetY)) / hs + 0.5;
  vec4 h = texture(uHelmet, hu);
  h.a *= step(0.0, hu.x) * step(hu.x, 1.0) * step(0.0, hu.y) * step(hu.y, 1.0);
  vec3 hc = h.rgb;
  float m = revealMask(s, a) * uHelmetOn;
  // soft contact shadow of the helmet on the sweater/background just outside its silhouette
  col = mix(col, hc, h.a * m);

  // wireframe helmet (rendered from the real mesh) pulses while the photo helmet is hidden
  float wire = texture(uWire, s).a * uWireOn;
  float vy = (q.y - uHelmetY) / uHelmetSize.y + 0.5;
  float sweep = fract(uTime * 0.16);
  float pulse = exp(-pow((vy - (1.15 - sweep * 1.3)) * 6.0, 2.0));
  float breathe = 0.5 + 0.5 * sin(uTime * 1.3);
  float gridA = wire * 0.5 * (0.35 + 0.2 * breathe + 0.9 * pulse) * (1.0 - m);
  col = mix(col, vec3(0.62, 0.63, 0.65), clamp(gridA, 0.0, 1.0));

  outColor = vec4(col, 1.0);
}
`
