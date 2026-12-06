import {
  Box3,
  BufferGeometry,
  GLSL3,
  Group,
  HalfFloatType,
  Float32BufferAttribute,
  LineBasicMaterial,
  MeshBasicMaterial,
  LineSegments,
  Mesh,
  Object3D,
  OrthographicCamera,
  PlaneGeometry,
  RawShaderMaterial,
  Scene,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
  WireframeGeometry,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { PORTRAIT_FS, PORTRAIT_VS } from './shaders'
import { FluidSim, WipeDirector, mergeReveal, type RevealConfig, type RevealOptions } from './reveal'

export interface AvatarOptions {
  canvas: HTMLCanvasElement
  base: string // folder with portrait.webp (RGBA), depth.webp, helmet.glb
  imgAspect: number // portrait width / height
  reduceMotion: boolean
  mobile: boolean
  reveal?: RevealOptions // fluid reveal + autonomous wipe configuration (see reveal.ts)
}

const TRAIL = 20 // intro blob only
// helmet photo placement, in screen-height units (matches the head in portrait.webp)
const HELMET_H = 0.74
const HELMET_ASPECT = 843 / 1087
const HEAD_FROM_BOTTOM = 0.63 // helmet centre, as a fraction of image height from its bottom

// split every triangle into 4 (midpoints) for a finer mesh
function subdivide(src: BufferGeometry): BufferGeometry {
  const g = src.index ? src.toNonIndexed() : src
  const p = g.getAttribute('position')
  const out: number[] = []
  const a = new Vector3()
  const b = new Vector3()
  const c = new Vector3()
  const push = (...v: Vector3[]) => v.forEach((q) => out.push(q.x, q.y, q.z))
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i)
    b.fromBufferAttribute(p, i + 1)
    c.fromBufferAttribute(p, i + 2)
    const ab = a.clone().add(b).multiplyScalar(0.5)
    const bc = b.clone().add(c).multiplyScalar(0.5)
    const ca = c.clone().add(a).multiplyScalar(0.5)
    push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca)
  }
  const o = new BufferGeometry()
  o.setAttribute('position', new Float32BufferAttribute(out, 3))
  return o
}

const smooth = (cur: number, target: number, dt: number, k: number) => cur + (target - cur) * (1 - Math.exp(-dt * k))

export class AvatarGL {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private portrait: RawShaderMaterial
  private textures: Texture<any>[]
  private raf = 0
  private last = 0
  private t = 0
  private running = false

  private target = new Vector2(0, 0)
  private pos = new Vector2(0, 0)
  private trail: Vector3[] = Array.from({ length: TRAIL }, () => new Vector3(0.5, 0.5, 0))
  private size = new Vector2(1, 1)
  private cssH = 1

