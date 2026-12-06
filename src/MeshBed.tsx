import { useEffect, useRef } from 'react'

// Luka's bed: a padded rectangular bed (cushion + back and side bolsters) drawn as a light-grey wireframe in the same
// language as the helmet mesh. The cushion top is a height field that sinks where his silhouette lies, so he looks like
// he is settling in. Hidden lines are removed (surfaces are filled with the page colour) and the lines carry a soft
// left-to-right opacity wipe: once on entering the screen, then a faint sweep that repeats.
const PAPER = 0xf4f1ec
const LINE = [0.66, 0.65, 0.62] as const
const DOG = '/assets/luka-lounge.webp'

const W = 4.6 // bed width (x)
const D = 2.5 // bed depth (z)
const R = 0.36 // bolster radius
const PAD = 0.2 // cushion thickness
const DOG_W = 2.5 // dog width in bed units
const Z_BOTTOM = 0.85 // z of the dog's front paws
const DENT = 0.15

type V3 = [number, number, number]
interface Grid {
  nI: number
  nJ: number
  p: (i: number, j: number) => V3
  closedJ?: boolean
  stepI?: number
  stepJ?: number
}

function addGrid(g: Grid, L: number[], Vt: number[], I: number[]) {
  const base = Vt.length / 3
  for (let i = 0; i < g.nI; i++) for (let j = 0; j < g.nJ; j++) Vt.push(...g.p(i, j))
  const id = (i: number, j: number) => base + i * g.nJ + j
  const jm = g.closedJ ? g.nJ : g.nJ - 1
  for (let i = 0; i < g.nI - 1; i++)
    for (let j = 0; j < jm; j++) {
      const j2 = (j + 1) % g.nJ
      I.push(id(i, j), id(i + 1, j), id(i + 1, j2), id(i, j), id(i + 1, j2), id(i, j2))
    }
  const si = g.stepI ?? 1
  const sj = g.stepJ ?? 1
  for (let i = 0; i < g.nI; i += si)
    for (let j = 0; j < jm; j++) L.push(...g.p(i, j), ...g.p(i, (j + 1) % g.nJ))
  for (let j = 0; j < (g.closedJ ? g.nJ : g.nJ); j += sj)
    for (let i = 0; i < g.nI - 1; i++) L.push(...g.p(i, j), ...g.p(i + 1, j))
}

// capsule-shaped bolster along an axis ('x' or 'z'), resting on the floor
function bolster(axis: 'x' | 'z', cx: number, cz: number, half: number): Grid {
  const nI = 40
  const nJ = 14
  return {
    nI,
    nJ,
    closedJ: true,
    stepI: 2,
    p: (i, j) => {
      const s = (i / (nI - 1)) * 2 - 1 // -1..1
      const a = s * half
      const e = Math.abs(a) - (half - R)
      const rho = e > 0 ? Math.sqrt(Math.max(0, R * R - e * e)) : R
      const v = (j / nJ) * Math.PI * 2
      const up = R + Math.cos(v) * rho
      const side = Math.sin(v) * rho
      return axis === 'x' ? [cx + a, up, cz + side] : [cx + side, up, cz + a]
    },
  }
}

async function dentField(nx: number, nz: number, xs: (j: number) => number, zs: (i: number) => number) {
  const img = new Image()
  img.src = DOG
  await img.decode().catch(() => {})
  const w = 150
  const h = Math.round((w * (img.naturalHeight || 905)) / (img.naturalWidth || 750))
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const x = c.getContext('2d')!
  x.drawImage(img, 0, 0, w, h)
  const a = x.getImageData(0, 0, w, h).data
  const foot = 0.55 // lower part of the dog is what rests on the bed
  const field: number[] = []
  for (let i = 0; i <= nz; i++) {
    for (let j = 0; j <= nx; j++) {
      const u = xs(j) / DOG_W + 0.5
      const v = (Z_BOTTOM - zs(i)) / 1.5
      let m = 0
      if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
        const px = Math.min(w - 1, Math.floor(u * w))
        const py = Math.min(h - 1, Math.floor(h - 1 - v * foot * h))
        m = a[(py * w + px) * 4 + 3] / 255
      }
      field.push(m)
    }
  }
  for (let pass = 0; pass < 4; pass++) {
    const src = field.slice()
    for (let i = 0; i <= nz; i++)
      for (let j = 0; j <= nx; j++) {
        let sum = 0
        let n = 0
        for (let di = -1; di <= 1; di++)
          for (let dj = -1; dj <= 1; dj++) {
            const ii = i + di
            const jj = j + dj
            if (ii < 0 || jj < 0 || ii > nz || jj > nx) continue
            sum += src[ii * (nx + 1) + jj]
            n++
          }
        field[i * (nx + 1) + j] = sum / n
      }
  }
  return field
}

