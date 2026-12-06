import { useEffect, useState } from 'react'
import { Menu } from './Menu'
import { MenuIcon } from './MenuIcon'
import { Link, usePath } from './router'
import { INK, font } from './theme'

export function Header() {
  const path = usePath()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [path])
  const dark = path === '/work' || open
  const color = dark ? '#eaf4ff' : INK
  return (
    <>
      <Menu open={open} onClose={() => setOpen(false)} />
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
          color,
          transition: 'color 400ms ease',
          pointerEvents: 'none',
        }}
      >
        <Link to="/" style={{ color: 'inherit', textDecoration: 'none', pointerEvents: 'auto' }}>
          Andrei Roman®
        </Link>
        <button
          type="button"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          style={{
            pointerEvents: 'auto',
            width: 48,
            height: 48,
            display: 'grid',
            placeItems: 'center',
            padding: 0,
            cursor: 'pointer',
            color: 'inherit',
            background: dark ? 'rgba(234,244,255,.08)' : 'rgba(244,241,236,.55)',
            border: '1.5px solid currentColor',
            borderRadius: 12,
            backdropFilter: 'blur(6px)',
            transition: 'background 400ms ease',
          }}
        >
          <MenuIcon open={open} />
        </button>
      </header>
    </>
  )
}
