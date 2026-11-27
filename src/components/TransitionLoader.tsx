"use client"

import * as React from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { PawPrint } from "lucide-react"

export interface TransitionSpec {
  /** Cambia en cada transición para reiniciar la barra de progreso. */
  id: number
  message: string
  /** Duración visible en ms. */
  duration: number
}

/** Pasos de la navegación que muestran transición: [desde, hacia] → mensaje y duración. */
export function transitionFor(from: string, to: string): Omit<TransitionSpec, "id"> | null {
  if (from === "/" && to.startsWith("/auth"))
    return { duration: 600, message: "Abriendo portal de acceso..." }
  if (from.startsWith("/auth") && to.startsWith("/onboarding"))
    return { duration: 750, message: "Preparando la creación de tu identidad..." }
  if (from.startsWith("/onboarding") && to === "/app/feed")
    return { duration: 900, message: "Configurando tu perfil y conectando con tu manada..." }
  return null
}

/**
 * Velo de cristal esmerilado con emblema pulsante y barra fina de progreso.
 * Se oculta solo cuando termina `duration`; no toca rutas ni stores.
 */
export function TransitionLoader({ spec, onDone }: { spec: TransitionSpec | null; onDone: () => void }) {
  const reduce = useReducedMotion()

  React.useEffect(() => {
    if (!spec) return
    const t = window.setTimeout(onDone, spec.duration)
    return () => window.clearTimeout(t)
  }, [spec, onDone])

  return (
    <AnimatePresence>
      {spec && (
        <motion.div
          key="transition-loader"
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 backdrop-blur-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.2 }}
        >
          <div className="flex w-[min(88vw,380px)] flex-col items-center gap-5 rounded-3xl border border-white/30 bg-white/10 px-8 py-9 text-center shadow-2xl backdrop-blur-xl">
            <div className="relative flex h-16 w-16 items-center justify-center">
              {!reduce && (
                <motion.span
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-teal-300/40"
                  animate={{ scale: [1, 1.5, 1], opacity: [0.6, 0, 0.6] }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                />
              )}
              <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-teal-200/60 bg-teal-300/25 text-teal-100 shadow-[0_0_28px_rgba(94,234,212,0.55)]">
                <PawPrint size={26} aria-hidden />
              </div>
            </div>
            <p className="text-sm font-medium leading-snug text-white">{spec.message}</p>
            <div className="h-0.5 w-full overflow-hidden rounded-full bg-white/20">
              <motion.div
                key={spec.id}
                className="h-full rounded-full bg-gradient-to-r from-teal-200 via-cyan-200 to-teal-300"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: spec.duration / 1000, ease: "linear" }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
