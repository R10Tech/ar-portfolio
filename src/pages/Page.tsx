import type { ReactNode } from 'react'
import { INK, PAPER, font, label, h2 } from '../theme'

export const wrap = { maxWidth: 1180, margin: '0 auto', padding: '0 clamp(20px,4vw,64px)' }

export function Page({ kicker, title, intro, children }: { kicker: string; title: ReactNode; intro?: string; children: ReactNode }) {
  return (
    <main style={{ background: PAPER, color: INK, fontFamily: font, minHeight: '100vh', padding: 'clamp(90px,12vw,130px) 0 90px', animation: 'pageIn 380ms ease both' }}>
      <div style={wrap}>
        <div style={label}>{kicker}</div>
        <h1 style={h2}>{title}</h1>
        {intro && <p style={{ fontSize: 17, lineHeight: 1.5, color: '#4a4741', maxWidth: 620, margin: '16px 0 0' }}>{intro}</p>}
        <div style={{ marginTop: 44 }}>{children}</div>
      </div>
    </main>
  )
}
