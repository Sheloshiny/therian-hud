"use client"

import { PawPrint } from "lucide-react"
import { motion } from "framer-motion"
import { usePrivacyMode } from "@/components/providers/PrivacyModeProvider"
import { cn } from "@/lib/utils"

interface PawSwitchProps {
  className?: string
  size?: "sm" | "md" | "lg"
}

const DIM = { sm: 40, md: 56, lg: 72 } as const

/** Interruptor de privacidad (Patita Switch). Estado inicial: standard. */
export function PawSwitch({ className, size = "md" }: PawSwitchProps) {
  const { mode, toggleMode, canUseFetish } = usePrivacyMode()
  const on = mode === "fetish"
  const px = DIM[size]
  const label = on ? "Desactivar Modo Fetichista, volver a Modo Estándar" : "Activar Modo Fetichista (+18)"

  return (
    <motion.button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      title={!canUseFetish && !on ? "Disponible solo para mayores de 18" : label}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.92 }}
      onClick={toggleMode}
      style={{ width: px, height: px }}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-[600ms]",
        on ? "border-brand bg-[#1E0536] text-brand shadow-[0_0_18px_rgb(var(--brand)/0.45)]" : "border-brand/40 bg-white text-brand",
        !canUseFetish && !on && "opacity-60",
        className,
      )}
    >
      {on && (
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full border-2 border-brand-2"
          animate={{ scale: [1, 1.35], opacity: [0.7, 0] }}
          transition={{ repeat: Infinity, duration: 1.8, ease: "easeOut" }}
        />
      )}
      <motion.span
        animate={{ rotate: on ? -18 : 0, scale: on ? 1.15 : 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 18 }}
        className="flex"
      >
        <PawPrint size={px * 0.5} strokeWidth={2.2} fill={on ? "currentColor" : "none"} />
      </motion.span>
    </motion.button>
  )
}
