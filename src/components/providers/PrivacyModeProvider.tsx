"use client"

import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo } from "react"
import { toast } from "sonner"
import { usePrivacyStore, type PrivacyMode } from "@/store/usePrivacyStore"
import { useAuthStore } from "@/store/useAuthStore"
import { useOnboardingStore } from "@/store/useOnboardingStore"
import { isAdult } from "@/lib/profile"

interface PrivacyCtx {
  mode: PrivacyMode
  /** false si el usuario es menor de 18 (el modo fetichista queda bloqueado). */
  canUseFetish: boolean
  toggleMode: () => void
  setMode: (mode: PrivacyMode) => void
}

const PrivacyModeContext = createContext<PrivacyCtx | null>(null)

export function PrivacyModeProvider({ children }: { children: React.ReactNode }) {
  const mode = usePrivacyStore((s) => s.mode)
  const rawSet = usePrivacyStore((s) => s.setMode)
  const profileBirth = useAuthStore((s) => s.profile?.birthDate)
  const draftBirth = useOnboardingStore((s) => s.draft.birthDate)
  // El modo +18 exige fecha de nacimiento (del perfil, o del borrador durante el onboarding).
  const birthDate = profileBirth ?? draftBirth
  const canUseFetish = isAdult(birthDate)

  const setMode = useCallback(
    (next: PrivacyMode) => {
      if (next === "fetish" && !canUseFetish) {
        toast.error("El Modo Fetichista (+18) requiere un perfil verificado como mayor de edad.")
        return
      }
      rawSet(next)
    },
    [canUseFetish, rawSet],
  )

  const toggleMode = useCallback(
    () => setMode(usePrivacyStore.getState().mode === "standard" ? "fetish" : "standard"),
    [setMode],
  )

  // Si el perfil no es adulto, nunca puede quedar en modo fetish (p. ej. localStorage editado).
  useEffect(() => {
    if (mode === "fetish" && !canUseFetish) rawSet("standard")
  }, [mode, canUseFetish, rawSet])

  // Tokens CSS: [data-theme="fetish"] activa el cross-fade de 600ms definido en index.css.
  useLayoutEffect(() => {
    const root = document.documentElement
    if (mode === "fetish" && canUseFetish) root.setAttribute("data-theme", "fetish")
    else root.removeAttribute("data-theme")
  }, [mode, canUseFetish])

  // Sincronización entre pestañas.
  useEffect(() => {
    const bc = new BroadcastChannel("privacy-mode")
    bc.onmessage = (e) => {
      const next = e.data?.mode as PrivacyMode | undefined
      if (next && next !== usePrivacyStore.getState().mode) rawSet(next)
    }
    let prev = usePrivacyStore.getState().mode
    const unsub = usePrivacyStore.subscribe((s) => {
      if (s.mode !== prev) {
        prev = s.mode
        bc.postMessage({ mode: s.mode })
      }
    })
    return () => {
      unsub()
      bc.close()
    }
  }, [rawSet])

  const value = useMemo(() => ({ mode, canUseFetish, toggleMode, setMode }), [mode, canUseFetish, toggleMode, setMode])
  return <PrivacyModeContext.Provider value={value}>{children}</PrivacyModeContext.Provider>
}

export function usePrivacyMode() {
  const ctx = useContext(PrivacyModeContext)
  if (!ctx) throw new Error("usePrivacyMode debe usarse dentro de PrivacyModeProvider")
  return ctx
}

export function PrivacyGate({
  mode,
  children,
  fallback = null,
}: {
  mode: PrivacyMode
  children: React.ReactNode
  fallback?: React.ReactNode
}) {
  const { mode: current } = usePrivacyMode()
  return <>{current === mode ? children : fallback}</>
}
