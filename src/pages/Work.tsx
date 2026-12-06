import { More } from '../More'
import { projects } from '../data'
import { RED, label, linkStyle, rule } from '../theme'
import { Page } from './Page'

const grid = { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.3fr)', gap: 'clamp(20px,5vw,80px)' }
const title = { fontSize: 'clamp(34px,4vw,60px)', letterSpacing: '-0.035em', lineHeight: 1, margin: '12px 0 8px', fontWeight: 700 }
const hookStyle = { fontSize: 'clamp(20px,2.2vw,28px)', lineHeight: 1.2, letterSpacing: '-0.02em', margin: '0 0 18px', fontWeight: 600 }

export function Work() {
  return (
    <Page kicker="Work" title="Things I built.">
      {projects.map((p) => (
        <article key={p.name} className="stack" style={{ ...rule, padding: '36px 0', ...grid }}>
          <div>
            <img src={p.icon} alt="" width={56} height={56} style={{ borderRadius: 14, display: 'block', marginBottom: 18 }} />
            <h2 style={title}>{p.name}</h2>
            <div style={{ ...label, color: RED }}>{p.role}</div>
          </div>
          <div>
            <p style={hookStyle}>{p.hook}</p>
            <More>
              <div style={{ ...label }}>{p.when}</div>
              <p style={{ fontSize: 17, lineHeight: 1.55, margin: '10px 0 22px' }}>{p.text}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px 40px' }}>
                {p.stats.map(([v, l]) => (
                  <div key={l}>
                    <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em' }}>{v}</div>
                    <div style={label}>{l}</div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '24px 0' }}>
                {p.stack.map((t) => (
                  <span key={t} style={{ border: '1px solid #cfcac1', borderRadius: 999, padding: '5px 12px', fontSize: 13 }}>{t}</span>
                ))}
              </div>
              <a href={p.href} target="_blank" rel="noreferrer" style={{ ...linkStyle, fontSize: 14, fontWeight: 600 }}>
                Visit {p.host} ↗
              </a>
            </More>
          </div>
        </article>
      ))}
      <article className="stack" style={{ ...rule, padding: '36px 0', ...grid }}>
        <div>
          <img src="/assets/capstone-portrait.png" alt="N-ICE Kart" style={{ width: '100%', maxWidth: 220, borderRadius: 6, display: 'block', marginBottom: 18 }} />
          <h2 style={title}>N-ICE Kart</h2>
          <div style={{ ...label, color: RED }}>Capstone · Texas A&amp;M</div>
        </div>
        <div>
          <p style={hookStyle}>An electric go-kart, designed and welded by hand.</p>
          <More>
            <div style={label}>Aug 2022 – May 2023</div>
            <p style={{ fontSize: 17, lineHeight: 1.55, margin: '10px 0 16px' }}>
              Led mechanical design of a full electric go-kart: complete SolidWorks CAD, MIG weldment fabrication, and structural verification under a 600+ lb static payload. A Raspberry Pi running embedded Python collected real-time sensor data over I2C and displayed it on an operator LCD.
            </p>
            <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6, fontSize: 15 }}>
              <li>Complete CAD model in SolidWorks; MIG weldment of the chassis frame</li>
              <li>Structural integrity verified at 600+ lb static load</li>
              <li>Signal integrity validated with oscilloscope and DMM</li>
            </ul>
          </More>
        </div>
      </article>
    </Page>
  )
}
