import { useId, useState, type ReactNode } from 'react'
import { RED, label } from './theme'

// "Read more" disclosure: the visible page stays short, the depth lives behind a button
export function More({ children, text = 'Read more', openText = 'Show less' }: { children: ReactNode; text?: string; openText?: string }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        style={{ ...label, color: RED, background: 'none', border: 0, padding: '6px 0', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 10, fontFamily: 'inherit' }}
      >
        {open ? openText : text}
        <span style={{ display: 'inline-block', width: 22, height: 22, borderRadius: 999, border: `1.5px solid ${RED}`, position: 'relative', flex: 'none' }}>
          <i style={{ position: 'absolute', left: 5, right: 5, top: 9.25, height: 1.5, background: RED }} />
          <i style={{ position: 'absolute', top: 5, bottom: 5, left: 9.25, width: 1.5, background: RED, transform: open ? 'scaleY(0)' : 'none', transition: 'transform 300ms ease' }} />
        </span>
      </button>
      <div id={id} style={{ display: 'grid', gridTemplateRows: open ? '1fr' : '0fr', transition: 'grid-template-rows 500ms cubic-bezier(.2,.7,.2,1)' }}>
        <div style={{ overflow: 'hidden', minHeight: 0 }}>
          <div style={{ paddingTop: 22, opacity: open ? 1 : 0, transition: 'opacity 400ms ease' }}>{children}</div>
        </div>
      </div>
    </div>
  )
}
