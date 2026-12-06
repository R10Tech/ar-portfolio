import { useLayoutEffect, useRef, useState } from 'react'
import { ContourCanvas } from './ContourCanvas'
import { CONTOUR_DEFAULTS } from './gl/background'
import { links } from './data'
import { Link } from './router'
import { font } from './theme'

const NAVY = '#07122b'
const LIGHT = '#9fd0ff'
const BLUE = '#1f4bd8'
const TOPO = { ...CONTOUR_DEFAULTS, opacity: 0.4, lineWidth: 1, lineColor: [159, 208, 255] as [number, number, number], levelColors: [[38, 84, 190], [159, 208, 255], [70, 130, 230]] as [number, number, number][] }
const LOGOS = ['/assets/logo-kinetiq.webp', '/assets/logo-shad.webp', '/assets/logo-altus.webp']
const PAPER_RGB: [number, number, number] = [7, 18, 43] // stable reference: ContourCanvas re-creates its GL context when props change
const TAB = 22 // how far the centre tab rises above/below the body

// outline of the card: rounded body with a raised tab (concave fillets, rounded corners) top and bottom centre
function notchPath(W: number, H: number) {
  const r = 28,
    f = 14,
    c = 10,
    T = TAB
  const a = Math.min(130, W * 0.2)
  const cx = W / 2
  return [
    `M${r} ${T}H${cx - a - f}A${f} ${f} 0 0 0 ${cx - a} ${T - f}V${c}A${c} ${c} 0 0 1 ${cx - a + c} 0H${cx + a - c}A${c} ${c} 0 0 1 ${cx + a} ${c}V${T - f}A${f} ${f} 0 0 0 ${cx + a + f} ${T}H${W - r}`,
    `A${r} ${r} 0 0 1 ${W} ${T + r}V${H - T - r}A${r} ${r} 0 0 1 ${W - r} ${H - T}`,
    `H${cx + a + f}A${f} ${f} 0 0 0 ${cx + a} ${H - T + f}V${H - c}A${c} ${c} 0 0 1 ${cx + a - c} ${H}H${cx - a + c}A${c} ${c} 0 0 1 ${cx - a} ${H - c}V${H - T + f}A${f} ${f} 0 0 0 ${cx - a - f} ${H - T}H${r}`,
    `A${r} ${r} 0 0 1 0 ${H - T - r}V${T + r}A${r} ${r} 0 0 1 ${r} ${T}Z`,
  ].join('')
}

const css = `
.ft{position:relative;color:#eaf4ff;font-family:${font};text-align:center;padding:${TAB + 54}px clamp(20px,4vw,56px) ${TAB + 44}px;background:${NAVY}}
.ft .mq{position:relative;overflow:hidden;margin:0 -8px 44px;mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}
.ft .mq div{display:flex;width:max-content;animation:ftmq 26s linear infinite}
.ft .mq img{height:40px;width:auto;margin:0 clamp(28px,5vw,64px);opacity:.92;flex:none}
@keyframes ftmq{to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.ft .mq div{animation:none}}
.ft .cols{display:flex;justify-content:center;gap:clamp(36px,8vw,120px);flex-wrap:wrap;margin-bottom:44px}
.ft .h{font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:600;opacity:.55;margin-bottom:14px}
.ft a.l{display:block;color:inherit;text-decoration:none;font-weight:800;text-transform:uppercase;letter-spacing:-0.02em;font-size:clamp(24px,3.4vw,40px);line-height:1.1;transition:color 200ms}
.ft a.l:hover{color:${LIGHT}}
.ft .cta{display:inline-flex;align-items:center;gap:12px;background:${BLUE};color:#fff;text-decoration:none;font-weight:800;text-transform:uppercase;letter-spacing:-0.01em;font-size:clamp(16px,2vw,20px);padding:18px 28px;border-radius:14px;transition:transform 300ms cubic-bezier(.2,.7,.2,1),background 200ms}
.ft .cta:hover{transform:translateY(-3px);background:#2a5ef0}
`

export function Footer() {
  const ref = useRef<HTMLDivElement>(null)
  const [clip, setClip] = useState('')
  useLayoutEffect(() => {
    const el = ref.current!
    const set = () => setClip(`path('${notchPath(el.offsetWidth, el.offsetHeight)}')`)
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const reel = [...LOGOS, ...LOGOS, ...LOGOS, ...LOGOS]
  return (
    <div ref={ref} className="ft" style={{ clipPath: clip || undefined }}>
      <style>{css}</style>
      <ContourCanvas config={TOPO} paper={PAPER_RGB} />
      <div style={{ position: 'relative' }}>
        <div className="mq" aria-hidden>
          <div>
            {[...reel, ...reel].map((s, i) => (
              <img key={i} src={s} alt="" />
            ))}
          </div>
        </div>
        <div className="cols">
          <div>
            <div className="h">Pages</div>
            <Link to="/" className="l">Home</Link>
            <Link to="/work" className="l">Work</Link>
            <Link to="/about" className="l">About</Link>
            <Link to="/contact" className="l">Contact</Link>
          </div>
          <div>
            <div className="h">Find me on</div>
            <a className="l" href={links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            {links.products.map(([name, href]) => (
              <a key={name} className="l" href={href} target="_blank" rel="noreferrer">{name.startsWith('kinetiq') ? 'Kinetiq' : name.split('.')[0]}</a>
            ))}
          </div>
        </div>
        <a className="cta" href={`mailto:${links.email}`}>
          Business enquiries <span aria-hidden>↗</span>
        </a>
      </div>
    </div>
  )
}
