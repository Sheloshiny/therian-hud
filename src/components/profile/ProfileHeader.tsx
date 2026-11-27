import * as React from "react"
import { Camera, IdCard, Pencil, PawPrint } from "lucide-react"
import { toast } from "sonner"
import { useAuthStore } from "@/store/useAuthStore"
import { usePrivacyMode } from "@/components/providers/PrivacyModeProvider"
import { BANNERS, type ProfileExtras } from "@/store/useProfileExtrasStore"
import { RING_CLS, EditProfileModal, type EditPayload } from "@/components/profile/EditProfileModal"
import { FollowModal } from "@/components/profile/FollowModal"
import { HighlightsBar } from "@/components/profile/HighlightsBar"
import { ageFrom, SPECIES, type Profile } from "@/lib/profile"
import { ghostBtn, primaryBtn } from "@/components/blocks/Field"
import { cn } from "@/lib/utils"

interface Props {
  profile: Profile
  extras: ProfileExtras
  postCount: number
  onExtras: (p: Partial<ProfileExtras>) => void
  onOpenCard: () => void
}

export function ProfileHeader({ profile, extras, postCount, onExtras, onOpenCard }: Props) {
  const { mode } = usePrivacyMode()
  const [editing, setEditing] = React.useState(false)
  const [list, setList] = React.useState<"followers" | "following" | null>(null)
  const banner = BANNERS.find((b) => b.id === extras.bannerId) ?? BANNERS[0]
  const speciesLabel = extras.badge || SPECIES.find((s) => s.id === profile.species[0])?.label

  const save = ({ profile: p, extras: x }: EditPayload) => {
    if (p) useAuthStore.setState((s) => {
      const next = { ...(s.profile as Profile), ...p }
      return { profile: next, profiles: s.user ? { ...s.profiles, [s.user.email]: next } : s.profiles, user: s.user && p.fursonaName ? { ...s.user, name: p.fursonaName } : s.user }
    })
    onExtras(x)
    toast.success("Perfil actualizado")
  }

  const metric = "flex flex-col items-center rounded-xl px-4 py-2 text-center transition-colors hover:bg-edge/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"

  return (
    <header className="overflow-hidden rounded-2xl border border-edge/10 bg-glass text-ink backdrop-blur-sm md:backdrop-blur-xl">
      <div className={cn("relative h-36 bg-gradient-to-r sm:h-44", extras.bannerKind === "gradient" && banner.cls)}>
        {extras.bannerKind === "image" && extras.bannerImage && <img src={extras.bannerImage} alt="" className="h-full w-full object-cover" />}
        <button type="button" onClick={() => setEditing(true)} aria-label="Cambiar portada" className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
          <Camera size={18} aria-hidden />
        </button>
      </div>

      <div className="px-5 pb-5">
        <div className="-mt-12 flex flex-wrap items-end justify-between gap-3">
          <button type="button" onClick={() => setEditing(true)} aria-label="Editar avatar"
            className={cn("relative z-10 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 bg-glass-pop text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60", RING_CLS[extras.ring])}>
            {profile.avatar ? <img src={profile.avatar} alt={`Avatar de ${profile.fursonaName}`} className="h-full w-full object-cover" /> : <PawPrint size={38} aria-hidden />}
          </button>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onOpenCard} className={primaryBtn}><IdCard size={18} aria-hidden /> Mi Tarjeta Descubrir</button>
            <button type="button" onClick={() => setEditing(true)} className={ghostBtn}><Pencil size={16} aria-hidden /> Editar perfil</button>
          </div>
        </div>

        <div className="mt-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-3xl leading-tight">{profile.fursonaName}</h2>
            {speciesLabel && <span className="inline-flex items-center gap-1 rounded-full border border-brand/30 bg-brand/15 px-2.5 py-0.5 text-xs font-semibold text-brand"><PawPrint size={12} aria-hidden /> {speciesLabel}</span>}
            {mode === "fetish" && <span className="rounded-full border border-love/40 bg-love/15 px-2 py-0.5 text-xs font-bold text-love">+18</span>}
          </div>
          <p className="text-ink-muted">@{extras.username} · {profile.pronouns.join("/") || "sin pronombres"} · {ageFrom(profile.birthDate)} años</p>
          <p className={cn("mt-2 max-w-prose", !extras.bio && "italic text-ink-faint")}>{extras.bio || "Todavía no escribiste tu bio. Tocá “Editar perfil”."}</p>
        </div>

        <div className="mt-4 flex gap-1 border-y border-edge/10 py-2">
          <div className={metric}><span className="text-xl font-bold">{postCount}</span><span className="text-xs text-ink-muted">Publicaciones</span></div>
          <button type="button" onClick={() => setList("followers")} className={metric}><span className="text-xl font-bold">{extras.followers.length}</span><span className="text-xs text-ink-muted">Seguidores</span></button>
          <button type="button" onClick={() => setList("following")} className={metric}><span className="text-xl font-bold">{extras.following.length}</span><span className="text-xs text-ink-muted">Siguiendo</span></button>
        </div>

        <div className="mt-4"><HighlightsBar highlights={extras.highlights} onChange={(h) => onExtras({ highlights: h })} /></div>
      </div>

      <EditProfileModal open={editing} onClose={() => setEditing(false)} profile={profile} extras={extras} onSave={save} />
      <FollowModal open={list === "followers"} onClose={() => setList(null)} title="Seguidores" people={extras.followers} initiallyFollowing={false} />
      <FollowModal open={list === "following"} onClose={() => setList(null)} title="Siguiendo" people={extras.following} initiallyFollowing />
    </header>
  )
}
