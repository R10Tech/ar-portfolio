import {
  DataTexture,
  GLSL3,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  RawShaderMaterial,
  RepeatWrapping,
  Scene,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from 'three'

// Fluid-driven reveal: a persistent 2D Navier-Stokes sim (velocity / pressure / divergence / curl / dye, all ping-pong
// half-float targets). The cursor, real or autonomous, only injects force and dye; the reveal mask is read from the fluid
// (dye + velocity magnitude, broken up by evolving procedural noise), so the shape is whatever the fluid does.

export interface RevealConfig {
  brushWidth: number // px, brush radius of a splat
  deformation: number // how strongly the noise breaks up the mask edge (0..1)
  trailPersistence: number // dye retention per 60fps frame
  idleSweepSpeed: number // >1 = faster autonomous wipes
  idleDelay: number // ms without cursor movement before the virtual cursor takes over
  randomization: {
    duration: [number, number] // ms
    widthMultiplier: [number, number]
    curveAmplitude: [number, number] // S-curve amplitude, fraction of the wipe length
    curveFrequency: [number, number] // S-curve cycles along the wipe
    horizontalOffset: [number, number] // screen-width fraction
    sweepDelay: [number, number] // ms between wipes
    randomDirection: boolean
  }
  sim: {
    resolution: number // sim size as a fraction of the viewport
    dyeResolution: number
    pressureIterations: number
    pressureRetention: number
    velocityRetention: number // per 60fps frame
    vorticity: number
    force: number // cursor velocity -> fluid velocity
    idleForce: number // extra force multiplier for the virtual cursor
    dyeAmount: number
    velocityMask: number // weight of |velocity| in the mask field
    threshold: number // mask threshold
    noiseScale: number
    backgroundInfluence: number // how much the fluid tints the contour backdrop
  }
}

export const revealConfig: RevealConfig = {
  brushWidth: 74, // was 55; +35%
  deformation: 0.65,
  trailPersistence: 0.97,
  idleSweepSpeed: 1.0,
  idleDelay: 2000,
  randomization: {
    duration: [1600, 3400],
    widthMultiplier: [0.55, 1.45],
    curveAmplitude: [0.12, 0.28],
    curveFrequency: [1.1, 2.3],
    horizontalOffset: [-0.08, 0.08],
    sweepDelay: [700, 1900],
    randomDirection: true,
  },
  sim: {
    resolution: 0.1,
    dyeResolution: 0.3,
    pressureIterations: 4,
    pressureRetention: 0.8,
    velocityRetention: 0.96,
    vorticity: 14,
    force: 0.05,
    idleForce: 2.2,
    dyeAmount: 1.0,
    velocityMask: 0.0025,
    threshold: 0.38,
    noiseScale: 2.2,
    backgroundInfluence: 0.12,
  },
}

export type RevealOptions = { [K in keyof RevealConfig]?: RevealConfig[K] extends object ? Partial<RevealConfig[K]> : RevealConfig[K] }

export function mergeReveal(over: RevealOptions = {}): RevealConfig {
  return {
    ...revealConfig,
    ...(over as object),
    randomization: { ...revealConfig.randomization, ...over.randomization },
    sim: { ...revealConfig.sim, ...over.sim },
  } as RevealConfig
}

const rnd = (lo: number, hi: number) => lo + Math.random() * (hi - lo)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

// ---------------------------------------------------------------------------------------------------------------
// shaders

const VS = /* glsl */ `
precision highp float;
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`
const HEAD = /* glsl */ `
precision highp float;
precision highp sampler2D;
in vec2 vUv;
out vec4 o;
uniform vec2 uTexel;
`
const NB = /* glsl */ `
  vec2 vL = vUv - vec2(uTexel.x, 0.0);
  vec2 vR = vUv + vec2(uTexel.x, 0.0);
  vec2 vT = vUv + vec2(0.0, uTexel.y);
  vec2 vB = vUv - vec2(0.0, uTexel.y);
`

const FS = {
  advect: HEAD + /* glsl */ `
uniform sampler2D uVel, uSrc;
uniform float uDt, uDiss, uMax;
void main() {
  vec2 c = vUv - uDt * texture(uVel, vUv).xy * uTexel;
  o = clamp(uDiss * texture(uSrc, c), -uMax, uMax);
}`,
  splat: HEAD + /* glsl */ `
uniform sampler2D uTarget;
uniform float uAspect, uRadius2, uCap;
uniform vec2 uPoint;
uniform vec3 uValue;
void main() {
  vec2 p = vUv - uPoint;
  p.x *= uAspect;
  vec3 add = exp(-dot(p, p) / uRadius2) * uValue;
  o = vec4(clamp(texture(uTarget, vUv).xyz + add, -uCap, uCap), 1.0);
}`,
  curl: HEAD + /* glsl */ `
uniform sampler2D uVel;
void main() {
  ${NB}
  float L = texture(uVel, vL).y, R = texture(uVel, vR).y, T = texture(uVel, vT).x, B = texture(uVel, vB).x;
  o = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`,
  vorticity: HEAD + /* glsl */ `
uniform sampler2D uVel, uCurl;
uniform float uStrength, uDt;
void main() {
  ${NB}
  float L = texture(uCurl, vL).x, R = texture(uCurl, vR).x, T = texture(uCurl, vT).x, B = texture(uCurl, vB).x;
  float C = texture(uCurl, vUv).x;
  vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  f /= length(f) + 1e-4;
  f *= uStrength * C;
  f.y *= -1.0;
  vec2 v = texture(uVel, vUv).xy + f * uDt;
  o = vec4(clamp(v, -1500.0, 1500.0), 0.0, 1.0);
}`,
  divergence: HEAD + /* glsl */ `
uniform sampler2D uVel;
void main() {
  ${NB}
  float L = texture(uVel, vL).x, R = texture(uVel, vR).x, T = texture(uVel, vT).y, B = texture(uVel, vB).y;
  vec2 C = texture(uVel, vUv).xy;
  if (vL.x < 0.0) L = -C.x;
  if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y;
  if (vB.y < 0.0) B = -C.y;
  o = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`,
  pressure: HEAD + /* glsl */ `
uniform sampler2D uPressure, uDiv;
void main() {
  ${NB}
  float L = texture(uPressure, vL).x, R = texture(uPressure, vR).x, T = texture(uPressure, vT).x, B = texture(uPressure, vB).x;
  o = vec4((L + R + B + T - texture(uDiv, vUv).x) * 0.25, 0.0, 0.0, 1.0);
}`,
  scale: HEAD + /* glsl */ `
uniform sampler2D uTex;
uniform float uK;
void main() { o = uK * texture(uTex, vUv); }`,
  project: HEAD + /* glsl */ `
uniform sampler2D uPressure, uVel;
void main() {
  ${NB}
  float L = texture(uPressure, vL).x, R = texture(uPressure, vR).x, T = texture(uPressure, vT).x, B = texture(uPressure, vB).x;
  vec2 v = texture(uVel, vUv).xy - vec2(R - L, T - B);
  o = vec4(v, 0.0, 1.0);
}`,
}

// ---------------------------------------------------------------------------------------------------------------
// tileable value-noise fbm texture (4 uncorrelated channels), used to break up the mask edge

export function makeNoiseTexture(n = 256): DataTexture {
  const data = new Uint8Array(n * n * 4)
  const octaves = [4, 8, 16, 32]
  for (let ch = 0; ch < 4; ch++) {
    const lattices = octaves.map((p) => Float32Array.from({ length: p * p }, () => Math.random()))
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        let v = 0
        let amp = 0.5
        let norm = 0
        octaves.forEach((p, i) => {
          const gx = (x / n) * p
          const gy = (y / n) * p
          const x0 = Math.floor(gx)
          const y0 = Math.floor(gy)
          let fx = gx - x0
          let fy = gy - y0
          fx = fx * fx * (3 - 2 * fx)
          fy = fy * fy * (3 - 2 * fy)
          const L = lattices[i]
          const a = L[(y0 % p) * p + (x0 % p)]
          const b = L[(y0 % p) * p + ((x0 + 1) % p)]
          const c = L[(((y0 + 1) % p)) * p + (x0 % p)]
          const d = L[(((y0 + 1) % p)) * p + ((x0 + 1) % p)]
          v += amp * lerp(lerp(a, b, fx), lerp(c, d, fx), fy)
          norm += amp
          amp *= 0.5
        })
        data[(y * n + x) * 4 + ch] = Math.round(255 * (v / norm))
      }
    }
  }
  const t = new DataTexture(data, n, n, RGBAFormat, UnsignedByteType)
  t.wrapS = t.wrapT = RepeatWrapping
  t.minFilter = t.magFilter = LinearFilter
  t.generateMipmaps = false
  t.needsUpdate = true
  return t
}

