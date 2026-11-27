import * as React from "react"
import { Check, ImagePlus } from "lucide-react"
import { toast } from "sonner"
import { Modal } from "@/components/profile/Modal"
import { ImageAdder } from "@/components/profile/ImageAdder"
import { Field, inputCls, primaryBtn, ghostBtn } from "@/components/blocks/Field"
import { BANNERS, RINGS, type ProfileExtras } from "@/store/useProfileExtrasStore"
import { PRONOUNS, SPECIES, type Profile } from "@/lib/profile"
import { cn } from "@/lib/utils"

export const RING_CLS: Record<(typeof RINGS)[number], string> = {
  brand: "border-brand shadow-[0_0_28px_rgb(var(--brand)/0.45)]",
  violet: "border-violet-400 shadow-[0_0_28px_rgba(167,139,250,0.5)]",
  amber: "border-amber-400 shadow-[0_0_28px_rgba(251,191,36,0.45)]",
  rose: "border-rose-400 shadow-[0_0_28px_rgba(251,113,133,0.5)]",
}
const RING_DOT: Record<(typeof RINGS)[number], string> = { brand: "bg-brand", violet: "bg-violet-400", amber: "bg-amber-400", rose: "bg-rose-400" }

export interface EditPayload { profile: Partial<Profile>; extras: Partial<ProfileExtras> }

export function EditProfileModal({
  open, onClose, profile, extras, onSave,
}: { open: boolean; onClose: () => void; profile: Profile; extras: ProfileExtras; onSave: (p: EditPayload) => void }) {
  const [name, setName] = React.useState(profile.fursonaName)
  const [username, setUsername] = React.useState(extras.username)
  const [pronouns, setPronouns] = React.useState(profile.pronouns.join("/"))
  const [badge, setBadge] = React.useState(extras.badge || (profile.species[0] ? SPECIES.find((s) => s.id === profile.species[0])?.label ?? "" : ""))
  const [bio, setBio] = React.useState(extras.bio)
  const [bannerKind, setBannerKind] = React.useState(extras.bannerKind)
  const [bannerId, setBannerId] = React.useState(extras.bannerId)
  const [bannerImage, setBannerImage] = React.useState(extras.bannerImage)
  const [ring, setRing] = React.useState(extras.ring)
  const [avatar, setAvatar] = React.useState(profile.avatar)

  React.useEffect(() => {
    if (!open) return
    setName(profile.fursonaName); setUsername(extras.username); setPronouns(profile.pronouns.join("/"))
    setBadge(extras.badge || (SPECIES.find((s) => s.id === profile.species[0])?.label ?? "")); setBio(extras.bio)
    setBannerKind(extras.bannerKind); setBannerId(extras.bannerId); setBannerImage(extras.bannerImage); setRing(extras.ring); setAvatar(profile.avatar)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const save = () => {
    if (!name.trim()) return toast.error("El nombre no puede estar vacío.")
    const clean = username.trim().replace(/^@/, "").toLowerCase().replace(/[^a-z0-9_.]+/g, "_")
    onSave({
      profile: { fursonaName: name.trim(), pronouns: pronouns.split(/[\/,]/).map((x) => x.trim()).filter(Boolean), avatar },
      extras: { username: clean || extras.username, badge: badge.trim(), bio: bio.trim().slice(0, 160), bannerKind, bannerId, bannerImage, ring },
    })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Editar perfil" wide>
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre">{(a) => <input {...a} value={name} onChange={(e) => setName(e.target.value)} maxLength={30} className={inputCls} />}</Field>
          <Field label="Usuario">{(a) => <input {...a} value={username} onChange={(e) => setUsername(e.target.value)} maxLength={24} className={inputCls} placeholder="@usuario" />}</Field>
          <Field label="Pronombres" hint="Separados por / (ej.: él/elle)">{(a) => <input {...a} list="pronombres" value={pronouns} onChange={(e) => setPronouns(e.target.value)} className={inputCls} />}</Field>
          <Field label="Badge de especie / identidad">{(a) => <input {...a} value={badge} onChange={(e) => setBadge(e.target.value)} maxLength={24} className={inputCls} placeholder="Lobo · Therian" />}</Field>
        </div>
        <datalist id="pronombres">{PRONOUNS.map((p) => <option key={p} value={p} />)}</datalist>
        <Field label="Bio" hint={`${bio.length}/160`}>{(a) => <textarea {...a} value={bio} maxLength={160} rows={3} onChange={(e) => setBio(e.target.value)} className={inputCls + " resize-none"} placeholder="Contale a la manada quién sos." />}</Field>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Banner</legend>
          <div className="flex flex-wrap gap-2">
            {BANNERS.map((b) => (
              <button key={b.id} type="button" aria-label={`Degradado ${b.label}`} aria-pressed={bannerKind === "gradient" && bannerId === b.id}
                onClick={() => { setBannerKind("gradient"); setBannerId(b.id) }}
                className={cn("flex h-11 w-20 items-center justify-center rounded-lg bg-gradient-to-r text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60", b.cls, bannerKind === "gradient" && bannerId === b.id ? "ring-2 ring-ink" : "opacity-80 hover:opacity-100")}>
                {bannerKind === "gradient" && bannerId === b.id && <Check size={18} aria-hidden />}
              </button>
            ))}
            <button type="button" aria-pressed={bannerKind === "image"} onClick={() => bannerImage && setBannerKind("image")}
              className={cn("flex h-11 items-center gap-1.5 rounded-lg border px-3 text-sm", bannerKind === "image" ? "border-brand bg-brand/15 text-brand" : "border-edge/15 text-ink-soft")}>
              <ImagePlus size={16} aria-hidden /> Imagen de portada
            </button>
          </div>
          <div className="mt-2"><ImageAdder multiple={false} max={1} onAdd={(u) => { setBannerImage(u[0]); setBannerKind("image") }} /></div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Avatar</legend>
          <ImageAdder multiple={false} max={1} onAdd={(u) => setAvatar(u[0])} />
          <p className="mb-1.5 mt-3 text-sm font-semibold" id="ring-l">Borde luminoso</p>
          <div className="flex gap-2" role="radiogroup" aria-labelledby="ring-l">
            {RINGS.map((r) => (
              <button key={r} type="button" role="radio" aria-checked={ring === r} aria-label={`Borde ${r}`} onClick={() => setRing(r)}
                className={cn("flex h-10 w-10 items-center justify-center rounded-full border-2 border-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60", ring === r && "border-ink")}>
                <span className={cn("h-6 w-6 rounded-full", RING_DOT[r])} />
              </button>
            ))}
          </div>
        </fieldset>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ghostBtn}>Cancelar</button>
          <button type="button" onClick={save} className={primaryBtn}>Guardar cambios</button>
        </div>
      </div>
    </Modal>
  )
}
