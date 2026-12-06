import { useEffect, useRef } from 'react'
import { contourGLSL, type ContourConfig } from './gl/background'

// Crisp animated contour lines on their own small WebGL canvas (resolution independent, high-DPI aware).
// Sits behind content; ignores pointer events; stops when unmounted or when motion is reduced.
export function ContourCanvas({ config, glsl, paper, style }: { config?: ContourConfig; glsl?: string; paper: [number, number, number]; style?: React.CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    const gl = c.getContext('webgl2')
    if (!gl) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const P = paper.map((v) => (v / 255).toFixed(4)).join(',')
    const vs = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
    const fs = `#version 300 es
precision highp float;uniform vec2 r;uniform float uTime;uniform float uDpr;out vec4 o;
const vec3 PAPER=vec3(${P});
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
${glsl ?? contourGLSL(config)}
void main(){o=vec4(topo(gl_FragCoord.xy/r,r.x/r.y),1.);}`
    const sh = (t: number, s: string) => {
      const o = gl.createShader(t)!
      gl.shaderSource(o, s)
      gl.compileShader(o)
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o))
      return o
    }
    const pr = gl.createProgram()!
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs))
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs))
    gl.linkProgram(pr)
    gl.useProgram(pr)
    const b = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(pr, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const ur = gl.getUniformLocation(pr, 'r')
    const ut = gl.getUniformLocation(pr, 'uTime')
    const ud = gl.getUniformLocation(pr, 'uDpr')
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      c.width = Math.floor(c.clientWidth * dpr)
      c.height = Math.floor(c.clientHeight * dpr)
      gl.viewport(0, 0, c.width, c.height)
    }
    fit()
    window.addEventListener('resize', fit)
    let raf = 0
    const t0 = performance.now()
    const draw = () => {
      gl.uniform2f(ur, c.width, c.height)
      gl.uniform1f(ut, reduce ? 12 : (performance.now() - t0) / 1000 + 12)
      gl.uniform1f(ud, c.width / Math.max(1, c.clientWidth))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      if (!reduce) raf = requestAnimationFrame(draw)
    }
    draw()
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', fit)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
    // keyed by value, not identity: inline objects/arrays must not tear down the GL context on every parent render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(config), glsl, paper.join(',')])
  return <canvas ref={ref} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', ...style }} />
}
