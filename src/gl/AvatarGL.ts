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
const LUKA_ASPECT = 870 / 1000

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
        uLuka: { value: tex[3] },
        uLukaD: { value: tex[4] },
        uLukaRect: { value: new Vector4(0.4, -0.3, 0.3, 0.34) },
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
    const tex: Texture<any>[] = await Promise.all([load('portrait.webp', true), load('depth.webp', false), load('helmet.webp', true), load('luka-lounge.webp', true), load('luka-depth.webp', false)])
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

  setPointer(x: number, y: number) {
    this.target.set(x, y)
    this.lastPointer = performance.now()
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
    const hy = HEAD_FROM_BOTTOM * zoom - 0.5
    const hh = HELMET_H * zoom
    ;(u.uHelmetSize.value as Vector2).set(hh * HELMET_ASPECT, hh)
    u.uHelmetY.value = hy
    // Luka: bottom-right, smaller on phones
    const lh = Math.min(0.34, a * 0.5)
    const lw = lh * LUKA_ASPECT
    ;(u.uLukaRect.value as Vector4).set(a / 2 - lw / 2 - 0.015, -0.5 + lh / 2 - 0.012, lw, lh)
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
    this.running = true
    this.last = performance.now()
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
    // idle drift when the cursor has been still for a while (also the touch / reduced-motion path)
    if (!this.opts.mobile && now - this.lastPointer > 3000) {
      this.target.set(Math.sin(this.t * 0.35) * 0.35, Math.cos(this.t * 0.27) * 0.2)
    }
    this.pos.set(smooth(this.pos.x, this.target.x, dt, 5.5), smooth(this.pos.y, this.target.y, dt, 5.5))
    const u = this.portrait.uniforms
    u.uTime.value = this.t
    ;(u.uMouse.value as Vector2).copy(this.pos)

    // reveal: blob radius swells with cursor speed; trail is a short history of cursor positions
    const speed = this.pos.distanceTo(this.prev) / Math.max(dt, 1e-3)
    this.prev.copy(this.pos)
    this.reveal = this.opts.mobile ? smooth(this.reveal, this.touching ? 1 : 0, dt, this.touching ? 12 : 1.6) : 1
    this.energy = smooth(this.energy, Math.min(speed * 0.25, 1), dt, 3)
    u.uRadius.value = 0.2 + 0.1 * this.energy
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
