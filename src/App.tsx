import { useCallback, useState } from 'react'
import { Compass, Home, MessagesSquare, PawPrint, UserRound, type LucideIcon } from 'lucide-react'
import { StoreProvider, useStore } from './store'
import { AuthScreen } from './screens/AuthScreen'
import { Inicio } from './screens/Inicio'
import { Descubrir } from './screens/Descubrir'
import { Social } from './screens/Social'
import { Perfil } from './screens/Perfil'
import { ControlesHeader } from './components/Cabecera'

type Tab = 'inicio' | 'descubrir' | 'social' | 'perfil'

const TABS: { id: Tab; label: string; Icono: LucideIcon }[] = [
  { id: 'inicio', label: 'Inicio', Icono: Home },
  { id: 'descubrir', label: 'Descubrir', Icono: Compass },
  { id: 'social', label: 'Social', Icono: MessagesSquare },
  { id: 'perfil', label: 'Perfil', Icono: UserRound },
]

function Shell() {
  const { me } = useStore()
  const [tab, setTab] = useState<Tab>('inicio')
  const [sala, setSala] = useState<string | null>(null)
  const [chatAbierto, setChatAbierto] = useState(false)
  const alAbrirChat = useCallback((v: boolean) => setChatAbierto(v), [])
  if (!me) return <AuthScreen />

  const irAlChat = (id: string) => { setSala(id); setTab('social') }
  const ir = (t: Tab) => { if (t !== 'social') setSala(null); setTab(t) }
  const dockVisible = !(tab === 'social' && chatAbierto)

  return (
    <div className="min-h-[100dvh]">
      <header className="sticky top-0 z-30 border-b border-edge/10 bg-surface/95">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2">
            <span className="btn-cta-gradient grid size-9 place-items-center rounded-xl"><PawPrint size={20} aria-hidden /></span>
            <span className="hidden text-lg font-extrabold tracking-tight text-ink sm:block">Therian Hub</span>
          </div>
          <nav aria-label="Secciones" className="hidden items-center gap-1 md:flex">
            {TABS.map(({ id, label, Icono }) => (
              <button key={id} onClick={() => ir(id)} aria-current={tab === id ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${tab === id ? 'bg-brand/15 text-brand' : 'text-ink-soft hover:bg-surface-field'}`}>
                <Icono size={18} aria-hidden /> {label}
              </button>
            ))}
          </nav>
          <ControlesHeader irPerfil={() => ir('perfil')} />
        </div>
      </header>

      <main className="pb-28 md:pb-8">
        {tab === 'inicio' && <Inicio irAlChat={irAlChat} />}
        {tab === 'descubrir' && <Descubrir irAlChat={irAlChat} />}
        {tab === 'social' && <Social key={sala ?? 'x'} salaInicial={sala} onChatAbierto={alAbrirChat} />}
        {tab === 'perfil' && <Perfil />}
      </main>

      {dockVisible && (
        <nav aria-label="Secciones" className="fixed inset-x-0 bottom-3 z-30 flex justify-center px-3 md:hidden">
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
  return <StoreProvider><Shell /></StoreProvider>
}
