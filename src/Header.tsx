import { Link, usePath } from './router'
import { INK, RED, font } from './theme'

const tabs = [
  ['/work', 'Work'],
  ['/about', 'About'],
  ['/contact', 'Contact'],
] as const

export function Header() {
  const path = usePath()
  return (
    <header
      className="hdr"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 10,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '22px clamp(20px,3vw,40px)',
        fontFamily: font,
        fontSize: 12,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        fontWeight: 500,
        color: INK,
      }}
    >
      <Link to="/" style={{ color: 'inherit', textDecoration: 'none' }}>
        Andrei Roman®
      </Link>
      <nav style={{ display: 'flex', gap: 28 }}>
        {tabs.map(([to, name]) => (
          <Link
            key={to}
            to={to}
            aria-current={path === to ? 'page' : undefined}
            style={{
              color: 'inherit',
              textDecoration: 'none',
              paddingBottom: 4,
              borderBottom: `2px solid ${path === to ? RED : 'transparent'}`,
            }}
          >
            {name}
          </Link>
        ))}
      </nav>
    </header>
  )
}
