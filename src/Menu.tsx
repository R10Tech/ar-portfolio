import { useEffect, useRef, useState } from 'react'
import { CONTOUR_DEFAULTS, contourGLSL } from './gl/background'
import { links } from './data'
import { Link, usePath } from './router'
import { font } from './theme'

const NAVY = '#07122b'
const LIGHT = '#9fd0ff'

// contour backdrop in two blues (own tiny GL context; only alive while the menu is open)
function Topo() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    const gl = c.getContext('webgl2')
    if (!gl) return
    const vs = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
    const fs = `#version 300 es
precision highp float;uniform vec2 r;uniform float uTime;uniform float uDpr;out vec4 o;
const vec3 PAPER=vec3(.027,.071,.169);
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
${contourGLSL({ ...CONTOUR_DEFAULTS, opacity: 0.55, lineWidth: 1, lineColor: [159, 208, 255], levelColors: [[38, 84, 190], [159, 208, 255], [70, 130, 230]] })}
void main(){o=vec4(topo(gl_FragCoord.xy/r,r.x/r.y),1.);}`
    const sh = (t: number, s: string) => {
      const o = gl.createShader(t)!
      gl.shaderSource(o, s)
      gl.compileShader(o)
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o), s)
      return o
    }
    const pr = gl.createProgram()!
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs))
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs))
    gl.linkProgram(pr)
    gl.useProgram(pr)
    const b = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(pr, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const ur = gl.getUniformLocation(pr, 'r')
    const ut = gl.getUniformLocation(pr, 'uTime')
    const ud = gl.getUniformLocation(pr, 'uDpr')
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      c.width = Math.floor(c.clientWidth * dpr)
      c.height = Math.floor(c.clientHeight * dpr)
      gl.viewport(0, 0, c.width, c.height)
    }
    fit()
    window.addEventListener('resize', fit)
    let raf = 0
    const t0 = performance.now()
    const tick = () => {
      gl.uniform2f(ur, c.width, c.height)
      gl.uniform1f(ut, (performance.now() - t0) / 1000 + 12)
      gl.uniform1f(ud, c.width / Math.max(1, c.clientWidth))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', fit)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [])
  return <canvas ref={ref} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
}

const pics = [
  { src: '/assets/menu-gym.webp', alt: 'Andrei at the gym', pos: '50% 38%' },
  { src: '/assets/racing-portrait.jpg', alt: 'Andrei at the kart track', pos: 'center' },
  { src: '/assets/menu-porsche.webp', alt: 'Porsche GT4 race car', pos: '35% 50%' },
  { src: '/assets/capstone-portrait.png', alt: 'N-ICE Kart', pos: 'center' },
]

const items = [
  ['/', 'Home'],
  ['/work', 'Work'],
  ['/about', 'About'],
  ['/contact', 'Contact'],
] as const

const css = `
.mn{position:fixed;inset:0;z-index:9;overflow:hidden;background:${NAVY};color:#eaf4ff;font-family:${font};clip-path:circle(0px at calc(100% - 52px) 46px);transition:clip-path 720ms cubic-bezier(.7,0,.2,1)}
.mn.on{clip-path:circle(150% at calc(100% - 52px) 46px)}
.mn .it{opacity:0;transform:translateY(22px);transition:opacity 500ms ease,transform 600ms cubic-bezier(.2,.7,.2,1)}
.mn.on .it{opacity:1;transform:none;transition-delay:calc(260ms + var(--i)*70ms)}
.mn .pic{opacity:0;transform:translateY(40px) scale(.97);transition:opacity 600ms ease,transform 800ms cubic-bezier(.2,.7,.2,1)}
.mn.on .pic{opacity:1;transform:none;transition-delay:calc(200ms + var(--i)*90ms)}
.mn a.big{display:inline-block;position:relative;color:inherit;text-decoration:none;font-weight:800;text-transform:uppercase;letter-spacing:-0.035em;line-height:.92;font-size:clamp(46px,8.2vw,124px);transition:color 200ms}
.mn a.big:hover{color:${LIGHT}}
.mn a.big svg{position:absolute;left:-4%;width:108%;top:50%;height:18px;margin-top:-9px;pointer-events:none}
.mn .mi{filter:grayscale(1) contrast(1.05) brightness(.95);transition:filter 500ms ease,transform 700ms cubic-bezier(.2,.7,.2,1)}
.mn .pic:hover .mi{filter:none;transform:scale(1.04)}
.mn .sm{color:inherit;text-decoration:none;font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:600;opacity:.85}
.mn .sm:hover{opacity:1;color:${LIGHT}}
@media (max-width:760px){.mn .col{display:none !important}.mn .nav{align-items:flex-start !important;padding-left:22px !important}}
`

