import { useEffect, useState, type CSSProperties } from 'react'

/** Solo versión App: viewport móvil (< md) o PWA instalada. Nunca en escritorio web. */
const CONSULTA_APP = '(max-width: 767.98px), (display-mode: standalone)'
const DURACION_MS = 1850
const CLAVE_SESION = 'th-splash-visto'
const SALIDA_MS = 250

function Patita({ id, a, b, c }: { id: string; a: string; b: string; c: string }) {
  return (
    <svg viewBox="0 0 100 100" className="splash-paw-svg" aria-hidden>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="8" y1="8" x2="92" y2="94">
          <stop offset="0" style={{ stopColor: `var(${a})` }} />
          <stop offset="0.55" style={{ stopColor: `var(${b})` }} />
          <stop offset="1" style={{ stopColor: `var(${c})` }} />
        </linearGradient>
      </defs>
      <g fill={`url(#${id})`} stroke="#fff" strokeOpacity="0.75" strokeWidth="1.6">
        <ellipse cx="19" cy="44" rx="9" ry="12.5" transform="rotate(-26 19 44)" />
        <ellipse cx="37" cy="25" rx="9.5" ry="13.5" transform="rotate(-9 37 25)" />
        <ellipse cx="63" cy="25" rx="9.5" ry="13.5" transform="rotate(9 63 25)" />
        <ellipse cx="81" cy="44" rx="9" ry="12.5" transform="rotate(26 81 44)" />
        <path d="M50 45C67 45 83 61 81 76C79 91 63 89 50 85C37 89 21 91 19 76C17 61 33 45 50 45Z" />
      </g>
      <ellipse cx="42" cy="58" rx="13" ry="6" fill="#fff" fillOpacity="0.38" transform="rotate(-22 42 58)" />
    </svg>
  )
}

function Destello({ x, y, s, d }: { x: string; y: string; s: number; d: number }) {
  return (
    <span className="splash-spark" style={{ left: x, top: y, width: s, height: s, '--d': `${d}ms` } as CSSProperties} aria-hidden>
      <svg viewBox="-12 -12 24 24" width="100%" height="100%">
        <path d="M0-11C1-4 4-1 11 0 4 1 1 4 0 11-1 4-4 1-11 0-4-1-1-4 0-11Z" fill="#fff" />
      </svg>
    </span>
  )
}

/**
 * Pantalla de carga animada de la versión App (cuadros 1–5 de PantallaCargaNew.jpg).
 * CSS puro: cada cuadro entra por `opacity` + `transform`; al terminar se desvanece hacia el login.
 * Tocar en cualquier parte la salta al instante.
 */
export function AppSplashScreen() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia(CONSULTA_APP).matches) return false
    try { return !window.sessionStorage.getItem(CLAVE_SESION) } catch { return true }
  })
  const [saliendo, setSaliendo] = useState(false)

  useEffect(() => {
    if (!visible) return
    try { window.sessionStorage.setItem(CLAVE_SESION, '1') } catch { /* sin almacenamiento: se muestra igual */ }
    const t1 = window.setTimeout(() => setSaliendo(true), DURACION_MS)
    const t2 = window.setTimeout(() => setVisible(false), DURACION_MS + SALIDA_MS)
    return () => { window.clearTimeout(t1); window.clearTimeout(t2) }
  }, [visible])

  if (!visible) return null
  return (
    <button type="button" className="splash" data-saliendo={saliendo || undefined} onClick={() => setVisible(false)} aria-label="Cargando Therian Hub. Tocá para saltar la animación.">
      <span className="splash-nebula" aria-hidden />
      <span className="splash-brillo" aria-hidden />

      <span className="splash-paw splash-paw-1" aria-hidden>
        <span className="splash-halo" />
        <Patita id="splash-g1" a="--p1a" b="--p1b" c="--p1c" />
      </span>
      <span className="splash-paw splash-paw-2" aria-hidden>
        <span className="splash-halo" />
        <Patita id="splash-g2" a="--p2a" b="--p2b" c="--p2c" />
      </span>

      <span className="splash-logo" aria-hidden>
        <span className="splash-palabra splash-therian">THERIAN</span>
        <span className="splash-palabra splash-hub">
          <span className="l-lila">H</span><span className="l-lila">U</span><span className="l-amarillo">B</span>
        </span>
      </span>

      <Destello x="14%" y="12%" s={26} d={1420} />
      <Destello x="40%" y="21%" s={18} d={1480} />
      <Destello x="12%" y="38%" s={14} d={1560} />
      <Destello x="82%" y="45%" s={22} d={1440} />
      <Destello x="17%" y="49%" s={20} d={1520} />
      <Destello x="86%" y="76%" s={28} d={1460} />
      <Destello x="50%" y="84%" s={16} d={1600} />
      <i className="splash-punto" style={{ left: '8%', top: '30%', '--d': '1450ms' } as CSSProperties} aria-hidden />
      <i className="splash-punto" style={{ left: '30%', top: '60%', '--d': '1550ms' } as CSSProperties} aria-hidden />
      <i className="splash-punto" style={{ left: '90%', top: '58%', '--d': '1500ms' } as CSSProperties} aria-hidden />
      <i className="splash-punto" style={{ left: '70%', top: '70%', '--d': '1620ms' } as CSSProperties} aria-hidden />
      <i className="splash-punto" style={{ left: '56%', top: '30%', '--d': '1580ms' } as CSSProperties} aria-hidden />
    </button>
  )
}
