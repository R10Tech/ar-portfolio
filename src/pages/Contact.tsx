import { links } from '../data'
import { RED, linkStyle } from '../theme'
import { Page } from './Page'

export function Contact() {
  return (
    <Page kicker="Contact" title={<>Let’s build<br />something<span style={{ color: RED }}>.</span></>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 'clamp(18px,2.2vw,28px)', letterSpacing: '-0.01em' }}>
        <a href={`mailto:${links.email}`} style={{ ...linkStyle, alignSelf: 'flex-start' }}>{links.email}</a>
        <a href={links.linkedin} target="_blank" rel="noreferrer" style={{ ...linkStyle, alignSelf: 'flex-start' }}>LinkedIn ↗</a>
        {links.products.map(([name, href]) => (
          <a key={name} href={href} target="_blank" rel="noreferrer" style={{ ...linkStyle, alignSelf: 'flex-start' }}>{name} ↗</a>
        ))}
      </div>
    </Page>
  )
}
