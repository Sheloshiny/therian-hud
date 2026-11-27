import * as React from "react"
import { Navigate } from "react-router-dom"
import { useAuthStore } from "@/store/useAuthStore"
import { useExtras } from "@/store/useProfileExtrasStore"
import { usePrivacyMode } from "@/components/providers/PrivacyModeProvider"
import { ProfileHeader } from "@/components/profile/ProfileHeader"
import { ProfileWall, type ProfileTab } from "@/components/profile/ProfileWall"

/** /app/profile — cabecera estilo Instagram, muro estilo Facebook y creador de tarjeta para Descubrir. */
export function Profile() {
  const user = useAuthStore((s) => s.user)
  const profile = useAuthStore((s) => s.profile)
  const { mode } = usePrivacyMode() // el tema (estándar / +18) llega por tokens; el modo se muestra en el badge
  const { extras, update } = useExtras(user?.email, profile?.fursonaName ?? "")
  const [tab, setTab] = React.useState<ProfileTab>("wall")
  if (!profile) return <Navigate to="/onboarding/step/1" replace />
  return (
    <div className="space-y-4" data-mode={mode}>
      <ProfileHeader profile={profile} extras={extras} postCount={extras.posts.length} onExtras={update} onOpenCard={() => { setTab("card"); document.getElementById("profile-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }) }} />
      <ProfileWall profile={profile} extras={extras} onExtras={update} tab={tab} onTab={setTab} />
    </div>
  )
}
