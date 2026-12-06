import { useEffect, useRef, useState } from 'react'
import { releaseIntro, SPLASH } from './intro'
import { font } from './theme'

const NAVY = '#07122b'
const NAME = 'ANDREI ROMAN'
const LOGOS = ['/assets/logo-kinetiq.webp', '/assets/logo-shad.webp', '/assets/logo-altus.webp']

const css = `
.sp{position:fixed;inset:0;z-index:30;background:${NAVY};color:#fff;font-family:${font};display:flex;align-items:center;justify-content:center;clip-path:inset(0 0 0 0)}
.sp.wipe{clip-path:inset(0 0 0 100%);transition:clip-path 800ms cubic-bezier(.75,0,.2,1)}
.sp .row{display:flex;align-items:center;gap:0}
.sp .sq{position:relative;width:var(--s);height:var(--s);border:2px solid #fff;border-radius:calc(var(--s)*.24);flex:none;display:flex;align-items:center;justify-content:center;opacity:0;transform:scale(.8);transition:opacity 180ms ease,transform 280ms cubic-bezier(.2,.8,.2,1)}
.sp.on .sq{opacity:1;transform:none}
.sp .sq img{width:62%;height:62%;object-fit:contain;display:block}
.sp .nm{position:relative;height:var(--s);width:0;overflow:hidden;transition:width 520ms cubic-bezier(.65,0,.2,1)}
.sp .nm.open{width:var(--w)}
.sp .nm .txt{position:absolute;left:0;top:0;height:100%;padding:0 calc(var(--s)*.4) 0 calc(var(--s)*.4);display:flex;align-items:center;white-space:nowrap;font-weight:800;letter-spacing:.06em;font-size:calc(var(--s)*.4)}
.sp .nm .txt i{font-style:normal;opacity:0}
.sp .nm .txt i.on{opacity:1}
.sp .ln{position:absolute;left:calc(var(--s)*.25);top:0;bottom:0;right:0;border:2px solid #fff;border-radius:calc(var(--s)*.24);clip-path:inset(-4px 100% -4px 0);transition:clip-path 620ms cubic-bezier(.6,0,.2,1)}
.sp .ln.draw{clip-path:inset(-4px -4px -4px 0)}
`

export function Splash() {
  const [alive, setAlive] = useState(SPLASH)
  const [on, setOn] = useState(false)
  const [logo, setLogo] = useState(0)
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState(0)
  const [draw, setDraw] = useState(false)
  const [wipe, setWipe] = useState(false)
  const [w, setW] = useState(0)
  const measure = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!SPLASH) return
    LOGOS.forEach((s) => (new Image().src = s))
    const t: number[] = []
    const at = (ms: number, fn: () => void) => t.push(window.setTimeout(fn, ms))
    // three logo flashes, ~0.4s each, inside the outlined rounded square
    at(120, () => setOn(true))
    at(520, () => setLogo(1))
    at(920, () => setLogo(2))
    // square slides left as the name opens up and types out
    at(1400, () => setOpen(true))
    NAME.split('').forEach((_, i) => at(1600 + i * 45, () => setTyped(i + 1)))
    // outline draws left to right around the name
    at(2300, () => setDraw(true))
    // wipe into the home page: the hero intro starts as the splash clears
    at(3050, () => {
      setWipe(true)
      releaseIntro()
    })
    at(3950, () => setAlive(false))
    return () => t.forEach(clearTimeout)
  }, [])

  useEffect(() => {
    if (measure.current) setW(measure.current.offsetWidth)
  }, [])

  if (!alive) return null
  return (
    <div
      className={`sp${on ? ' on' : ''}${wipe ? ' wipe' : ''}`}
      style={{ ['--s' as string]: 'clamp(54px,9vw,76px)', ['--w' as string]: `${w}px` }}
      aria-hidden
    >
      <style>{css}</style>
      <div className="row">
        <div className="sq">
          <img src={LOGOS[logo]} alt="" />
        </div>
        <div className={`nm${open ? ' open' : ''}`}>
          <div className="txt" ref={measure as unknown as React.RefObject<HTMLDivElement>}>
            {NAME.split('').map((c, i) => (
              <i key={i} className={i < typed ? 'on' : ''}>
                {c === ' ' ? '\u00a0' : c}
              </i>
            ))}
          </div>
          <div className={`ln${draw ? ' draw' : ''}`} />
        </div>
      </div>
    </div>
  )
}
