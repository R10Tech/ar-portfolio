import { useState } from 'react'
import { ContourCanvas } from '../ContourCanvas'
import { CONTOUR_DEFAULTS } from '../gl/background'
import { projects } from '../data'

const logos: Record<string, string> = {
  Altus: '/assets/logo-altus.webp',
  'Kinetiq Science': '/assets/logo-kinetiq.webp',
  Shad: '/assets/logo-shad.webp',
}
const order = ['Shad', 'Altus', 'Kinetiq Science']
const BLUE = '#6fa8ff'
// dense, crisp survey-map contours: every level thin, every fourth one brighter
const LEVELS = Array.from({ length: 40 }, (_, i) => -2.4 + i * 0.12)
const TOPO = {
  ...CONTOUR_DEFAULTS,
  speed: 0.5,
  scale: 0.5,
  deformation: 1.9,
  opacity: 0.26,
  lineWidth: 0.9,
  lineColor: [244, 241, 236] as [number, number, number],
  levels: LEVELS,
  levelColors: LEVELS.map((_, i) => (i % 4 === 0 ? [244, 241, 236] : [150, 150, 146])) as [number, number, number][],
}
const PAPER_DARK: [number, number, number] = [16, 16, 16]
const INKW = '#f4f1ec'

const css = `
.wk{min-height:100vh;background:#101010;position:relative;isolation:isolate;color:${INKW};font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;padding:clamp(96px,12vw,140px) clamp(20px,4vw,64px) 90px;animation:pageIn 380ms ease both}
.wk .in{max-width:1240px;margin:0 auto;position:relative;z-index:1}
.wk .k{font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:500;opacity:.6}
.wk h1{font-size:clamp(52px,10vw,150px);line-height:.88;letter-spacing:-0.05em;font-weight:700;margin:14px 0 clamp(36px,6vw,72px)}
.wk h1 i{font-style:normal;color:${BLUE}}
.wk .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(12px,1.6vw,22px)}
.wk .card{position:relative;text-align:left;color:inherit;font:inherit;cursor:pointer;border:1px solid rgba(244,241,236,.16);background:rgba(16,16,16,.55);backdrop-filter:blur(3px);border-radius:22px;padding:22px 22px 24px;aspect-ratio:4/5;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;transition:transform 500ms cubic-bezier(.2,.7,.2,1),border-color 300ms,background 300ms}
.wk .card:hover,.wk .card[aria-expanded=true]{transform:translateY(-6px);border-color:${BLUE};background:rgba(18,32,70,.55)}
.wk .card .lg{flex:1;display:flex;align-items:center;justify-content:center;min-height:0}
.wk .card .lg img{max-width:72%;max-height:70%;object-fit:contain;transition:transform 700ms cubic-bezier(.2,.7,.2,1)}
.wk .card:hover .lg img{transform:scale(1.08) rotate(-3deg)}
.wk .card .nm{font-size:clamp(22px,2.4vw,34px);font-weight:700;letter-spacing:-0.03em;line-height:1}
.wk .card .hk{font-size:14px;line-height:1.3;opacity:.7;margin-top:6px}
.wk .card .pl{position:absolute;top:18px;right:18px;width:26px;height:26px;border-radius:99px;border:1.5px solid currentColor;display:grid;place-items:center;transition:transform 400ms,background 300ms,color 300ms}
.wk .card:hover .pl{background:${BLUE};color:#101010;border-color:${BLUE}}
.wk .card[aria-expanded=true] .pl{transform:rotate(45deg)}
.wk .panel{display:grid;grid-template-rows:0fr;transition:grid-template-rows 600ms cubic-bezier(.2,.7,.2,1)}
.wk .panel.on{grid-template-rows:1fr}
.wk .panel>div{overflow:hidden;min-height:0}
.wk .pin{margin-top:clamp(14px,1.6vw,22px);border:1px solid rgba(244,241,236,.16);border-radius:22px;padding:clamp(22px,3vw,44px);background:rgba(16,16,16,.6);backdrop-filter:blur(3px);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:clamp(20px,4vw,64px)}
.wk .st{display:flex;flex-wrap:wrap;gap:16px 40px;margin-top:24px}
.wk .st b{display:block;font-size:26px;letter-spacing:-0.02em}
.wk .st span{font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.6}
.wk .tag{border:1px solid rgba(244,241,236,.25);border-radius:99px;padding:5px 12px;font-size:13px}
.wk a.go{color:${INKW};text-decoration:none;border-bottom:1px solid ${BLUE};font-weight:600;font-size:14px;padding-bottom:2px}
.wk a.go:hover{color:${BLUE}}
.wk .wide{margin-top:clamp(12px,1.6vw,22px);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:clamp(16px,3vw,48px);align-items:center;border:1px solid rgba(244,241,236,.16);border-radius:22px;padding:22px;background:rgba(16,16,16,.55)}
.wk .wide img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:14px;filter:grayscale(1) contrast(1.05);max-height:340px}
@media (max-width:860px){.wk .grid{grid-template-columns:1fr}.wk .card{aspect-ratio:auto;min-height:220px;flex-direction:row;align-items:center;gap:16px}.wk .card .lg{flex:0 0 90px}.wk .card .lg img{max-width:100%}.wk .pin,.wk .wide{grid-template-columns:1fr}.wk .wide img{max-height:260px}}
`

