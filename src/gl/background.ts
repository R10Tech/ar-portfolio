// Animated organic contour backdrop: isolines of a domain-warped noise field.
// Evaluated per pixel on the GPU, so the outlines are exact (what marching squares approximates on a grid),
// resolution independent and cheap. Nothing is animated per shape: only the underlying field moves,
// so shapes grow, split, merge and drift off-screen with no loop or reset.
export interface ContourConfig {
  speed: number // field drift speed
  scale: number // shape size (lower = bigger shapes)
  deformation: number // domain-warp strength
  opacity: number // line opacity
  lineWidth: number // CSS px
  lineColor: [number, number, number] // 0-255
  levels: number[] // iso levels of the field (roughly -2..2)
  levelColors?: [number, number, number][] // optional colour per level (defaults to lineColor)
  paper?: [number, number, number] // optional background colour override (0-255)
}

export const CONTOUR_DEFAULTS: ContourConfig = {
  speed: 1.85,
  scale: 0.6,
  deformation: 1.55,
  opacity: 0.16,
  lineWidth: 0.7,
  lineColor: [116, 120, 110],
  levels: [-0.85, 0.32, 1.35],
}

const f = (n: number) => n.toFixed(4)

// GLSL: `vec3 topo(vec2 s, float aspect)`; needs vnoise(), uTime, uDpr and a PAPER constant in scope
export function contourGLSL(c: ContourConfig = CONTOUR_DEFAULTS): string {
  const lines = c.levels
    .map((l, i) => {
      const lc = (c.levelColors?.[i] ?? c.lineColor).map((v) => f(v / 255)).join(',')
      return `  col = mix(col, vec3(${lc}), (1.0 - smoothstep(hw, hw + 1.0, abs(fld - (${f(l)})) / px)) * ${f(c.opacity)});`
    })
    .join('\n')
  const base = c.paper ? `vec3(${c.paper.map((v) => f(v / 255)).join(',')})` : 'PAPER'
  return /* glsl */ `
float cfield(vec2 p) {
  float t = uTime * ${f(c.speed * 0.045)};
  vec2 q = p * ${f(c.scale * 2.2)};
  vec2 w = vec2(vnoise(q * 0.9 + vec2(t * 0.9, 3.1)) + 0.5 * vnoise(q * 1.9 + vec2(-t, 1.7)),
                vnoise(q * 0.9 + vec2(8.2, -t * 0.8)) + 0.5 * vnoise(q * 1.9 + vec2(2.3, t * 1.1))) - 0.75;
  q += ${f(c.deformation)} * w * 1.2;
  float v = vnoise(q + vec2(t * 0.6, -t * 0.45)) * 0.6 + vnoise(q * 2.1 + vec2(-t * 0.8, t * 0.7)) * 0.3 + vnoise(q * 4.3 + vec2(t, 2.0)) * 0.1;
  return (v - 0.5) * 5.2;
}
vec3 topo(vec2 s, float aspect) {
  float fld = cfield((s - 0.5) * vec2(aspect, 1.0));
  float px = max(fwidth(fld), 1e-5);
  float hw = ${f(c.lineWidth)} * uDpr * 0.5;
  vec3 col = ${base};
${lines}
  return col;
}
`
}

// Survey-map terrain: contours of a height field (steep ridge band + rugged plateaus), constant height interval,
// every 5th contour is an index line. Lines bunch where the terrain is steep, like a real topographic map.
export function terrainGLSL(opts: { interval?: number; lineWidth?: number; line?: [number, number, number]; opacity?: number; indexOpacity?: number } = {}): string {
  const I = opts.interval ?? 0.2
  const lw = opts.lineWidth ?? 0.8
  const col = (opts.line ?? [244, 241, 236]).map((v) => f(v / 255)).join(',')
  return /* glsl */ `
float tfield(vec2 p) {
  float t = uTime * 0.003;
  vec2 q = p * 1.15;
  q += (vec2(vnoise(q * 0.7 + vec2(t, 1.3)), vnoise(q * 0.7 + vec2(7.7, -t))) - 0.5) * 1.1;
  float d = q.x * 0.95 - 0.12 + 0.24 * sin(q.y * 2.0 + 1.0) + 0.09 * sin(q.y * 4.6 + 0.4);
  float ridge = tanh(d / 0.2) * 3.4;
  float n = 0.0, a = 0.5;
  vec2 r = q * 2.6 + 4.0;
  for (int i = 0; i < 6; i++) { n += a * vnoise(r); r = r * 2.03 + vec2(11.3, 5.7); a *= 0.5; }
  float hills = (n - 0.5) * 5.2;
  float calm = 1.0 - 0.55 * exp(-d * d / 0.08); // quieter terrain inside the steep band
  return ridge + hills * calm;
}
vec3 topo(vec2 s, float aspect) {
  float hgt = tfield((s - 0.5) * vec2(aspect, 1.0)) / ${f(I)};
  float w = max(fwidth(hgt), 1e-4);
  float px = ${f(lw)} * uDpr * 0.5;
  float fine = 1.0 - smoothstep(px, px + 1.0, abs(fract(hgt - 0.5) - 0.5) / w);
  float g = hgt / 5.0;
  float wi = max(fwidth(g), 1e-4);
  float idx = 1.0 - smoothstep(px * 1.6, px * 1.6 + 1.0, abs(fract(g - 0.5) - 0.5) / wi);
  // fade lines when they get denser than the pixel grid (avoids moire in the steepest part)
  float dense = 1.0 - smoothstep(0.35, 0.7, w);
  float k = max(fine * ${f(opts.opacity ?? 0.3)} * dense, idx * ${f(opts.indexOpacity ?? 0.75)});
  return mix(PAPER, vec3(${col}), k);
}
`
}
