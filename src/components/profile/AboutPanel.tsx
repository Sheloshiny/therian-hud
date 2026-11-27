import * as React from "react"
import { Eye, Gamepad2, MapPin, Music, Plus, Shirt, X } from "lucide-react"
import { useAuthStore } from "@/store/useAuthStore"
import { useAccountSettings } from "@/store/useAccountSettingsStore"
import { inputCls } from "@/components/blocks/Field"
import { GEAR, INTENTS, LIKES, SPECIES, type Profile } from "@/lib/profile"
import type { ProfileExtras } from "@/store/useProfileExtrasStore"

const box = "rounded-2xl border border-edge/10 bg-glass p-4 text-ink backdrop-blur-sm md:backdrop-blur-xl sm:p-5"
const chip = "inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-sm font-medium text-brand"

function Block({ icon: Icon, title, children }: { icon: typeof Eye; title: string; children: React.ReactNode }) {
  return (
    <section className={box}>
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-ink-muted"><Icon size={16} aria-hidden className="text-brand" /> {title}</h3>
      {children}
    </section>
  )
}

export function AboutPanel({ profile, extras, onExtras }: { profile: Profile; extras: ProfileExtras; onExtras: (p: Partial<ProfileExtras>) => void }) {
  const email = useAuthStore((s) => s.user?.email)
  const settings = useAccountSettings(email)
  const [game, setGame] = React.useState("")
  const intent = INTENTS.find((i) => i.id === profile.intent)
  const addGame = () => {
    const g = game.trim()
    if (g && !extras.favGames.includes(g)) onExtras({ favGames: [...extras.favGames, g].slice(0, 12) })
    setGame("")
  }
  const location =
    settings.location === "hidden" ? "Oculta (según tu privacidad)"
      : settings.location === "city" ? profile.reach.city || "Ciudad sin definir"
        : profile.reach.mode === "global" ? "Global" : `a ~${profile.reach.km} km`

  return (
    <div className="space-y-4">
      <Block icon={Gamepad2} title="Juegos favoritos">
        <ul className="flex flex-wrap gap-2">
          {extras.favGames.map((g) => (
            <li key={g} className={chip}>{g}
              <button type="button" aria-label={`Quitar ${g}`} onClick={() => onExtras({ favGames: extras.favGames.filter((x) => x !== g) })} className="rounded-full hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"><X size={14} aria-hidden /></button>
            </li>
          ))}
          {!extras.favGames.length && <li className="text-ink-muted">Agregá los juegos que más jugás.</li>}
        </ul>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); addGame() }}>
          <input aria-label="Agregar juego" value={game} onChange={(e) => setGame(e.target.value)} placeholder="Ej.: Hollow Knight" maxLength={30} className={inputCls} />
          <button type="submit" aria-label="Agregar juego" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-brand/30 bg-brand/15 text-brand hover:bg-brand/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"><Plus size={18} aria-hidden /></button>
        </form>
      </Block>

      <Block icon={Music} title="Música y gustos">
        <input aria-label="Música favorita" value={extras.music} onChange={(e) => onExtras({ music: e.target.value })} placeholder="Artistas o géneros que te mueven" maxLength={80} className={inputCls} />
        <ul className="mt-3 flex flex-wrap gap-2">
          {profile.likes.map((l) => <li key={l} className={chip}>{LIKES.find((x) => x.id === l)?.label ?? l}</li>)}
          {!profile.likes.length && <li className="text-ink-muted">Sin gustos elegidos.</li>}
        </ul>
      </Block>

      <Block icon={Shirt} title="Gear">
        <ul className="flex flex-wrap gap-2">
          {profile.gear.map((g) => <li key={g} className={chip}>{GEAR.find((x) => x === g) ?? g}</li>)}
          {!profile.gear.length && <li className="text-ink-muted">Sin gear indicado.</li>}
        </ul>
      </Block>

      <Block icon={MapPin} title="Información visible">
        <dl className="grid gap-3 sm:grid-cols-2">
          {[
            ["Especies", profile.species.map((s) => SPECIES.find((x) => x.id === s)?.label ?? s).join(", ") || "—"],
            ["Intención", intent?.label ?? "—"],
            ["Ubicación", location],
            ["Visibilidad del perfil", settings.visibility === "public" ? "Pública" : settings.visibility === "matches" ? "Solo conexiones" : "Privada"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-edge/10 bg-glass-field p-3"><dt className="text-xs font-semibold text-brand">{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-ink-muted">Lo que ven otros depende de “Seguridad y privacidad” en el menú de tu cuenta.</p>
      </Block>
    </div>
  )
}
