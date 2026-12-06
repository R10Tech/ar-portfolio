import { useEffect, useRef, useState } from 'react'
import type { AvatarGL } from '../gl/AvatarGL'
import { Footer } from '../Footer'
import { introGate } from '../intro'
import { Link } from '../router'

const BASE = '/assets'

const INK = '#111'
const RED = '#e3192b'
const BLUE = '#1f4bd8'
const font = '"Helvetica Neue", Helvetica, Arial, sans-serif'
const small = { fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase' as const, fontWeight: 500 }

// editorial type layer (supplemental HTML over the WebGL scene)
const css = `
.hv{height:100vh;height:100dvh;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.hv h1{left:clamp(20px,4vw,64px);bottom:14vh;font-size:clamp(64px,13vw,230px)}
.hv .blurb{right:clamp(20px,4vw,64px);top:38vh}
.hv .rise{opacity:0;transform:translateY(46px)}
.hv.go .rise{animation:rise 1000ms cubic-bezier(.2,.75,.2,1) both;animation-delay:var(--d,2.1s)}
@media (hover:none){.hv.lock{touch-action:none;overscroll-behavior:none}}
.hv .lk{display:none;position:absolute;right:18px;bottom:18px;align-items:center;gap:14px;border:0;background:none;color:#fff;font:inherit;font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:600;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent}
.hv .lk b{width:56px;height:56px;border-radius:14px;background:${BLUE};display:grid;place-items:center;transition:transform 250ms cubic-bezier(.2,.7,.2,1)}
.hv .lk:active b{transform:scale(.92)}
@media (hover:none){.hv .lk{display:flex}}
@keyframes rise{from{opacity:0;transform:translateY(46px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.hv .rise{opacity:1;transform:none;animation:none !important}}
.hv .swp{display:none}
@media (hover:none){.hv .cur{display:none}.hv .swp{display:inline}}
.hv .hint{display:none;color:#fff !important}
.hv .hint span{display:inline-block;background:${BLUE};padding:11px 18px;border-radius:12px}
.hv .go2{background:${BLUE};color:#fff !important;padding:12px 18px;border-radius:12px;font-weight:600;transition:transform 300ms cubic-bezier(.2,.7,.2,1),background 200ms}
.hv .go2:hover{transform:translateY(-2px);background:#2a5ef0}
@media (hover:none){.hv .hint{display:block}}
@media (max-aspect-ratio:9/10){.hv .blurb{display:none}}
@media (max-aspect-ratio:2/3){
  .hv h1{top:78px;bottom:auto;font-size:clamp(52px,19vw,150px)}
  .hv .blurb{display:none}
  .hv .foot span{display:none}
  .hv .go2{white-space:nowrap}
  .hv .foot{justify-content:flex-start !important;gap:22px !important;color:#f4f1ec}
  .hv .hint{bottom:96px !important;color:#f4f1ec !important}
}
@media (max-width:760px){.hv .foot{left:18px !important;right:18px !important;bottom:26px !important;font-size:11px !important}}
`

// editorial type layer (supplemental HTML over the WebGL scene)
function Overlay() {
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', color: INK, fontFamily: font }}>
      <h1
        className="rise"
        style={{
          ['--d' as string]: '2.0s',
          position: 'absolute',
          margin: 0,
          lineHeight: 0.84,
          fontWeight: 700,
          letterSpacing: '-0.05em',
        }}
      >
        <span style={{ mixBlendMode: 'multiply' }}>
          Andrei
          <br />
          Roman
        </span>
        <span style={{ color: BLUE, opacity: 1 }}>.</span>
      </h1>
      <div className="blurb rise" style={{ ['--d' as string]: '2.4s', position: 'absolute', maxWidth: 240, fontSize: 14, lineHeight: 1.35 }}>
        I build things people use. <span className="cur">Move your cursor</span><span className="swp">Swipe</span>, there’s a helmet in here.
        <div style={{ ...small, color: RED, marginTop: 14 }}>No. 16</div>
      </div>
      <div className="foot rise" style={{ ['--d' as string]: '2.6s', position: 'absolute', bottom: 24, left: 28, right: 28, display: 'flex', justifyContent: 'space-between', gap: 12, ...small }}>
        <span>Founder · Systems engineer</span>
        <Link to="/work" className="go2" style={{ textDecoration: 'none', pointerEvents: 'auto' }}>See the work →</Link>
      </div>
    </div>
  )
}