// ---------------------------------------------------------------------------------------------------------------
// fluid solver

const mkRT = (w: number, h: number) =>
  new WebGLRenderTarget(w, h, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, stencilBuffer: false })

class DoubleRT {
  read: WebGLRenderTarget
  write: WebGLRenderTarget
  constructor(w: number, h: number) {
    this.read = mkRT(w, h)
    this.write = mkRT(w, h)
  }
  swap() {
    const t = this.read
    this.read = this.write
    this.write = t
  }
  dispose() {
    this.read.dispose()
    this.write.dispose()
  }
}

const uniformSet = () => ({
  uTexel: { value: new Vector2() },
  uVel: { value: null as unknown },
  uSrc: { value: null as unknown },
  uTarget: { value: null as unknown },
  uCurl: { value: null as unknown },
  uPressure: { value: null as unknown },
  uDiv: { value: null as unknown },
  uTex: { value: null as unknown },
  uDt: { value: 0 },
  uDiss: { value: 1 },
  uMax: { value: 1 },
  uAspect: { value: 1 },
  uRadius2: { value: 1 },
  uCap: { value: 1 },
  uStrength: { value: 0 },
  uK: { value: 1 },
  uPoint: { value: new Vector2() },
  uValue: { value: new Vector3() },
})

export class FluidSim {
  private scene = new Scene()
  private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private quad: Mesh
  private mats: Record<keyof typeof FS, RawShaderMaterial>
  private vel!: DoubleRT
  private dyeRT!: DoubleRT
  private prs!: DoubleRT
  private div!: WebGLRenderTarget
  private crl!: WebGLRenderTarget
  private simW = 0
  private simH = 0
  private aspect = 1
  readonly noise: DataTexture = makeNoiseTexture()

