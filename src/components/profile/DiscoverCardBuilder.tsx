import * as React from "react"
import { ArrowLeft, ArrowRight, Check, Save, X } from "lucide-react"
import { toast } from "sonner"
import { useAuthStore } from "@/store/useAuthStore"
import { useAccountSettings } from "@/store/useAccountSettingsStore"
import { DiscoverCardPreview } from "@/components/profile/DiscoverCardPreview"
import { ImageAdder } from "@/components/profile/ImageAdder"
import { Chip, Field, inputCls, primaryBtn } from "@/components/blocks/Field"
import { ageFrom, INTENTS, LIKES, SPECIES, type Profile } from "@/lib/profile"
import type { DiscoverCard, ProfileExtras } from "@/store/useProfileExtrasStore"

const MAX_PHOTOS = 5
const MAX_BIO = 240

function initial(profile: Profile, extras: ProfileExtras): DiscoverCard {
  if (extras.card) return extras.card
  const city = profile.reach.city
  return {
    photos: profile.avatar ? [profile.avatar] : [],
    name: profile.fursonaName,
    age: ageFrom(profile.birthDate),
    location: city || (profile.reach.mode === "global" ? "Global" : `a ~${profile.reach.km} km`),
    bio: extras.bio.slice(0, MAX_BIO),
    tags: [
      ...profile.species.map((s) => SPECIES.find((x) => x.id === s)?.label ?? s),
      ...profile.likes.map((l) => LIKES.find((x) => x.id === l)?.label ?? l),
    ],
  }
}

export function DiscoverCardBuilder({ profile, extras, onExtras }: { profile: Profile; extras: ProfileExtras; onExtras: (p: Partial<ProfileExtras>) => void }) {
  const email = useAuthStore((s) => s.user?.email)
  const settings = useAccountSettings(email)
  const [card, setCard] = React.useState<DiscoverCard>(() => initial(profile, extras))
  const set = (p: Partial<DiscoverCard>) => setCard((c) => ({ ...c, ...p }))
  const base = React.useRef(JSON.stringify(card))
  const dirty = JSON.stringify(card) !== base.current
  const toggle = (t: string) => set({ tags: card.tags.includes(t) ? card.tags.filter((x) => x !== t) : [...card.tags, t] })
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= card.photos.length) return
    const p = [...card.photos]; [p[i], p[j]] = [p[j], p[i]]; set({ photos: p })
  }
  const save = () => {
    if (!card.name.trim()) return toast.error("Tu tarjeta necesita un nombre visible.")
    const clean = { ...card, name: card.name.trim(), bio: card.bio.slice(0, MAX_BIO) }
    onExtras({ card: clean })
    setCard(clean)
    base.current = JSON.stringify(clean)
    toast.success("Tarjeta guardada: así te verán en Descubrir")
  }

  const groups: { title: string; items: string[] }[] = [
    { title: "Especie", items: SPECIES.map((s) => s.label) },
    { title: "Hobbys y gustos", items: LIKES.map((l) => l.label) },
    { title: "Estilo de conexión", items: INTENTS.map((i) => i.label) },
  ]

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <form className="order-2 space-y-5 rounded-2xl border border-edge/10 bg-glass p-4 text-ink backdrop-blur-sm md:backdrop-blur-xl sm:p-5 lg:order-1" onSubmit={(e) => { e.preventDefault(); save() }}>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Fotos de la tarjeta <span className="font-normal text-ink-muted">({card.photos.length}/{MAX_PHOTOS})</span></legend>
          <ul className="mb-3 grid grid-cols-5 gap-2">
            {card.photos.map((src, i) => (
              <li key={i} className="group relative aspect-[3/4] overflow-hidden rounded-lg bg-edge/10">
                <img src={src} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
                <span className="absolute left-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-[11px] font-bold text-white">{i + 1}</span>
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/60 p-0.5 text-white">
                  <button type="button" aria-label={`Mover foto ${i + 1} a la izquierda`} disabled={i === 0} onClick={() => move(i, -1)} className="flex h-7 w-7 items-center justify-center disabled:opacity-30"><ArrowLeft size={14} aria-hidden /></button>
                  <button type="button" aria-label={`Quitar foto ${i + 1}`} onClick={() => set({ photos: card.photos.filter((_, k) => k !== i) })} className="flex h-7 w-7 items-center justify-center"><X size={14} aria-hidden /></button>
                  <button type="button" aria-label={`Mover foto ${i + 1} a la derecha`} disabled={i === card.photos.length - 1} onClick={() => move(i, 1)} className="flex h-7 w-7 items-center justify-center disabled:opacity-30"><ArrowRight size={14} aria-hidden /></button>
                </div>
              </li>
            ))}
          </ul>
          {card.photos.length < MAX_PHOTOS
            ? <ImageAdder max={MAX_PHOTOS - card.photos.length} onAdd={(u) => set({ photos: [...card.photos, ...u] })} />
            : <p className="text-sm text-ink-muted">Llegaste al máximo de {MAX_PHOTOS} fotos.</p>}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-[1fr_6rem]">
          <Field label="Nombre visible">{(a) => <input {...a} value={card.name} maxLength={30} onChange={(e) => set({ name: e.target.value })} className={inputCls} />}</Field>
          <Field label="Edad">{(a) => <input {...a} type="number" min={13} max={99} value={card.age ?? ""} onChange={(e) => set({ age: e.target.value ? Number(e.target.value) : null })} className={inputCls} />}</Field>
        </div>
        <Field label="Ubicación / alcance" hint={settings.location === "hidden" ? "Tu privacidad oculta la ubicación: en la tarjeta no se mostrará." : undefined}>
          {(a) => <input {...a} value={card.location} maxLength={40} onChange={(e) => set({ location: e.target.value })} className={inputCls} />}
        </Field>
        <Field label="Breve descripción" hint={`${card.bio.length}/${MAX_BIO} · pensala para romper el hielo`}>
          {(a) => <textarea {...a} rows={4} maxLength={MAX_BIO} value={card.bio} onChange={(e) => set({ bio: e.target.value })} className={inputCls + " resize-none"} />}
        </Field>

        {groups.map((g) => (
          <fieldset key={g.title}>
            <legend className="mb-2 text-sm font-semibold">{g.title}</legend>
            <div className="flex flex-wrap gap-2">
              {g.items.map((t) => <Chip key={t} selected={card.tags.includes(t)} onClick={() => toggle(t)}>{card.tags.includes(t) && <Check size={14} aria-hidden />}{t}</Chip>)}
            </div>
          </fieldset>
        ))}

        <div className="flex items-center justify-end gap-3">
          {dirty && <span className="text-sm text-warn" role="status">Cambios sin guardar</span>}
          <button type="submit" className={primaryBtn}><Save size={18} aria-hidden /> Guardar tarjeta</button>
        </div>
      </form>

      <aside className="order-1 lg:sticky lg:top-20 lg:order-2 lg:self-start" aria-label="Vista previa en vivo">
        <p className="mb-2 text-center text-sm font-semibold text-ink-muted">Vista previa en vivo</p>
        <DiscoverCardPreview card={{ ...card, location: settings.location === "hidden" ? "" : card.location }} />
        <p className="mt-2 text-center text-xs text-ink-muted">Tocá izquierda o derecha de la tarjeta para cambiar de foto.</p>
      </aside>
    </div>
  )
}