export function Work() {
  const [sel, setSel] = useState<string | null>(null)
  const list = order.map((n) => projects.find((p) => p.name === n)!)
  const cur = projects.find((p) => p.name === sel)
  return (
    <main className="wk">
      <style>{css}</style>
      <ContourCanvas config={TOPO} paper={PAPER_DARK} style={{ position: 'fixed' }} />
      <div className="in">
        <div className="k">Work</div>
        <h1>
          Things I built<i>.</i>
        </h1>
        <div className="grid">
          {list.map((p) => (
            <button key={p.name} type="button" className="card" aria-expanded={sel === p.name} onClick={() => setSel(sel === p.name ? null : p.name)}>
              <span className="pl">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M6 1v10M1 6h10" />
                </svg>
              </span>
              <span className="lg">
                <img src={logos[p.name]} alt="" />
              </span>
              <span>
                <span className="nm" style={{ display: 'block' }}>{p.name}</span>
                <span className="hk" style={{ display: 'block' }}>{p.hook}</span>
              </span>
            </button>
          ))}
        </div>
        <div className={`panel${cur ? ' on' : ''}`} aria-live="polite">
          <div>
            {cur && (
              <div className="pin" key={cur.name}>
                <div>
                  <div className="k">{cur.when}</div>
                  <div style={{ fontSize: 'clamp(30px,4vw,56px)', fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1, margin: '12px 0 10px' }}>{cur.name}</div>
                  <div className="k" style={{ color: BLUE, opacity: 1 }}>{cur.role}</div>
                </div>
                <div>
                  <p style={{ fontSize: 18, lineHeight: 1.55, margin: 0 }}>{cur.text}</p>
                  <div className="st">
                    {cur.stats.map(([v, l]) => (
                      <div key={l}>
                        <b>{v}</b>
                        <span>{l}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '24px 0' }}>
                    {cur.stack.map((t) => (
                      <span key={t} className="tag">{t}</span>
                    ))}
                  </div>
                  <a className="go" href={cur.href} target="_blank" rel="noreferrer">
                    Visit {cur.host} ↗
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="wide">
          <img src="/assets/capstone-portrait.png" alt="N-ICE Kart" />
          <div>
            <div className="k">Capstone · Texas A&amp;M · 2022 – 2023</div>
            <div style={{ fontSize: 'clamp(30px,4vw,56px)', fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1, margin: '12px 0 10px' }}>N-ICE Kart</div>
            <p style={{ fontSize: 17, lineHeight: 1.5, opacity: 0.8, margin: 0, maxWidth: 560 }}>
              An electric go-kart, designed and welded by hand. Full SolidWorks CAD, MIG-welded chassis verified at 600+ lb, and a Raspberry Pi streaming sensor data over I2C to an operator LCD.
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