  constructor(private renderer: WebGLRenderer, private cfg: RevealConfig) {
    const mats = {} as Record<keyof typeof FS, RawShaderMaterial>
    ;(Object.keys(FS) as (keyof typeof FS)[]).forEach((k) => {
      mats[k] = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS[k], depthTest: false, depthWrite: false, uniforms: uniformSet() })
    })
    this.mats = mats
    this.quad = new Mesh(new PlaneGeometry(2, 2), mats.advect)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
  }

  get velocity() {
    return this.vel.read.texture
  }
  get dye() {
    return this.dyeRT.read.texture
  }

  resize(cssW: number, cssH: number) {
    const s = this.cfg.sim
    const w = Math.max(32, Math.round(cssW * s.resolution))
    const h = Math.max(32, Math.round(cssH * s.resolution))
    this.aspect = cssW / Math.max(1, cssH)
    if (this.vel && Math.abs(w - this.simW) / this.simW < 0.12 && Math.abs(h - this.simH) / this.simH < 0.12) return
    this.free()
    this.simW = w
    this.simH = h
    const dw = Math.max(48, Math.round(cssW * s.dyeResolution))
    const dh = Math.max(48, Math.round(cssH * s.dyeResolution))
    this.vel = new DoubleRT(w, h)
    this.prs = new DoubleRT(w, h)
    this.dyeRT = new DoubleRT(dw, dh)
    this.div = mkRT(w, h)
    this.crl = mkRT(w, h)
  }

  get simSize() {
    return [this.simW, this.simH] as const
  }

  private pass(mat: RawShaderMaterial, target: WebGLRenderTarget) {
    this.quad.material = mat
    this.renderer.setRenderTarget(target)
    this.renderer.render(this.scene, this.cam)
  }

  private texel(m: RawShaderMaterial) {
    ;(m.uniforms.uTexel.value as Vector2).set(1 / this.simW, 1 / this.simH)
  }

  // gaussian splat of velocity (texels/s) and dye at a point in uv; radius in viewport-height units
  splat(x: number, y: number, vx: number, vy: number, dye: number, radius: number) {
    const m = this.mats.splat
    m.uniforms.uAspect.value = this.aspect
    ;(m.uniforms.uPoint.value as Vector2).set(x, y)
    m.uniforms.uRadius2.value = radius * radius
    if (vx !== 0 || vy !== 0) {
      m.uniforms.uTarget.value = this.vel.read.texture
      ;(m.uniforms.uValue.value as Vector3).set(vx, vy, 0)
      m.uniforms.uCap.value = 4000
      this.pass(m, this.vel.write)
      this.vel.swap()
    }
    if (dye !== 0) {
      m.uniforms.uTarget.value = this.dyeRT.read.texture
      ;(m.uniforms.uValue.value as Vector3).set(dye, 0, 0)
      m.uniforms.uCap.value = 1.6
      this.pass(m, this.dyeRT.write)
      this.dyeRT.swap()
    }
  }

  step(dt: number, persistence: number, vorticity: number) {
    if (!this.vel) return
    const s = this.cfg.sim
    const f60 = dt * 60
    const M = this.mats
    ;(Object.values(M) as RawShaderMaterial[]).forEach((m) => this.texel(m))

    M.curl.uniforms.uVel.value = this.vel.read.texture
    this.pass(M.curl, this.crl)

    M.vorticity.uniforms.uVel.value = this.vel.read.texture
    M.vorticity.uniforms.uCurl.value = this.crl.texture
    M.vorticity.uniforms.uStrength.value = vorticity
    M.vorticity.uniforms.uDt.value = dt
    this.pass(M.vorticity, this.vel.write)
    this.vel.swap()

    M.divergence.uniforms.uVel.value = this.vel.read.texture
    this.pass(M.divergence, this.div)

    M.scale.uniforms.uTex.value = this.prs.read.texture
    M.scale.uniforms.uK.value = s.pressureRetention
    this.pass(M.scale, this.prs.write)
    this.prs.swap()

    M.pressure.uniforms.uDiv.value = this.div.texture
    for (let i = 0; i < s.pressureIterations; i++) {
      M.pressure.uniforms.uPressure.value = this.prs.read.texture
      this.pass(M.pressure, this.prs.write)
      this.prs.swap()
    }

    M.project.uniforms.uPressure.value = this.prs.read.texture
    M.project.uniforms.uVel.value = this.vel.read.texture
    this.pass(M.project, this.vel.write)
    this.vel.swap()

    M.advect.uniforms.uVel.value = this.vel.read.texture
    M.advect.uniforms.uDt.value = dt
    M.advect.uniforms.uSrc.value = this.vel.read.texture
    M.advect.uniforms.uDiss.value = Math.pow(s.velocityRetention, f60)
    M.advect.uniforms.uMax.value = 4000
    this.pass(M.advect, this.vel.write)
    this.vel.swap()

    M.advect.uniforms.uVel.value = this.vel.read.texture
    M.advect.uniforms.uSrc.value = this.dyeRT.read.texture
    M.advect.uniforms.uDiss.value = Math.pow(persistence, f60)
    M.advect.uniforms.uMax.value = 1.6
    this.pass(M.advect, this.dyeRT.write)
    this.dyeRT.swap()

    this.renderer.setRenderTarget(null)
  }

  private free() {
    this.vel?.dispose()
    this.prs?.dispose()
    this.dyeRT?.dispose()
    this.div?.dispose()
    this.crl?.dispose()
  }

  dispose() {
    this.free()
    Object.values(this.mats).forEach((m) => m.dispose())
    this.quad.geometry.dispose()
    this.noise.dispose()
  }
}