export function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)
  const [bg, setBg] = useState('#f4f1ec')
  const [ready, setReady] = useState(false)
  // touch devices: the page scrolls normally; "lock" freezes it so swiping paints the helmet reveal instead
  const [locked, setLocked] = useState(false)
  const lockedRef = useRef(false)
  lockedRef.current = locked
  const glRef = useRef<AvatarGL | undefined>(undefined)

  useEffect(() => {
    if (!locked) return
    const root = document.documentElement
    const prev = [root.style.overflow, document.body.style.overflow, root.style.overscrollBehavior]
    root.style.overflow = document.body.style.overflow = 'hidden'
    root.style.overscrollBehavior = 'none'
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return () => {
      root.style.overflow = prev[0]
      document.body.style.overflow = prev[1]
      root.style.overscrollBehavior = prev[2]
      glRef.current?.setTouch(false)
    }
  }, [locked])

  useEffect(() => {
    let gl: AvatarGL | undefined
    let cancelled = false
    let ro: ResizeObserver | undefined
    let io: IntersectionObserver | undefined
    const canvas = canvasRef.current!

    const hero = heroRef.current!
    const toGL = (e: PointerEvent) => gl?.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1))
    // mouse: follow anywhere in the window
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') toGL(e)
    }
    // touch / pen: press and swipe on the hero to reveal the helmet
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || !lockedRef.current) return
      if ((e.target as HTMLElement).closest('a')) return
      toGL(e)
      gl?.setTouch(true)
    }
    const onTouchMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && lockedRef.current) toGL(e)
    }
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') gl?.setTouch(false)
    }
    const onVis = () => (document.hidden ? gl?.stop() : gl?.start())

    ;(async () => {
      const meta = (await fetch(`${BASE}/meta.json`).then((r) => r.json())) as { bg: string; w: number; h: number }
      if (cancelled) return
      setBg(meta.bg)
      // three.js is a separate chunk: it downloads after the poster has already painted
      const { AvatarGL } = await import('../gl/AvatarGL')
      if (cancelled) return
      gl = glRef.current = await AvatarGL.create({
        canvas,
        base: BASE,
        imgAspect: meta.w / meta.h,
        reduceMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        mobile: window.matchMedia('(pointer: coarse)').matches,
      })
      if (cancelled) {
        gl.dispose()
        return
      }
      ro = new ResizeObserver(() => gl?.resize(canvas.clientWidth, canvas.clientHeight))
      ro.observe(canvas)
      gl.resize(canvas.clientWidth, canvas.clientHeight)
      io = new IntersectionObserver(([en]) => (en.isIntersecting ? gl?.start() : gl?.stop()))
      io.observe(canvas)
      window.addEventListener('pointermove', onMove, { passive: true })
      hero.addEventListener('pointerdown', onDown)
      hero.addEventListener('pointermove', onTouchMove, { passive: true })
      hero.addEventListener('pointerup', onUp)
      hero.addEventListener('pointercancel', onUp)
      document.addEventListener('visibilitychange', onVis)
      await introGate() // opening splash plays first; the hero intro starts as it wipes away
      if (cancelled) return
      gl.start()
      requestAnimationFrame(() => setReady(true))
    })()

    return () => {
      cancelled = true
      ro?.disconnect()
      io?.disconnect()
      window.removeEventListener('pointermove', onMove)
      hero.removeEventListener('pointerdown', onDown)
      hero.removeEventListener('pointermove', onTouchMove)
      hero.removeEventListener('pointerup', onUp)
      hero.removeEventListener('pointercancel', onUp)
      document.removeEventListener('visibilitychange', onVis)
      gl?.dispose()
    }
  }, [])

  return (
    <>
    <style>{css}</style>
    <div ref={heroRef} className={`hv${ready ? ' go' : ''}${locked ? ' lock' : ''}`} style={{ position: 'relative', background: bg, overflow: 'hidden' }}>
      {/* instant first paint: plain image, same framing as the shader */}
      <img
        src={`${BASE}/portrait.webp`}
        alt="Portrait"
        fetchPriority="high"
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 0,
          height: 'min(100%, max(55%, 148vw))',
          maxWidth: 'none',
          transform: 'translateX(-50%)',
          opacity: ready ? 0 : 1,
          transition: 'opacity 700ms ease',
          pointerEvents: 'none',
        }}
      />
      <canvas
        ref={canvasRef}
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          display: 'block',
          opacity: ready ? 1 : 0,
          transition: 'opacity 700ms ease',
        }}
      />
      <Overlay />
      <button type="button" className="lk" onClick={() => setLocked((l) => !l)} aria-pressed={locked}>
        <span>{locked ? 'Back to scroll' : 'Tap to lock'}</span>
        <b aria-hidden>
          {locked ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M5 5l14 14M19 5L5 19" /></svg>
          ) : (
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" /></svg>
          )}
        </b>
      </button>
      <div className="hint" style={{ opacity: locked ? 1 : 0, position: 'absolute', left: 0, right: 0, bottom: 64, textAlign: 'center', pointerEvents: 'none', color: INK, fontFamily: font, ...small, transition: 'opacity 500ms' }}>
        <span>Swipe to reveal ↔</span>
      </div>
    </div>
    <section style={{ background: bg, padding: 'clamp(60px,9vw,110px) clamp(20px,4vw,56px) clamp(36px,5vw,64px)' }}>
      <div style={{ maxWidth: 1180, margin: '0 auto' }}>
        <Footer />
      </div>
    </section>
    </>
  )
}