export function Menu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const path = usePath().replace(/\/+$/, '') || '/'
  const [mounted, setMounted] = useState(false)
  const [on, setOn] = useState(false)

  useEffect(() => {
    if (open) {
      setMounted(true)
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true)))
      return () => cancelAnimationFrame(id)
    }
    setOn(false)
    const id = setTimeout(() => setMounted(false), 760)
    return () => clearTimeout(id)
  }, [open])

  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    const prev = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', key)
      document.documentElement.style.overflow = prev
    }
  }, [open, onClose])

  if (!mounted) return null
  return (
    <div className={`mn${on ? ' on' : ''}`} role="dialog" aria-modal="true" aria-label="Menu">
      <style>{css}</style>
      <Topo />
      <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
        <div className="col" style={{ flex: '1 1 52%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'clamp(14px,2vw,34px)', padding: '90px 0 40px' }}>
          {[[0, 1], [2, 3]].map((pair, ci) => (
            <div key={ci} style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(14px,2vw,34px)', marginTop: ci ? '-9vh' : '5vh' }}>
              {pair.map((k) => (
                <div
                  key={k}
                  className="pic"
                  style={{ ['--i' as string]: k, width: 'clamp(150px,19vw,300px)', aspectRatio: '3 / 4', overflow: 'hidden', background: '#0f2352' }}
                >
                  <img
                    className="mi"
                    src={pics[k].src}
                    alt={pics[k].alt}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: pics[k].pos, display: 'block' }}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="nav" style={{ flex: '1 1 48%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '90px 24px 40px', textAlign: 'center' }}>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(6px,1.2vw,16px)', alignItems: 'inherit' }}>
            {items.map(([to, name], i) => (
              <div key={to} className="it" style={{ ['--i' as string]: i }}>
                <Link to={to} className="big" onClick={onClose} aria-current={path === to ? 'page' : undefined}>
                  {name}
                  {path === to && (
                    <svg viewBox="0 0 100 18" style={{ height: 26, marginTop: -13 }} preserveAspectRatio="none" fill="none" stroke={LIGHT} strokeWidth="3" vectorEffect="non-scaling-stroke">
                      <path d="M0 9 H20 C28 9 30 1 38 1 S48 17 56 17 S66 9 74 9 H100" vectorEffect="non-scaling-stroke" />
                    </svg>
                  )}
                </Link>
              </div>
            ))}
          </nav>
          <div className="it" style={{ ['--i' as string]: 5, marginTop: 'clamp(28px,5vh,56px)', fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 600, opacity: 0.8 }}>
            Systems engineer · Founder · Racing driver
          </div>
          <div className="it" style={{ ['--i' as string]: 6, marginTop: 'clamp(36px,8vh,90px)', display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'inherit' }}>
            <a className="sm" href={`mailto:${links.email}`}>Business enquiries</a>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', justifyContent: 'center' }}>
              <a className="sm" href={links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
              {links.products.map(([name, href]) => (
                <a key={name} className="sm" href={href} target="_blank" rel="noreferrer">{name.split('.')[0]}</a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
