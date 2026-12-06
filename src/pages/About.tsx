import { jobs, services, skills } from '../data'
import { label, rule } from '../theme'
import { More } from '../More'
import { Footer } from '../Footer'
import { Page } from './Page'

export function About() {
  return (
    <Page kicker="About" title="Hi, I’m Andrei.">
      <div className="stack" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)', gap: 'clamp(20px,5vw,80px)', alignItems: 'start' }}>
        <div>
          <p style={{ fontSize: 'clamp(20px,2.2vw,28px)', lineHeight: 1.25, letterSpacing: '-0.02em', fontWeight: 600, margin: '0 0 22px' }}>
            Systems engineer by day, product builder by night, racing driver on weekends.
          </p>
          <More>
            <p style={{ fontSize: 17, lineHeight: 1.55, margin: '0 0 12px' }}>
              Systems integration engineer and independent product builder. Electronic Systems Engineering Technology graduate with hands-on experience in embedded systems and electrical validation, spanning SolidWorks product design, embedded Python/I2C development, PLC verification and Linux-based systems integration across enterprise utility infrastructure.
            </p>
            <p style={{ fontSize: 17, lineHeight: 1.55, margin: 0 }}>
              Most recently at Oracle on NMS deployments for major utility clients. On the side I build Altus, a fitness app with nearly 3,000 users, Kinetiq Science, a computer-vision platform for athletic injury prevention, and Shad, a fishing globe that keeps spots private.
            </p>
          </More>
        </div>
        <figure style={{ margin: 0 }}>
          <img src="/assets/racing-portrait.jpg" alt="Andrei at the kart track" style={{ width: '100%', borderRadius: 6, display: 'block' }} />
          <figcaption style={{ ...label, marginTop: 8 }}>Professional racing driver</figcaption>
        </figure>
      </div>

      <figure style={{ margin: '56px 0 0', display: 'flex', alignItems: 'flex-end', gap: 24 }}>
        <img src="/assets/luka-lounge.webp" alt="Luka, the husky" style={{ height: 'clamp(160px,26vw,240px)', width: 'auto', display: 'block' }} />
        <figcaption style={{ ...label, paddingBottom: 12 }}>Luka, head of quality control</figcaption>
      </figure>

      <div style={{ ...rule, marginTop: 56, paddingTop: 28 }}>
        <div style={label}>Experience</div>
        {jobs.map((j) => (
          <div key={j.where} style={{ ...rule, padding: '22px 0', marginTop: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'baseline' }}>
              <div style={{ fontSize: 'clamp(20px,2vw,26px)', fontWeight: 700, letterSpacing: '-0.02em' }}>{j.role}</div>
              <div style={label}>{j.where.split(' — ')[0]} · {j.when}</div>
            </div>
            <div style={{ marginTop: 10 }}>
              <More>
                <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.55, fontSize: 15.5 }}>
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
        <More text="What I do + skills" openText="Hide">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 28, margin: '0 0 40px' }}>
            {services.map(([t, d], i) => (
              <div key={t} style={{ ...rule, paddingTop: 16 }}>
                <div style={label}>0{i + 1}</div>
                <div style={{ fontSize: 20, fontWeight: 700, margin: '8px 0', letterSpacing: '-0.01em' }}>{t}</div>
                <div style={{ fontSize: 15, lineHeight: 1.5, color: '#4a4741' }}>{d}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 28 }}>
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
        </More>
      </div>
      <div style={{ marginTop: 'clamp(70px,10vw,120px)' }}>
        <Footer />
      </div>
    </Page>
  )
}
