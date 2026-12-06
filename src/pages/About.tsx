import { jobs, services, skills } from '../data'
import { label, rule } from '../theme'
import { Page } from './Page'

export function About() {
  return (
    <Page kicker="About" title="From concept to live deployment">
      <div className="stack" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)', gap: 'clamp(20px,5vw,80px)', alignItems: 'start' }}>
        <div>
          <p style={{ fontSize: 18, lineHeight: 1.5, margin: '0 0 12px' }}>
            Systems integration engineer and independent product builder. Electronic Systems Engineering Technology graduate with hands-on experience in embedded systems and electrical validation, spanning SolidWorks product design, embedded Python/I2C development, PLC verification and Linux-based systems integration across enterprise utility infrastructure.
          </p>
          <p style={{ fontSize: 18, lineHeight: 1.5, margin: 0 }}>
            Most recently at Oracle on NMS deployments for major utility clients. On the side I build Altus, a fitness app with nearly 3,000 users, Kinetiq Science, a computer-vision platform for athletic injury prevention, and Shad, a fishing globe that keeps spots private.
          </p>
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 28, margin: '60px 0' }}>
        {services.map(([t, d], i) => (
          <div key={t} style={{ ...rule, paddingTop: 16 }}>
            <div style={label}>0{i + 1}</div>
            <div style={{ fontSize: 20, fontWeight: 700, margin: '8px 0', letterSpacing: '-0.01em' }}>{t}</div>
            <div style={{ fontSize: 15, lineHeight: 1.5, color: '#4a4741' }}>{d}</div>
          </div>
        ))}
      </div>

      <div style={label}>Experience</div>
      <div style={{ marginTop: 16 }}>
        {jobs.map((j) => (
          <div key={j.where} className="stack" style={{ ...rule, padding: '28px 0', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.6fr)', gap: 'clamp(20px,5vw,80px)' }}>
            <div>
              <div style={label}>{j.when}</div>
              <div style={{ fontSize: 22, fontWeight: 700, margin: '8px 0 4px', letterSpacing: '-0.01em' }}>{j.role}</div>
              <div style={{ fontSize: 15, color: '#4a4741' }}>{j.where}</div>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.55, fontSize: 15.5 }}>
              {j.points.map((pt) => (
                <li key={pt} style={{ marginBottom: 8 }}>{pt}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div style={{ ...label, marginTop: 40 }}>Core skills</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 28, marginTop: 16 }}>
        {skills.map(([t, items], i) => (
          <div key={t} style={{ ...rule, paddingTop: 16 }}>
            <div style={label}>0{i + 1} · {t}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
              {items.map((s) => (
                <span key={s} style={{ border: '1px solid #cfcac1', borderRadius: 999, padding: '6px 14px', fontSize: 14 }}>{s}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Page>
  )
}