  // wireframe helmet (triangulated mesh) drawn to its own target, composited by the portrait shader
  private wireScene = new Scene()
  private wireCam = new OrthographicCamera(-0.5, 0.5, 0.5, -0.5, -5, 5)
  private wireRig = new Group()
  private wireRT = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 })
  private wireOn = false
  private wireBase = new Vector3(1, 1, 1) // mesh size before fitting
  private touching = false
  private helmetUV = { cx: 0.5, cy: 0.5, hw: 0.2, hh: 0.3, a: 1 }

  // fluid reveal: real cursor and the autonomous virtual cursor both only inject force/dye into the same simulation
  private cfg: RevealConfig
  private fluid: FluidSim
  private director: WipeDirector
  private ptr = new Vector2()
  private ptrPrev = new Vector2()
  private hasPtr = false
  private ptrDirty = false
  private lastSet = 0
  private lastMoveAt = -1e9
  private vPrev = new Vector2()
  private vActive = false
  private cur: { th: number; np: number; persist: number; vort: number }
  private introT = 0
  private introDone = false
  private zoom = 1

  private constructor(private opts: AvatarOptions, tex: Texture<any>[], wire: Object3D | null) {
    this.cfg = mergeReveal(opts.reveal)
    this.cur = { th: this.cfg.sim.threshold, np: 0, persist: this.cfg.trailPersistence, vort: this.cfg.sim.vorticity }
    this.textures = tex
    this.renderer = new WebGLRenderer({
      canvas: opts.canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    })

    this.fluid = new FluidSim(this.renderer, this.cfg)
    this.director = new WipeDirector(this.cfg)

    this.portrait = new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: PORTRAIT_VS,
      fragmentShader: PORTRAIT_FS,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uColor: { value: tex[0] },
        uDepth: { value: tex[1] },
        uHelmet: { value: tex[2] },
        uWire: { value: this.wireRT.texture },
        uWireOn: { value: wire ? 1 : 0 },
        uHelmetOn: { value: 1 },
        uHelmetSize: { value: new Vector2(HELMET_H * HELMET_ASPECT, HELMET_H) },
        uHelmetY: { value: HEAD_FROM_BOTTOM - 0.5 },
        uRes: { value: new Vector2(1, 1) },
        uTime: { value: 0 },
        uImgAspect: { value: opts.imgAspect },
        uZoom: { value: 1.0 },
        uParallax: { value: opts.reduceMotion ? 0.4 : 1.0 },
        uMouse: { value: new Vector2() },
        uRadius: { value: 0.16 },
        uShape: { value: new Vector4(0, 1, 0, 1) },
        uAmp: { value: 0.25 },
        uDpr: { value: 1 },
        uTrail: { value: this.trail },
        uFluid: { value: null },
        uVel: { value: null },
        uNoise: { value: this.fluid.noise },
        uThresh: { value: this.cfg.sim.threshold },
        uDeform: { value: this.cfg.deformation },
        uVelGain: { value: this.cfg.sim.velocityMask },
        uNoiseScale: { value: this.cfg.sim.noiseScale },
        uBgInf: { value: this.cfg.sim.backgroundInfluence },
        uNoisePhase: { value: new Vector2() },
      },
    })
    if (wire) {
      const box = new Box3().setFromObject(wire)
      const c = box.getCenter(new Vector3())
      const sz = box.getSize(new Vector3())
      wire.position.sub(c)
      this.wireRig.add(wire)
      this.wireBase.copy(sz)
      this.wireScene.add(this.wireRig)
      this.wireOn = true
    }
    const quad = new Mesh(new PlaneGeometry(2, 2), this.portrait)
    quad.frustumCulled = false
    this.scene.add(quad)
    if (import.meta.env.DEV) (window as unknown as { __gl: AvatarGL }).__gl = this
  }

  static async create(opts: AvatarOptions): Promise<AvatarGL> {
    const loader = new TextureLoader()
    const load = async (file: string, mips: boolean) => {
      const t = await loader.loadAsync(`${opts.base}/${file}`)
      t.generateMipmaps = mips
      t.minFilter = mips ? 1008 /* LinearMipmapLinearFilter */ : 1006 /* LinearFilter */
      t.magFilter = 1006
      t.needsUpdate = true
      return t
    }
    const tex: Texture<any>[] = await Promise.all([load('portrait.webp', true), load('depth.webp', false), load('helmet.webp', true)])
    const wire = await new GLTFLoader()
      .loadAsync(`${opts.base}/helmet-mesh.glb`)
      .then((g) => {
        const out = new Group()
        g.scene.traverse((o) => {
          const m = o as Mesh
          if (!m.isMesh) return
          m.updateWorldMatrix(true, false)
          const fine = subdivide(m.geometry as BufferGeometry)
          fine.applyMatrix4(m.matrixWorld)
          // invisible depth-only copy hides the far side, so only the front of the mesh draws (cleaner)
          const occ = new Mesh(
            fine,
            new MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
          )
          occ.renderOrder = 0
          out.add(occ)
          const lines = new LineSegments(
            new WireframeGeometry(fine),
            new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }),
          )
          lines.renderOrder = 1
          out.add(lines)
        })
        return out as Object3D
      })
      .catch(() => null)
    return new AvatarGL(opts, tex, wire)
  }

  setTouch(on: boolean) {
    this.touching = on
  }

  // the cursor only records where it is; step() turns the movement into force + dye in the fluid
  setPointer(x: number, y: number) {
    this.target.set(x, y)
    if (!this.introDone) return
    const ux = x * 0.5 + 0.5
    const uy = y * 0.5 + 0.5
    const now = performance.now()
    if (!this.hasPtr || now - this.lastSet > 120) this.ptrPrev.set(ux, uy) // new gesture: no segment from the old position
    this.ptr.set(ux, uy)
    this.hasPtr = true
    this.ptrDirty = true
    this.lastSet = now
  }

  private sized = [0, 0]

  resize(cssW: number, cssH: number) {
    // phones: the URL bar sliding in/out while scrolling changes the height by a few dozen px; resizing then clears the
    // canvas (white flash), so ignore small height-only changes
    const [pw, ph] = this.sized
    if (this.opts.mobile && pw === cssW && ph > 0 && Math.abs(cssH - ph) / ph < 0.2) return
    this.sized = [cssW, cssH]
    const cap = this.opts.mobile ? 1.5 : 2
    const dpr = Math.min(window.devicePixelRatio || 1, cap, Math.sqrt(2.6e6 / Math.max(1, cssW * cssH)))
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(cssW, cssH, false)
    this.renderer.getDrawingBufferSize(this.size)
    this.cssH = cssH
    this.fluid.resize(cssW, cssH)
    ;(this.portrait.uniforms.uRes.value as Vector2).copy(this.size)
    this.wireRT.setSize(this.size.x, this.size.y)
    const a = cssW / Math.max(1, cssH)
    // narrow screens: shrink the bottom-anchored portrait so the whole head still fits
    const zoom = Math.min(1, Math.max(0.55, a / (this.opts.imgAspect * 0.9)))
    const u = this.portrait.uniforms
    u.uZoom.value = zoom
    this.zoom = zoom
    u.uDpr.value = dpr
    const hy = HEAD_FROM_BOTTOM * zoom - 0.5
    const hh = HELMET_H * zoom
    ;(u.uHelmetSize.value as Vector2).set(hh * HELMET_ASPECT, hh)
    u.uHelmetY.value = hy
    this.helmetUV = { cx: 0.5, cy: 0.5 + hy, hw: (hh * HELMET_ASPECT) / 2 / a, hh: hh / 2, a }
    if (this.wireOn) {
      const kx = (hh * HELMET_ASPECT) / this.wireBase.x
      const ky = hh / this.wireBase.y
      this.wireRig.scale.set(kx, ky, (kx + ky) / 2)
      this.wireRig.position.set(0, hy, 0)
    }
    this.wireCam.left = -a / 2
    this.wireCam.right = a / 2
    this.wireCam.updateProjectionMatrix()
    // setSize wipes the drawing buffer: repaint in the same task so no blank frame is ever presented
    if (this.introDone || this.running) {
      if (this.fluid.dye) this.portrait.uniforms.uFluid.value = this.fluid.dye
      if (this.fluid.velocity) this.portrait.uniforms.uVel.value = this.fluid.velocity
      this.draw()
    }
  }

  start() {
    if (this.running) return
    if (this.opts.reduceMotion && !this.introDone) this.introDone = true
    this.running = true
    this.last = performance.now()
    const tick = (now: number) => {
      if (!this.running) return
      this.raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - this.last) / 1000)
      this.last = now
      this.step(dt, now)
      this.draw()
    }
    this.raf = requestAnimationFrame(tick)
  }

  private draw() {
    if (this.wireOn) {
      this.renderer.setRenderTarget(this.wireRT)
      this.renderer.setClearColor(0x000000, 0)
      this.renderer.clear()
      this.renderer.render(this.wireScene, this.wireCam)
      this.renderer.setRenderTarget(null)
    }
    this.renderer.render(this.scene, this.camera)
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.raf)
  }

  private step(dt: number, now: number) {
    this.t += dt
    const u0 = this.portrait.uniforms
    if (!this.introDone) {
      // greeting: a big blob swells out of the helmet, holds, then melts away to leave the face
      this.introT += dt
      const T = this.introT
      const ease3 = (x: number) => 1 - Math.pow(1 - x, 3)
      const io = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
      const rmax = 0.66 * this.zoom
      let r = 0
      if (T > 0.25 && T <= 1.15) r = rmax * ease3((T - 0.25) / 0.9)
      else if (T > 1.15 && T <= 1.75) r = rmax * (1 + 0.025 * Math.sin((T - 1.15) * 9))
      else if (T > 1.75) r = rmax * (1 - io(Math.min(1, (T - 1.75) / 1.1)))
      const h = this.helmetUV
      this.trail.forEach((p) => p.set(h.cx, h.cy, 0))
      // the melt-away is a wipe: the blob shrinks while sliding off toward one side
      const slide = T > 1.75 ? io(Math.min(1, (T - 1.75) / 1.1)) * h.hw * 0.9 : 0
      this.trail[0].set(h.cx + slide, h.cy, r > 0.001 ? 1 : 0)
      this.target.set(0, 0)
      this.pos.set(smooth(this.pos.x, 0, dt, 5), smooth(this.pos.y, 0, dt, 5))
      u0.uTime.value = this.t
      ;(u0.uMouse.value as Vector2).copy(this.pos)
      u0.uRadius.value = Math.max(r, 1e-3)
      ;(u0.uShape.value as Vector4).set(1.3, 1.12, 0.4, 1)
      u0.uAmp.value = 0.28
      if (T > 2.9) {
        this.introDone = true
        this.trail.forEach((p) => p.set(h.cx, h.cy, 0))
        this.director.hold(now + 1500)
      }
      return
    }
    // parallax follows the cursor
    this.pos.set(smooth(this.pos.x, this.target.x, dt, 5.5), smooth(this.pos.y, this.target.y, dt, 5.5))
    const u = this.portrait.uniforms
    u.uTime.value = this.t
    ;(u.uMouse.value as Vector2).copy(this.pos)

    const sim = this.cfg.sim
    const a = this.helmetUV.a
    const dtc = Math.max(dt, 1 / 120)

    // 1) real cursor: interpolated segment from last processed position, injected as force + dye
    if (this.ptrDirty) {
      this.ptrDirty = false
      const dist = Math.hypot((this.ptr.x - this.ptrPrev.x) * a, this.ptr.y - this.ptrPrev.y)
      if (dist > 0.0012) {
        this.lastMoveAt = now
        this.director.abort() // autonomous forces stop at once; the fluid is left as it is
        if (!this.opts.mobile || this.touching) {
          this.inject(this.ptrPrev.x, this.ptrPrev.y, this.ptr.x, this.ptr.y, dtc, this.cfg.brushWidth / this.cssH, sim.force, 1, 0, 0)
        }
        this.ptrPrev.copy(this.ptr)
      }
    }

    // 2) autonomous virtual cursor after idleDelay of no real movement
    const idleOn = !this.opts.reduceMotion && !this.touching && now - this.lastMoveAt > this.cfg.idleDelay
    const vc = this.director.update(now, idleOn, this.helmetUV, this.cssH)
    let tgt = { th: sim.threshold, np: this.cur.np, persist: this.cfg.trailPersistence, vort: sim.vorticity }
    if (vc) {
      if (!vc.first && this.vActive) this.inject(this.vPrev.x, this.vPrev.y, vc.x, vc.y, dtc, vc.radius, sim.force * sim.idleForce * vc.force, vc.dye, vc.turb, vc.tPhase)
      this.vPrev.set(vc.x, vc.y)
      this.vActive = true
      tgt = { th: vc.th, np: vc.noisePhase, persist: vc.persist, vort: vc.vort }
    } else {
      this.vActive = false
    }
    // per-wipe parameters glide, never snap
    const k = 1 - Math.exp(-dt * 1.1)
    this.cur.th += (tgt.th - this.cur.th) * k
    this.cur.np += (tgt.np - this.cur.np) * k
    this.cur.persist += (tgt.persist - this.cur.persist) * k
    this.cur.vort += (tgt.vort - this.cur.vort) * k

    // 3) solve + feed the mask
    this.fluid.step(dt, this.cur.persist, this.cur.vort)
    u.uFluid.value = this.fluid.dye
    u.uVel.value = this.fluid.velocity
    u.uThresh.value = this.cur.th
    ;(u.uNoisePhase.value as Vector2).set(this.cur.np * 0.37, this.cur.np * 0.21)
  }

  // interpolated brush segment (uv coords): a chain of gaussian splats so there are never disconnected stamps
  private inject(ax: number, ay: number, bx: number, by: number, dt: number, radius: number, force: number, dye: number, turb: number, tPhase: number) {
    const a = this.helmetUV.a
    const lenH = Math.hypot((bx - ax) * a, by - ay)
    if (lenH < 1e-5) return
    const [sw, sh] = this.fluid.simSize
    const n = Math.min(40, Math.max(1, Math.ceil(lenH / (radius * 0.4))))
    const spacing = lenH / n
    const wDye = Math.min(1, spacing / (radius * 1.77)) * this.cfg.sim.dyeAmount * dye
    const nOver = Math.max(1, (radius * 1.77) / spacing)
    // cursor velocity in sim texels per second, with an optional smooth sideways wobble (turbulence)
    let vx = ((bx - ax) / dt) * sw
    let vy = ((by - ay) / dt) * sh
    if (turb > 0) {
      const w = Math.sin(tPhase) * turb
      const px = -vy
      const py = vx
      vx += px * w
      vy += py * w
    }
    const fx = (vx * force) / nOver
    const fy = (vy * force) / nOver
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n
      this.fluid.splat(ax + (bx - ax) * t, ay + (by - ay) * t, fx, fy, wDye, radius)
    }
  }

  dispose() {
    this.stop()
    this.textures.forEach((t) => t.dispose())
    this.wireRT.dispose()
    this.fluid.dispose()
    this.portrait.dispose()
    this.renderer.dispose()
  }
}
