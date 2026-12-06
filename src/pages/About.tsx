import { education, jobs, projectDetails, skills, summary } from '../data'
import { label, rule } from '../theme'
import { More } from '../More'
import { MeshBed } from '../MeshBed'
import { Footer } from '../Footer'
import { Page } from './Page'

const bullets = { margin: 0, paddingLeft: 18, lineHeight: 1.55, fontSize: 15.5 } as const
const rowTitle = { fontSize: 'clamp(20px,2vw,26px)', fontWeight: 700, letterSpacing: '-0.02em' } as const

export function About() {
  return (
    <Page kicker="About" title="Hi, I’m Andrei.">
      <div className="stack" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)', gap: 'clamp(20px,5vw,80px)', alignItems: 'start' }}>
        <div>
          <p style={{ fontSize: 'clamp(20px,2.2vw,28px)', lineHeight: 1.25, letterSpacing: '-0.02em', fontWeight: 600, margin: '0 0 22px' }}>
            Systems engineer by day, product builder by night, racing driver on weekends.
          </p>
          <More>
            <p style={{ fontSize: 17, lineHeight: 1.55, margin: '0 0 12px' }}>{summary}</p>
            <p style={{ fontSize: 17, lineHeight: 1.55, margin: 0 }}>
              Most recently at Oracle, supporting utility NMS/SCADA deployments for customers in production. On the side I build Altus, a fitness app with 3,000+ users, Kinetiq Science, a computer-vision platform for athletic injury prevention, and Shad, a fishing globe that keeps spots private.
            </p>
          </More>
        </div>
        <figure style={{ margin: 0 }}>
          <img src="/assets/racing-portrait.jpg" alt="Andrei at the kart track" style={{ width: '100%', borderRadius: 6, display: 'block' }} />
          <figcaption style={{ ...label, marginTop: 8 }}>Professional racing driver</figcaption>
        </figure>
      </div>

      <figure style={{ margin: '64px 0 0', display: 'flex', alignItems: 'flex-end', gap: 'clamp(20px,6vw,64px)', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', width: 'clamp(280px,50vw,520px)', height: 'clamp(214px,38vw,390px)', flex: 'none' }}>
          <MeshBed style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%' }} />
          <img
            src="/assets/luka-lounge.webp"
            alt="Luka, the husky"
            style={{ position: 'absolute', left: '17%', bottom: '31%', height: '78%', width: 'auto', display: 'block' }}
          />
        </div>
        <figcaption style={{ ...label, paddingBottom: 18 }}>Luka, head of quality control</figcaption>
      </figure>

      <div style={{ ...rule, marginTop: 56, paddingTop: 28 }}>
        <div style={label}>Experience</div>
        {jobs.map((j) => (
          <div key={j.where} style={{ ...rule, padding: '22px 0', marginTop: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'baseline' }}>
              <div style={rowTitle}>{j.role}</div>
              <div style={label}>{j.where.split(' — ')[0]} · {j.when}</div>
            </div>
            <div style={{ marginTop: 10 }}>
              <More>
                <ul style={bullets}>
                  {j.points.map((pt) => (
                    <li key={pt} style={{ marginBottom: 8 }}>{pt}</li>
                  ))}
                </ul>
              </More>
            </div>
          </div>
        ))}
      </div>

      <div style={{ ...rule, marginTop: 40, paddingTop: 28 }}>
        <div style={label}>Projects</div>
        {projectDetails.map((p) => (
          <div key={p.name} style={{ ...rule, padding: '22px 0', marginTop: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'baseline' }}>
              <div style={rowTitle}>
                {p.name} <span style={{ fontWeight: 500, opacity: 0.55 }}>· {p.sub}</span>
              </div>
              <div style={label}>{p.when}</div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              {p.stack.map((t) => (
                <span key={t} style={{ border: '1px solid #cfcac1', borderRadius: 999, padding: '4px 12px', fontSize: 13 }}>{t}</span>
              ))}
            </div>
            <div style={{ marginTop: 10 }}>
              <More>
                <ul style={bullets}>
                  {p.points.map((pt) => (
                    <li key={pt} style={{ marginBottom: 8 }}>{pt}</li>
                  ))}
                </ul>
              </More>
            </div>
          </div>
        ))}
      </div>

      <div style={{ ...rule, marginTop: 40, paddingTop: 28 }}>
        <More text="Skills + education" openText="Hide">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 28, margin: '0 0 40px' }}>
            {skills.map(([t, items], i) => (
              <div key={t} style={{ ...rule, paddingTop: 16 }}>
                <div style={label}>0{i + 1} · {t}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
                  {items.map((sk) => (
                    <span key={sk} style={{ border: '1px solid #cfcac1', borderRadius: 999, padding: '6px 14px', fontSize: 14 }}>{sk}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div style={label}>Education</div>
          {education.map((e) => (
            <div key={e.school} style={{ ...rule, padding: '18px 0', marginTop: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'baseline' }}>
                <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.01em' }}>{e.school}</div>
                <div style={label}>{e.where} · {e.when}</div>
              </div>
              <div style={{ fontSize: 15, marginTop: 6, color: '#4a4741' }}>{e.what}</div>
            </div>
          ))}
        </More>
      </div>
      <div style={{ marginTop: 'clamp(70px,10vw,120px)' }}>
        <Footer />
      </div>
    </Page>
  )
}
