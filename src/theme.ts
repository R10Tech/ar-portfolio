export const INK = '#111'
export const PAPER = '#f4f1ec'
export const RED = '#e3192b'
export const MUTED = '#6b6862'
export const font = '"Helvetica Neue", Helvetica, Arial, sans-serif'

export const label = {
  fontSize: 12,
  letterSpacing: '0.08em',
  textTransform: 'uppercase' as const,
  fontWeight: 500,
  color: MUTED,
}
export const h2 = { fontSize: 'clamp(40px,6vw,92px)', lineHeight: 0.92, letterSpacing: '-0.04em', fontWeight: 700, margin: '14px 0 0' }
export const rule = { borderTop: '1px solid #d9d5cd' }
export const linkStyle = { color: INK, textDecoration: 'none', borderBottom: `1px solid ${INK}` }
