import { useCallback, useEffect, useState } from 'react'
import { Compass, Home, MessagesSquare, UserRound, type LucideIcon } from 'lucide-react'
import { StoreProvider } from './StoreProvider'
import { useStore } from './store'
import { AuthScreen } from './screens/AuthScreen'
import { Inicio } from './screens/Inicio'
import { Descubrir } from './screens/Descubrir'
import { Social } from './screens/Social'
import { Perfil } from './screens/Perfil'
import { BrandLogo } from './components/BrandLogo'
import { ControlesHeader } from './components/Cabecera'
import { WebLoginTransition } from './components/WebLoginTransition'
import { CompletarCuenta } from './components/CompletarCuenta'
import { AppSplashScreen } from './components/AppSplashScreen'

type Tab = 'inicio' | 'descubrir' | 'social' | 'perfil'

const TABS: { id: Tab; label: string; Icono: LucideIcon }[] = [
  { id: 'inicio', label: 'Inicio', Icono: Home },
  { id: 'descubrir', label: 'Descubrir', Icono: Compass },
  { id: 'social', label: 'Social', Icono: MessagesSquare },
  { id: 'perfil', label: 'Perfil', Icono: UserRound },
]

function Shell() {
  const { me, requiereCompletarCuenta } = useStore()
  const [tab, setTab] = useState<Tab>('inicio')
  const [sala, setSala] = useState<string | null>(null)
  const [chatAbierto, setChatAbierto] = useState(false)
  // Transición web: solo en el paso no autenticado -> autenticado en md+ (no al recargar ni en móvil/PWA)
  const [habiaSesion, setHabiaSesion] = useState(!!me)
  const [transicion, setTransicion] = useState(false)
  if (habiaSesion !== !!me) {
    setHabiaSesion(!!me)
    if (me && window.matchMedia('(min-width: 768px) and (not (display-mode: standalone))').matches) setTransicion(true)
  }
  const alAbrirChat = useCallback((v: boolean) => setChatAbierto(v), [])

  // Al cambiar de sección se vuelve arriba (sin animación de scroll suave)
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [tab])

  if (!me) return <AuthScreen />
  if (requiereCompletarCuenta) return <CompletarCuenta />

  const irAlChat = (id: string) => { setSala(id); setTab('social') }
  const ir = (t: Tab) => { if (t !== 'social') setSala(null); setTab(t) }
  // «Panel Admin» del menú de cuenta: va a Perfil y baja hasta el panel
  const irAdmin = () => {
    ir('perfil')
    window.setTimeout(() => document.getElementById('panel-admin')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120)
  }
  const dockVisible = !(tab === 'social' && chatAbierto)

  return (
    <div className="min-h-[100dvh]">
      <header className="app-header sticky top-0 z-30">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4">
          <button onClick={() => ir('inicio')} aria-label="Ir a Inicio" className="grid min-h-11 shrink-0 place-items-center rounded-full"><BrandLogo tamano="sm" /></button>
          <nav aria-label="Secciones" className="hidden items-center gap-1 rounded-full border border-edge/10 bg-surface/40 p-1 md:flex">
            {TABS.map(({ id, label, Icono }) => (
              <button key={id} onClick={() => ir(id)} aria-current={tab === id ? 'page' : undefined}
                className="nav-pill flex min-h-11 items-center gap-2 rounded-full border border-transparent px-4 text-sm font-semibold text-ink-soft transition hover:bg-surface-field aria-[current=page]:text-brand">
                <Icono size={18} aria-hidden /> {label}
              </button>
            ))}
          </nav>
          <ControlesHeader irPerfil={() => ir('perfil')} irAdmin={irAdmin} />
        </div>
      </header>

      <main className="pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-8">
        <div key={tab} className="tab-enter">
          {tab === 'inicio' && <Inicio irAlChat={irAlChat} />}
          {tab === 'descubrir' && <Descubrir irAlChat={irAlChat} />}
          {tab === 'social' && <Social key={sala ?? 'x'} salaInicial={sala} onChatAbierto={alAbrirChat} />}
          {tab === 'perfil' && <Perfil />}
        </div>
      </main>

      {transicion && <WebLoginTransition alTerminar={() => setTransicion(false)} />}

      {dockVisible && (
        <nav aria-label="Secciones" className="fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-3 md:hidden">
          <div className="gdock">
            {TABS.map(({ id, label, Icono }) => (
              <button key={id} onClick={() => ir(id)} data-active={tab === id} aria-current={tab === id ? 'page' : undefined} aria-label={label} className="gdock-item min-w-[4.25rem]">
                <span className="gdock-glyph"><Icono size={21} aria-hidden /></span>
                <span className="text-[10px] font-semibold leading-tight">{label}</span>
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}

export default function App() {
  return <StoreProvider><Shell /><AppSplashScreen /></StoreProvider>
}
