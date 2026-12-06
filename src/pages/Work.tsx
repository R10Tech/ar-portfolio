import { projects } from '../data'
import { RED, label, linkStyle, rule } from '../theme'
import { Page } from './Page'

const grid = { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.3fr)', gap: 'clamp(20px,5vw,80px)' }
const title = { fontSize: 'clamp(34px,4vw,60px)', letterSpacing: '-0.035em', lineHeight: 1, margin: '12px 0 8px', fontWeight: 700 }

export function Work() {
  return (
    <Page kicker="Projects" title="What I’ve built" intro="Live products and the work behind them, from first sketch to users.">
      {projects.map((p) => (
        <article key={p.name} className="stack" style={{ ...rule, padding: '36px 0', ...grid }}>
          <div>
            <img src={p.icon} alt="" width={56} height={56} style={{ borderRadius: 14, display: 'block', marginBottom: 18 }} />
            <div style={label}>{p.when}</div>
            <h2 style={title}>{p.name}</h2>
            <div style={{ ...label, color: RED }}>{p.role}</div>
          </div>
          <div>
            <p style={{ fontSize: 18, lineHeight: 1.5, margin: '0 0 22px' }}>{p.text}</p>
            <a href={p.href} target="_blank" rel="noreferrer" style={{ ...linkStyle, fontSize: 14, fontWeight: 600 }}>
              Visit {p.host} ↗
            </a>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px 40px', marginTop: 26 }}>
              {p.stats.map(([v, l]) => (
                <div key={l}>
                  <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>{v}</div>
                  <div style={label}>{l}</div>
                </div>
              ))}
            </div>
          </div>
        </article>
      ))}
      <article className="stack" style={{ ...rule, padding: '36px 0', ...grid }}>
        <div>
          <img src="/assets/capstone-portrait.png" alt="N-ICE Kart" style={{ width: '100%', maxWidth: 280, borderRadius: 6, display: 'block', marginBottom: 18 }} />
          <div style={label}>Featured build · Aug 2022 – May 2023 · Texas A&amp;M</div>
          <h2 style={title}>N-ICE Kart</h2>
          <div style={{ ...label, color: RED }}>Capstone · Mechanical design &amp; embedded systems</div>
        </div>
        <div>
          <p style={{ fontSize: 18, lineHeight: 1.5, margin: '0 0 22px' }}>
            Led mechanical design of a full electric go-kart: complete SolidWorks CAD, MIG weldment fabrication, and structural verification under a 600+ lb static payload. A Raspberry Pi running embedded Python collected real-time sensor data over I2C and displayed it on an operator LCD.
          </p>
          <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6, fontSize: 15 }}>
            <li>Complete CAD model in SolidWorks; MIG weldment of the chassis frame</li>
            <li>Structural integrity verified at 600+ lb static load</li>
            <li>Signal integrity validated with oscilloscope and DMM</li>
          </ul>
        </div>
      </article>
    </Page>
  )
}