// ---------------------------------------------------------------------------------------------------------------
// autonomous cursor: every wipe is a freshly generated smooth trajectory, blended with the previous wipe's parameters
// so consecutive wipes feel related but are never geometrically identical.

interface Wipe {
  t0: number
  dur: number
  sx: number
  sy: number
  ex: number
  ey: number
  nx: number
  ny: number
  len: number
  ang: number
  cx: number
  cy: number
  amp: number
  freq: number
  phase: number
  bend: number
  hOff: number
  r0: number
  rVar: number
  rFreq: number
  rPhase: number
  force: number
  turb: number
  tFreq: number
  tPhase: number
  frag: number
  fFreq: number
  fPhase: number
  th: number
  noisePhase: number
  persist: number
  vort: number
}

export interface VirtualCursor {
  x: number // uv
  y: number
  radius: number // viewport-height units
  dye: number // 0..1 multiplier
  force: number
  turb: number
  tPhase: number
  th: number
  noisePhase: number
  persist: number
  vort: number
  first: boolean // first sample of a wipe: don't draw a segment from the previous position
}

export class WipeDirector {
  private wipe: Wipe | null = null
  private last: Wipe | null = null
  private nextAt = 0
  private fresh = true
  private out: VirtualCursor = { x: 0, y: 0, radius: 0, dye: 1, force: 1, turb: 0, tPhase: 0, th: 0.4, noisePhase: 0, persist: 0.97, vort: 14, first: true }

