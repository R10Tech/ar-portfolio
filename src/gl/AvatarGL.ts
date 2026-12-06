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

export interface AvatarOptions {
  canvas: HTMLCanvasElement
  base: string // folder with portrait.webp (RGBA), depth.webp, helmet.glb
  imgAspect: number // portrait width / height
  reduceMotion: boolean
  mobile: boolean
}

const TRAIL = 20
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
  private prev = new Vector2(0, 0)
  private energy = 0
  private lastPointer = -1e9
  private trailClock = 0
  private trail: Vector3[] = Array.from({ length: TRAIL }, () => new Vector3(0.5, 0.5, 0))
  private size = new Vector2(1, 1)

  // wireframe helmet (triangulated mesh) drawn to its own target, composited by the portrait shader
  private wireScene = new Scene()
  private wireCam = new OrthographicCamera(-0.5, 0.5, 0.5, -0.5, -5, 5)
  private wireRig = new Group()
  private wireRT = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 })
  private wireOn = false
  private wireBase = new Vector3(1, 1, 1) // mesh size before fitting
  private reveal = 1 // 0..1 reveal strength (touch: fades after the finger lifts)
  private touching = false
  // idle "brush strokes": scripted sweeps across the helmet while nobody is using the cursor
  private helmetUV = { cx: 0.5, cy: 0.5, hw: 0.2, hh: 0.3, a: 1 }
  private stroke: { kind: 'sweep' | 'bloom'; t0: number; dur: number; x0: number; y0: number; x1: number; y1: number; cx: number; cy: number; size: number } | null = null
  private nextStroke = 0
  private dirSign = 1
  private idle = false
  private lastMoveAt = -1e9
  private shape = new Vector4(0, 1, 0, 1) // seed, stretch, rotation, size
  private amp = 0.25 // lobe amplitude (0 = perfectly round, used by idle strokes)
  private introT = 0
  private introDone = false
  private zoom = 1

  private constructor(private opts: AvatarOptions, tex: Texture<any>[], wire: Object3D | null) {
    if (opts.mobile) this.reveal = 0
    this.textures = tex
    this.renderer = new WebGLRenderer({
      canvas: opts.canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    })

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

  // every new gesture rolls a new blob: lobes, stretch, rotation and size are random
  private newGesture() {
    const r = Math.random
    this.shape.set(r() * 6.28, 1 + r() * 0.45, r() * 3.14, 0.8 + r() * 0.55)
    this.amp = 0.16 + r() * 0.24
  }

  setPointer(x: number, y: number) {
    this.target.set(x, y)
    if (!this.introDone) return
    const now = performance.now()
    if (now - this.lastMoveAt > 450) this.newGesture()
    this.lastMoveAt = now
    this.lastPointer = now
  }

  resize(cssW: number, cssH: number) {
    const cap = this.opts.mobile ? 1.5 : 2
    const dpr = Math.min(window.devicePixelRatio || 1, cap, Math.sqrt(2.6e6 / Math.max(1, cssW * cssH)))
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(cssW, cssH, false)
    this.renderer.getDrawingBufferSize(this.size)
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
  }

  start() {
    if (this.running) return
    if (this.opts.reduceMotion && !this.introDone) this.introDone = true
    this.running = true
    this.last = performance.now()
    if (!this.nextStroke) this.nextStroke = this.last + 1500
    const tick = (now: number) => {
      if (!this.running) return
      this.raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - this.last) / 1000)
      this.last = now
      this.step(dt, now)
      if (this.wireOn) {
        this.renderer.setRenderTarget(this.wireRT)
        this.renderer.setClearColor(0x000000, 0)
        this.renderer.clear()
        this.renderer.render(this.wireScene, this.wireCam)
        this.renderer.setRenderTarget(null)
      }
      this.renderer.render(this.scene, this.camera)
    }
    this.raf = requestAnimationFrame(tick)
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
      this.reveal = 0
      this.energy = 0
      this.target.set(0, 0)
      this.pos.set(smooth(this.pos.x, 0, dt, 5), smooth(this.pos.y, 0, dt, 5))
      u0.uTime.value = this.t
      ;(u0.uMouse.value as Vector2).copy(this.pos)
      u0.uRadius.value = Math.max(r, 1e-3)
      ;(u0.uShape.value as Vector4).set(1.3, 1.12, 0.4, 1)
      u0.uAmp.value = 0.28
      if (T > 2.9) {
        this.introDone = true
        this.reveal = 0
        this.stroke = null
        this.nextStroke = now + 1500
        this.lastPointer = now - 1800
        this.trail.forEach((p) => p.set(h.cx, h.cy, 0))
        this.prev.copy(this.pos)
      }
      return
    }
    // idle: random brush moves over the helmet: clean sweeps at any angle / size, and lobed blooms that swell and pop
    this.idle = now - this.lastPointer > 1800
    let k = 5.5
    if (this.idle) {
      const h = this.helmetUV
      const r = Math.random
      if (!this.stroke && now > this.nextStroke) {
        // guardrails: every stroke is a clean pass from one side of the helmet to the other (alternating direction),
        // at a gentle angle, with a steady size and pace. The brush is snapped to the start point off-helmet,
        // so it never travels in from wherever the last stroke ended.
        const size = 1.1 + r() * 0.3
        if (r() < 0.12) {
          // occasional bloom, always on the helmet shell above the face, with a modest size
          const px = h.cx + (r() * 2 - 1) * h.hw * 0.35
          const py = h.cy + h.hh * (0.1 + r() * 0.35)
          this.shape.set(r() * 6.28, 1 + r() * 0.3, r() * 3.14, 1)
          this.amp = 0.2 + r() * 0.15
          this.stroke = { kind: 'bloom', t0: now, dur: 1100 + r() * 400, x0: px, y0: py, x1: px, y1: py, cx: px, cy: py, size: size * 0.9 }
          this.pos.set(px * 2 - 1, py * 2 - 1)
        } else {
          this.dirSign = -this.dirSign
          const tilt = (r() * 2 - 1) * 0.5 // radians off horizontal (about +/-28 deg)
          const dx = Math.cos(tilt) * this.dirSign
          const dy = Math.sin(tilt)
          const L = h.hw + 0.14 // start and end just outside the helmet
          const px = h.cx
          const py = h.cy + h.hh * (-0.15 + r() * 0.75) // sweep the whole shell, stay above the chin line
          const lx = dx * L
          const ly = (dy * L) / h.a
          const bend = (r() * 2 - 1) * 0.05
          this.shape.set(0, 1, 0, size * 0.85)
          this.amp = 0
          this.stroke = {
            kind: 'sweep',
            t0: now,
            dur: 1000 + r() * 300,
            x0: px - lx,
            y0: py - ly,
            x1: px + lx,
            y1: py + ly,
            cx: px - dy * bend,
            cy: py + (dx * bend) / h.a,
            size: size * 0.85,
          }
          this.pos.set(this.stroke.x0 * 2 - 1, this.stroke.y0 * 2 - 1)
        }
        this.target.copy(this.pos)
        this.prev.copy(this.pos)
        this.trail.forEach((q) => q.set(this.pos.x * 0.5 + 0.5, this.pos.y * 0.5 + 0.5, 0))
        this.reveal = 0
      }
      const st = this.stroke
      if (st) {
        const u = Math.min(1, (now - st.t0) / st.dur)
        if (st.kind === 'bloom') {
          const env = Math.pow(Math.sin(Math.PI * u), 0.75)
          this.shape.w = st.size * env
          this.target.set(st.x0 * 2 - 1, st.y0 * 2 - 1)
        } else {
          const e = u * u * (3 - 2 * u)
          const x = (1 - e) * (1 - e) * st.x0 + 2 * (1 - e) * e * st.cx + e * e * st.x1
          const y = (1 - e) * (1 - e) * st.y0 + 2 * (1 - e) * e * st.cy + e * e * st.y1
          this.target.set(x * 2 - 1, y * 2 - 1)
          k = 16
        }
        if (u >= 1) {
          this.stroke = null
          this.nextStroke = now + 250 + Math.random() * 700
        }
      }
    } else {
      this.stroke = null
      this.nextStroke = now + 700
    }
    this.pos.set(smooth(this.pos.x, this.target.x, dt, k), smooth(this.pos.y, this.target.y, dt, k))
    const u = this.portrait.uniforms
    u.uTime.value = this.t
    ;(u.uMouse.value as Vector2).copy(this.pos)

    // reveal: blob radius swells with cursor speed; trail is a short history of cursor positions
    const speed = this.pos.distanceTo(this.prev) / Math.max(dt, 1e-3)
    this.prev.copy(this.pos)
    const brushDown = this.opts.mobile ? this.touching || (this.idle && !!this.stroke) : !this.idle || !!this.stroke
    this.reveal = smooth(this.reveal, brushDown ? 1 : 0, dt, brushDown ? 14 : this.opts.mobile ? 1.6 : 6)
    this.energy = smooth(this.energy, Math.min(speed * 0.25, 1), dt, 3)
    u.uRadius.value = 0.2 + 0.1 * this.energy
    ;(u.uShape.value as Vector4).copy(this.shape)
    u.uAmp.value = this.amp
    this.trailClock += dt
    if (this.trailClock > 0.025) {
      this.trailClock = 0
      const head = this.trail.pop()!
      head.set(this.pos.x * 0.5 + 0.5, this.pos.y * 0.5 + 0.5, 1)
      this.trail.unshift(head)
      this.trail.forEach((p, i) => (p.z = Math.pow(1 - i / TRAIL, 0.8) * this.reveal))
    }
  }

  dispose() {
    this.stop()
    this.textures.forEach((t) => t.dispose())
    this.wireRT.dispose()
    this.portrait.dispose()
    this.renderer.dispose()
  }
}
