import { useEffect, useRef } from 'react'

// three states, two strands each: 0 = two dashes, 1 = infinity, 2 = X
const N = 28
type Pts = [number, number][]
const line = (x0: number, y0: number, x1: number, y1: number): Pts =>
  Array.from({ length: N }, (_, i) => [x0 + ((x1 - x0) * i) / (N - 1), y0 + ((y1 - y0) * i) / (N - 1)])
const lob = (t0: number, t1: number): Pts =>
  Array.from({ length: N }, (_, i) => {
    const t = t0 + ((t1 - t0) * i) / (N - 1)
    return [10 * Math.cos(t), 11 * Math.sin(t) * Math.cos(t)]
  })
const STATES: Pts[][] = [
  [line(-4, -3.5, 9, -3.5), line(-9, 3.5, 4, 3.5)],
  [lob(-Math.PI / 2, Math.PI / 2), lob(Math.PI / 2, (3 * Math.PI) / 2)],
  [line(-6.5, -6.5, 6.5, 6.5), line(6.5, -6.5, -6.5, 6.5)],
]
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

function d(p: number, strand: 0 | 1) {
  p = Math.min(2, Math.max(0, p))
  const seg = Math.min(1, Math.floor(p))
  const f = ease(p - seg >= 1 ? 1 : p - seg)
  const a = STATES[seg][strand]
  const b = STATES[seg + 1][strand]
  return a.map(([x, y], i) => `${i ? 'L' : 'M'}${(x + (b[i][0] - x) * f).toFixed(2)} ${(y + (b[i][1] - y) * f).toFixed(2)}`).join('')
}

export function MenuIcon({ open }: { open: boolean }) {
  const p0 = useRef<SVGPathElement>(null)
  const p1 = useRef<SVGPathElement>(null)
  const prog = useRef(0)
  useEffect(() => {
    const target = open ? 2 : 0
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.max(0, (now - last) / 1000)
      last = now
      const step = dt * 2.6 // full trip ~0.77s, passing through the infinity symbol
      prog.current = prog.current < target ? Math.min(target, prog.current + step) : Math.max(target, prog.current - step)
      p0.current?.setAttribute('d', d(prog.current, 0))
      p1.current?.setAttribute('d', d(prog.current, 1))
      if (prog.current !== target) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [open])
  return (
    <svg width="24" height="24" viewBox="-12 -12 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path ref={p0} d={d(0, 0)} />
      <path ref={p1} d={d(0, 1)} />
    </svg>
  )
}
