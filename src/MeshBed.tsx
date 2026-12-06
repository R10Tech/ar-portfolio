import { useId } from 'react'

// Wireframe "dog bed": an elevated mesh cot drawn as light-grey lines, same language as the helmet wireframe.
export function MeshBed({ style }: { style?: React.CSSProperties }) {
  const id = useId().replace(/:/g, '')
  const cx = 200,
    cy = 46,
    rx = 188,
    ry = 38,
    depth = 12
  const lines: React.ReactNode[] = []
  // square lattice across the sheet (foreshortened), clipped to the oval
  for (let k = -11; k <= 11; k++) {
    const x = cx + k * 17
    lines.push(<line key={`v${k}`} x1={x} y1={cy - ry} x2={cx + k * 19} y2={cy + ry} />)
  }
  for (let j = -4; j <= 4; j++) {
    const y = cy + j * 9.5
    lines.push(<line key={`h${j}`} x1={cx - rx} y1={y} x2={cx + rx} y2={y} />)
  }
  const legs = [-0.62, -0.28, 0.28, 0.62].map((t) => {
    const x = cx + t * rx
    const y = cy + Math.sqrt(1 - t * t) * ry + depth
    return <line key={t} x1={x} y1={y} x2={x + (t < 0 ? -4 : 4)} y2={y + 22} strokeWidth={1.4} />
  })
  return (
    <svg viewBox="0 0 400 140" aria-hidden style={{ display: 'block', overflow: 'visible', ...style }} fill="none" stroke="#b5b2aa" strokeWidth={0.8} strokeLinecap="round">
      <defs>
        <clipPath id={`bed${id}`}>
          <ellipse cx={cx} cy={cy} rx={rx - 1} ry={ry - 1} />
        </clipPath>
      </defs>
      {legs}
      {/* frame thickness: lower rim, joined to the top rim at the sides */}
      <path d={`M${cx - rx} ${cy} V${cy + depth} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy + depth} V${cy}`} strokeWidth={1.2} />
      {Array.from({ length: 22 }, (_, i) => {
        const a = (i / 21) * Math.PI
        const x = cx + Math.cos(a) * rx
        const y = cy + Math.sin(a) * ry
        return <line key={i} x1={x} y1={y} x2={x} y2={y + depth} strokeWidth={0.6} />
      })}
      <g clipPath={`url(#bed${id})`} opacity={0.9}>
        {lines}
      </g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} strokeWidth={1.4} />
      <ellipse cx={cx} cy={cy} rx={rx - 9} ry={ry - 4} strokeWidth={0.7} />
    </svg>
  )
}
