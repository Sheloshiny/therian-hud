import * as React from "react"
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom"
import { Navbar } from "@/components/blocks/Navbar"
import { MobileGlassDock } from "@/components/layout/MobileGlassDock"
import { AmbientBackground } from "@/components/blocks/AmbientBackground"
import { usePrivacyMode } from "@/components/providers/PrivacyModeProvider"
import { Toaster } from "@/components/ui/toaster"
import { TransitionLoader, transitionFor, type TransitionSpec } from "@/components/TransitionLoader"
import { useAuthStore } from "@/store/useAuthStore"
import Terms from "@/pages/Terms";

const Landing = React.lazy(() => import("./pages/Landing").then((m) => ({ default: m.Landing })))
const Auth = React.lazy(() => import("./pages/Auth").then((m) => ({ default: m.Auth })))
const Onboarding = React.lazy(() => import("./pages/Onboarding").then((m) => ({ default: m.Onboarding })))
const Dashboard = React.lazy(() => import("./pages/Dashboard").then((m) => ({ default: m.Dashboard })))

/** Destino lógico tras autenticarse: onboarding si falta el perfil, app si ya existe. */
function useHome() {
  const profile = useAuthStore((s) => s.profile)
  return profile ? "/app/feed" : "/onboarding/step/1"
}

function GuestOnly({ children }: { children: React.ReactElement }) {
  const user = useAuthStore((s) => s.user)
  const home = useHome()
  return user ? <Navigate to={home} replace /> : children
}

function RequireUser({ children }: { children: React.ReactElement }) {
  const user = useAuthStore((s) => s.user)
  const location = useLocation()
  return user ? children : <Navigate to="/auth/login" replace state={{ from: location.pathname }} />
}

function RequireProfile({ children }: { children: React.ReactElement }) {
  const profile = useAuthStore((s) => s.profile)
  return profile ? children : <Navigate to="/onboarding/step/1" replace />
}

/** Lleva el scroll arriba en cada cambio de ruta (incluye los pasos del onboarding, que son rutas). */
function ScrollToTop() {
  const { pathname } = useLocation()
  React.useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [pathname])
  return null
}

export default function App() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { mode } = usePrivacyMode()
  const inApp = pathname.startsWith("/app")
  const { user, profile, login, logout } = useAuthStore()

  // Transición de cristal en los 3 cambios principales (Landing→Auth, Auth→Onboarding, Onboarding→feed).
  const [transition, setTransition] = React.useState<TransitionSpec | null>(null)
  const prevPath = React.useRef(pathname)
  React.useLayoutEffect(() => {
    const spec = transitionFor(prevPath.current, pathname)
    prevPath.current = pathname
    if (spec) setTransition((t) => ({ ...spec, id: (t?.id ?? 0) + 1 }))
  }, [pathname])
  const endTransition = React.useCallback(() => setTransition(null), [])

  // Landing recibe onLogin: entra con una cuenta demo (mock adapter) y va a su destino.
  const onLogin = () => {
    login("alex@demo.local")
    navigate(useAuthStore.getState().profile ? "/app/feed" : "/onboarding/step/1")
  }
  const onLogout = () => {
    logout()
    navigate("/")
  }

  return (
    <>
      <ScrollToTop />
      <Toaster />
      <TransitionLoader spec={transition} onDone={endTransition} />
      {(inApp || pathname.startsWith("/onboarding")) && <AmbientBackground fetish={mode === "fetish"} />}
      <Navbar user={user ? { name: user.name, avatar: profile?.avatar ?? undefined } : null} onLogout={onLogout} />
      <React.Suspense fallback={<p className="p-8 text-center text-white/70">Cargando…</p>}>
        <Routes>
          <Route path="/" element={<Landing onLogin={onLogin} />} />
          <Route path="/terms" element={<Terms />} />

          <Route path="/auth" element={<Navigate to="/auth/login" replace />} />
          <Route path="/auth/:view" element={<GuestOnly><Auth /></GuestOnly>} />

          <Route path="/onboarding" element={<Navigate to="/onboarding/step/1" replace />} />
          <Route path="/onboarding/step/:step" element={<RequireUser><Onboarding /></RequireUser>} />

          <Route path="/app" element={<Navigate to="/app/feed" replace />} />
          <Route
            path="/app/:section"
            element={
              <RequireUser>
                <RequireProfile>
                  <Dashboard />
                </RequireProfile>
              </RequireUser>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </React.Suspense>
      {inApp && user && profile && <MobileGlassDock />}
    </>
  )
}