export function MeshBed({ style }: { style?: React.CSSProperties }) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const dog = useRef<HTMLImageElement>(null)

  useEffect(() => {
    let dead = false
    let raf = 0
    let cleanup = () => {}
    ;(async () => {
      const THREE = await import('three')
      if (dead) return
      const el = wrap.current!
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      // cushion height field
      const nx = 60
      const nz = 24
      const x0 = -W / 2 + R
      const x1 = W / 2 - R
      const z0 = -D / 2 + R
      const z1 = D / 2
      const xs = (j: number) => x0 + ((x1 - x0) * j) / nx
      const zs = (i: number) => z0 + ((z1 - z0) * i) / nz
      const dent = await dentField(nx, nz, xs, zs)
      if (dead) return
      const hAt = (i: number, j: number) => {
        const fx = (xs(j) - x0) / (x1 - x0)
        const fz = (zs(i) - z0) / (z1 - z0)
        const edge = Math.min(fx, 1 - fx, fz * 1.3, 1) // soft pillow shoulders toward the bolsters
        const pillow = PAD + 0.07 * Math.min(1, edge * 5)
        return pillow - DENT * dent[i * (nx + 1) + j]
      }

      const L: number[] = []
      const Vt: number[] = []
      const I: number[] = []
      addGrid({ nI: nz + 1, nJ: nx + 1, p: (i, j) => [xs(j), hAt(i, j), zs(i)], stepI: 1, stepJ: 1 }, L, Vt, I)
      // front lip of the cushion
      addGrid(
        { nI: 5, nJ: nx + 1, stepI: 4, stepJ: 4, p: (i, j) => [xs(j), hAt(nz, j) * (1 - i / 4), z1 + Math.sin((i / 4) * Math.PI * 0.5) * 0.0 + (i / 4) * 0.0] },
        L,
        Vt,
        I,
      )
      addGrid(bolster('x', 0, -D / 2 + R, W / 2), L, Vt, I)
      addGrid(bolster('z', -W / 2 + R, 0, D / 2), L, Vt, I)
      addGrid(bolster('z', W / 2 - R, 0, D / 2), L, Vt, I)

      const renderer = new THREE.WebGLRenderer({ canvas: canvas.current!, alpha: true, antialias: true })
      renderer.setClearColor(0x000000, 0)
      const scene = new THREE.Scene()
      const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 50)
      cam.position.set(0, 2.7, 7.5)
      cam.lookAt(0, 0.0, 0.15)

      const fillGeo = new THREE.BufferGeometry()
      fillGeo.setAttribute('position', new THREE.Float32BufferAttribute(Vt, 3))
      fillGeo.setIndex(I)
      scene.add(new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({ color: PAPER, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 1.5 })))

      const lineGeo = new THREE.BufferGeometry()
      lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(L, 3))
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uReveal: { value: reduce ? 1 : 0 }, uColor: { value: new THREE.Vector3(...LINE) } },
        vertexShader: 'varying float vX; void main(){ vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p; vX = p.x / p.w * 0.5 + 0.5; }',
        fragmentShader: `uniform float uTime; uniform float uReveal; uniform vec3 uColor; varying float vX;
void main(){
  float front = uReveal * 1.5 - 0.25;
  float a = smoothstep(front, front - 0.25, vX);
  float c = fract(uTime / 7.0) * 1.7 - 0.35;
  float sweep = exp(-pow((vX - c) / 0.12, 2.0));
  gl_FragColor = vec4(uColor, a * (0.62 + 0.38 * sweep));
}`,
      })
      scene.add(new THREE.LineSegments(lineGeo, mat))

      const place = () => {
        const w = el.clientWidth
        const h = el.clientHeight
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        renderer.setPixelRatio(dpr)
        renderer.setSize(w, h, false)
        cam.aspect = w / h
        cam.updateProjectionMatrix()
        // seat the dog: bottom-centre of the image on the cushion, width = DOG_W projected at that depth
        const pr = (x: number, y: number, z: number) => {
          const v = new THREE.Vector3(x, y, z).project(cam)
          return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h }
        }
        const c = pr(0, PAD - DENT * 0.6, Z_BOTTOM)
        const l = pr(-DOG_W / 2, PAD, Z_BOTTOM)
        const r = pr(DOG_W / 2, PAD, Z_BOTTOM)
        const d = dog.current!
        d.style.width = `${r.x - l.x}px`
        d.style.left = `${c.x}px`
        d.style.bottom = `${h - c.y}px`
        d.style.opacity = '1'
      }
      place()
      const ro = new ResizeObserver(() => {
        place()
        draw()
      })
      ro.observe(el)

      let t0 = performance.now()
      let reveal0 = -1
      let visible = false
      const draw = () => {
        mat.uniforms.uTime.value = reduce ? 0 : (performance.now() - t0) / 1000
        if (!reduce && visible) {
          if (reveal0 < 0) reveal0 = performance.now()
          mat.uniforms.uReveal.value = Math.min(1, (performance.now() - reveal0) / 1900)
        }
        renderer.render(scene, cam)
      }
      const loop = () => {
        draw()
        raf = requestAnimationFrame(loop)
      }
      const io = new IntersectionObserver(([en]) => {
        visible = en.isIntersecting
        cancelAnimationFrame(raf)
        if (visible && !reduce) loop()
        else draw()
      })
      io.observe(el)
      draw()

      cleanup = () => {
        cancelAnimationFrame(raf)
        ro.disconnect()
        io.disconnect()
        fillGeo.dispose()
        lineGeo.dispose()
        mat.dispose()
        renderer.dispose()
      }
    })()
    return () => {
      dead = true
      cleanup()
    }
  }, [])

  return (
    <div ref={wrap} style={{ position: 'relative', width: 'clamp(300px,58vw,620px)', aspectRatio: '1.55 / 1', ...style }}>
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
      <img
        ref={dog}
        src={DOG}
        alt="Luka, the husky"
        style={{ position: 'absolute', transform: 'translateX(-50%)', height: 'auto', display: 'block', opacity: 0, transition: 'opacity 400ms ease' }}
      />
    </div>
  )
}
