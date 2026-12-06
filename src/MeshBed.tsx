import { useEffect, useRef, useState } from 'react'

// Luka's bed: two separate stacked assets (same canvas, so they register exactly).
// The wireframe bed carries a subtle left-to-right opacity wipe; Luka sits on top, settled into the molded dent.
const css = `
.mb{position:relative;width:min(100%,clamp(300px,58vw,620px));aspect-ratio:1400/1044}
.mb img{position:absolute;inset:0;width:100%;height:100%;display:block;user-select:none;-webkit-user-drag:none}
.mb .bed{
  -webkit-mask-image:linear-gradient(90deg,#000 0,#000 40%,transparent 60%);
  mask-image:linear-gradient(90deg,#000 0,#000 40%,transparent 60%);
  -webkit-mask-size:250% 100%;mask-size:250% 100%;
  -webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;
  -webkit-mask-position:100% 0;mask-position:100% 0;
}
.mb.in .bed{animation:mbwipe 2200ms cubic-bezier(.3,.6,.2,1) both}
.mb .sweep{opacity:0;mix-blend-mode:multiply;filter:contrast(1.6);
  -webkit-mask-image:linear-gradient(90deg,transparent 0,#000 50%,transparent 100%);
  mask-image:linear-gradient(90deg,transparent 0,#000 50%,transparent 100%);
  -webkit-mask-size:40% 100%;mask-size:40% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;
  -webkit-mask-position:-60% 0;mask-position:-60% 0}
.mb.in .sweep{animation:mbsweep 7s ease-in-out 3s infinite}
.mb .dog{opacity:0;transition:opacity 900ms ease 500ms}
.mb.in .dog{opacity:1}
@keyframes mbwipe{from{-webkit-mask-position:100% 0;mask-position:100% 0}to{-webkit-mask-position:0 0;mask-position:0 0}}
@keyframes mbsweep{0%{opacity:0;-webkit-mask-position:-60% 0;mask-position:-60% 0}15%{opacity:.55}60%{opacity:.55}75%,100%{opacity:0;-webkit-mask-position:160% 0;mask-position:160% 0}}
@media (prefers-reduced-motion:reduce){
  .mb .bed{-webkit-mask-image:none;mask-image:none;animation:none !important}
  .mb .sweep{display:none}
  .mb .dog{opacity:1;transition:none}
}
`

export function MeshBed() {
  const ref = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const el = ref.current!
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) {
        setSeen(true)
        io.disconnect()
      }
    }, { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <>
      <style>{css}</style>
      <div ref={ref} className={`mb${seen ? ' in' : ''}`}>
        <img className="bed" src="/assets/bed-mesh.webp" alt="" aria-hidden loading="lazy" />
        <img className="sweep" src="/assets/bed-mesh.webp" alt="" aria-hidden loading="lazy" />
        <img className="dog" src="/assets/luka-bed.webp" alt="Luka, the husky, settled into his bed" loading="lazy" />
      </div>
    </>
  )
}
