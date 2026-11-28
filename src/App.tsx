import { useState } from 'react'
import { Compass, HeartHandshake, Lock, SearchCheck } from 'lucide-react'
import { StoreProvider, useStore } from './store'
import { Login } from './screens/Login'
import { Explorar } from './screens/Explorar'
import { Encuentros } from './screens/Encuentros'
import { Perdidos } from './screens/Perdidos'
import { MenuTresPuntos } from './screens/Menu'

type Tab = 'explorar' | 'encuentros' | 'perdidos'

const TABS = [
  { id: 'explorar', label: 'Explorar', Icono: Compass },
  { id: 'encuentros', label: 'Encuentros', Icono: HeartHandshake },
  { id: 'perdidos', label: 'Perdidos', Icono: SearchCheck },
] as const

function Shell() {
  const { me } = useStore()
  const [tab, setTab] = useState<Tab>('explorar')
  const [sala, setSala] = useState<string | null>(null)
  if (!me) return <Login />

  const irAlChat = (id: string) => { setSala(id); setTab('encuentros') }

  return (
    <div className="mx-auto flex h-dvh w-full max-w-md flex-col border-black bg-paper md:my-0 md:border-x-2">
      <header className="flex items-center justify-between border-b-2 border-black bg-white px-4 py-2">
        <div>
          <h1 className="text-xl font-black leading-tight">{TABS.find((t) => t.id === tab)?.label}</h1>
          <p className="flex items-center gap-1 text-xs font-medium text-soft">
            {me.patita && <Lock size={12} aria-hidden />} {me.nombre}{me.patita ? ' · modo privado' : ''}
          </p>
        </div>
        <MenuTresPuntos />
      </header>
      <main className="flex-1 overflow-y-auto">
        {tab === 'explorar' && <Explorar irAlChat={irAlChat} />}
        {tab === 'encuentros' && <Encuentros key={sala ?? 'x'} salaInicial={sala} />}
        {tab === 'perdidos' && <Perdidos />}
      </main>
      <nav aria-label="Secciones" className="grid grid-cols-3 border-t-2 border-black bg-white">
        {TABS.map(({ id, label, Icono }) => (
          <button key={id} onClick={() => { if (id !== 'encuentros') setSala(null); setTab(id) }} aria-current={tab === id ? 'page' : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-bold ${tab === id ? 'bg-accent text-white' : 'bg-white'}`}>
            <Icono size={22} aria-hidden />{label}
          </button>
        ))}
      </nav>
    </div>
  )
}

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>
}
