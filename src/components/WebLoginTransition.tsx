import { useEffect, useRef, useState } from 'react'

const CANTIDAD = 18
const PASO_MS = 70
const CICLO_MS = 750
const TOTAL_MS = 2000
const ANCHO = 1440
const ALTO = 900

type Huella = { x: number; y: number; ang: number }

/** Sendero sinusoidal de izquierda a derecha; pie izquierdo arriba, derecho abajo, girado según la tangente. */
function curva(n: number): { x: number; y: number } {
  const t = n / (CANTIDAD - 1)
  return { x: 90 + t * (ANCHO - 180), y: ALTO / 2 + 170 * Math.sin(t * Math.PI * 2.2) }
}

const HUELLAS: Huella[] = Array.from({ length: CANTIDAD }, (_, i) => {
  const a = curva(i)
  const prev = curva(Math.max(i - 0.05, 0))
  const next = curva(Math.min(i + 0.05, CANTIDAD - 1))
  const tangente = (Math.atan2(next.y - prev.y, next.x - prev.x) * 180) / Math.PI
  const lado = i % 2 === 0 ? 1 : -1
  const rad = ((tangente + 90) * Math.PI) / 180
  return { x: a.x - Math.cos(rad) * 26 * lado, y: a.y - Math.sin(rad) * 26 * lado, ang: tangente + 90 }
})

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Opacidad y escala de una huella según su progreso local (0..1). */
function estadoHuella(localT: number): { opacity: number; scale: number } {
  if (localT <= 0 || localT >= 1) return { opacity: 0, scale: 0.5 }
  if (localT <= 0.25) { const k = localT / 0.25; return { opacity: k, scale: lerp(0.5, 1.08, k) } }
  if (localT <= 0.65) { const k = (localT - 0.25) / 0.4; return { opacity: 1, scale: lerp(1.08, 1, k) } }
  const k = (localT - 0.65) / 0.35
  return { opacity: 1 - k, scale: lerp(1, 0.9, k) }
}

function opacidadFondo(ms: number): number {
  if (ms < 200) return ms / 200
  if (ms <= 1700) return 1
  return Math.max(0, 1 - (ms - 1700) / 300)
}

/**
 * Transición web (md+) justo después de iniciar sesión o registrarse.
 * Sin @keyframes ni clases de animación: un bucle requestAnimationFrame calcula cada cuadro
 * y lo aplica a los atributos nativos `transform` y `opacity` del SVG. Clic para saltar.
 * No respeta `prefers-reduced-motion` a pedido (en Windows lo dejaba congelado).
 */
export function WebLoginTransition({ alTerminar }: { alTerminar: () => void }) {
  const [elapsed, setElapsed] = useState(0)
  const fin = useRef(alTerminar)
  useEffect(() => { fin.current = alTerminar })

  useEffect(() => {
    const inicio = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const ms = now - inicio
      if (ms >= TOTAL_MS) { setElapsed(TOTAL_MS); fin.current(); return }
      setElapsed(ms)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const fondo = opacidadFondo(elapsed)
  const textoOpacity = Math.min(1, Math.max(0, (elapsed - 250) / 360)) * 0.85

  return (
    <button type="button" className="wlt backdrop-blur-md" style={{ opacity: fondo }} onClick={alTerminar}
      aria-label="Entrando a tu manada. Hacé clic para saltar la animación.">
      <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="xMidYMid slice" className="wlt-svg h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="prismPawGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F9A8D4" />
            <stop offset="0.35" stopColor="#7DD3FC" />
            <stop offset="0.7" stopColor="#C4B5FD" />
            <stop offset="1" stopColor="#6EE7B7" />
          </linearGradient>
        </defs>
        {HUELLAS.map((h, i) => {
          const { opacity, scale } = estadoHuella((elapsed - i * PASO_MS) / CICLO_MS)
          return (
            <g key={i} transform={`translate(${h.x.toFixed(1)}, ${h.y.toFixed(1)}) rotate(${h.ang.toFixed(1)}) scale(${scale.toFixed(3)})`} opacity={opacity.toFixed(3)}
              fill="rgba(255,255,255,0.28)" stroke="url(#prismPawGrad)" strokeWidth="2.5">
              <g transform="translate(-35 -35) scale(0.7)">
                <ellipse cx="19" cy="44" rx="9" ry="12.5" transform="rotate(-26 19 44)" />
                <ellipse cx="37" cy="25" rx="9.5" ry="13.5" transform="rotate(-9 37 25)" />
                <ellipse cx="63" cy="25" rx="9.5" ry="13.5" transform="rotate(9 63 25)" />
                <ellipse cx="81" cy="44" rx="9" ry="12.5" transform="rotate(26 81 44)" />
                <path d="M50 45C67 45 83 61 81 76C79 91 63 89 50 85C37 89 21 91 19 76C17 61 33 45 50 45Z" />
              </g>
            </g>
          )
        })}
      </svg>
      <span className="wlt-texto" style={{ opacity: textoOpacity }} aria-hidden>Entrando a tu manada...</span>
    </button>
  )
}
