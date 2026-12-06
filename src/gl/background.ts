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