  constructor(private cfg: RevealConfig) {}

  hold(until: number) {
    this.nextAt = until
  }

  // real cursor took over: stop injecting; the fluid keeps whatever it is doing
  abort() {
    if (this.wipe) {
      this.wipe = null
      this.nextAt = performance.now() + 400
    }
  }

  get active() {
    return !!this.wipe
  }

  private spawn(now: number, helmet: { cx: number; cy: number; hw: number; hh: number; a: number }, cssH: number) {
    const R = this.cfg.randomization
    const p = this.last
    const rel = (prev: number | undefined, fresh: number) => (prev === undefined ? fresh : lerp(prev, fresh, 0.6))
    const a = helmet.a
    const hwH = helmet.hw * a // helmet half width in viewport-height units
    const hy = helmet.cy
    const hx = helmet.cx * a

    const ang = R.randomDirection
      ? p
        ? p.ang + (Math.random() < 0.5 ? 1 : -1) * rnd(0.45, 2.5)
        : rnd(0, Math.PI * 2)
      : (p && Math.cos(p.ang) > 0 ? Math.PI : 0) + rnd(-0.35, 0.35)
    const dx = Math.cos(ang)
    const dy = Math.sin(ang)
    const L = rnd(0.85, 1.7) * 2 * hwH
    const cx0 = hx + rnd(-0.6, 0.6) * hwH
    const cy0 = hy + rnd(-0.8, 0.8) * helmet.hh
    const cx = p ? lerp(p.cx, cx0, 0.65) : cx0
    const cy = p ? lerp(p.cy, cy0, 0.65) : cy0
    const w = rnd(R.widthMultiplier[0], R.widthMultiplier[1])
    const wipe: Wipe = {
      t0: now,
      dur: rnd(R.duration[0], R.duration[1]) / Math.max(0.2, this.cfg.idleSweepSpeed),
      sx: cx - (dx * L) / 2,
      sy: cy - (dy * L) / 2,
      ex: cx + (dx * L) / 2,
      ey: cy + (dy * L) / 2,
      nx: -dy,
      ny: dx,
      len: L,
      ang,
      cx,
      cy,
      amp: rel(p?.amp, rnd(R.curveAmplitude[0], R.curveAmplitude[1])),
      freq: rel(p?.freq, rnd(R.curveFrequency[0], R.curveFrequency[1])),
      phase: rnd(0, Math.PI * 2),
      bend: rnd(-0.22, 0.22),
      hOff: rnd(R.horizontalOffset[0], R.horizontalOffset[1]) * a,
      r0: (this.cfg.brushWidth * rel(p ? p.r0 / (this.cfg.brushWidth / cssH) : undefined, w)) / cssH,
      rVar: rnd(0.12, 0.45),
      rFreq: rnd(0.7, 2.3),
      rPhase: rnd(0, Math.PI * 2),
      force: rel(p?.force, rnd(0.7, 1.5)),
      turb: rel(p?.turb, rnd(0, 0.7)),
      tFreq: rnd(1.5, 5),
      tPhase: rnd(0, Math.PI * 2),
      frag: Math.random() < 0.35 ? rnd(0.5, 1) : 0,
      fFreq: rnd(2.5, 7),
      fPhase: rnd(0, Math.PI * 2),
      th: rel(p?.th, rnd(0.3, 0.46)),
      noisePhase: rnd(0, 60),
      persist: rel(p?.persist, this.cfg.trailPersistence + rnd(-0.015, 0.012)),
      vort: rel(p?.vort, this.cfg.sim.vorticity * rnd(0.5, 2.2)),
    }
    this.wipe = wipe
    this.fresh = true
  }

  // advance the virtual cursor; returns its state, or null while resting between wipes
  update(now: number, active: boolean, helmet: { cx: number; cy: number; hw: number; hh: number; a: number }, cssH: number): VirtualCursor | null {
    if (!active) {
      this.abort()
      return null
    }
    if (!this.wipe) {
      if (now < this.nextAt) return null
      this.spawn(now, helmet, cssH)
    }
    const w = this.wipe!
    const u = (now - w.t0) / w.dur
    if (u >= 1) {
      this.last = w
      this.wipe = null
      const R = this.cfg.randomization
      this.nextAt = now + rnd(R.sweepDelay[0], R.sweepDelay[1])
      return null
    }
    const e = u * u * u * (u * (u * 6 - 15) + 10) // smootherstep: smooth acceleration and braking
    const TAU = Math.PI * 2
    const along = { x: lerp(w.sx, w.ex, e), y: lerp(w.sy, w.ey, e) }
    const off = w.amp * w.len * Math.sin(TAU * w.freq * e + w.phase) + w.bend * w.len * 4 * e * (1 - e)
    const X = along.x + w.nx * off + w.hOff
    const Y = along.y + w.ny * off
    const taper = 0.3 + 0.7 * Math.pow(Math.sin(Math.PI * u), 0.7)
    const r = w.r0 * taper * (1 + w.rVar * Math.sin(TAU * w.rFreq * u + w.rPhase))
    const o = this.out
    o.x = X / helmet.a
    o.y = Y
    o.radius = Math.max(r, 0.008)
    const chop = 0.5 + 0.5 * Math.sin(TAU * w.fFreq * e + w.fPhase)
    o.dye = lerp(1, Math.pow(chop, 1.5), w.frag)
    o.force = w.force
    o.turb = w.turb
    o.tPhase = TAU * w.tFreq * u + w.tPhase
    o.th = w.th
    o.noisePhase = w.noisePhase
    o.persist = w.persist
    o.vort = w.vort
    o.first = this.fresh
    this.fresh = false
    return o
  }
}
