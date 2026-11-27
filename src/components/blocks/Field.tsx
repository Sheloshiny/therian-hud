import * as React from "react"
import { cn } from "@/lib/utils"

export const inputCls =
  "w-full min-h-11 rounded-lg border border-edge/10 bg-glass-field px-3 py-2 text-base text-ink placeholder:text-ink-faint backdrop-blur-md transition-colors focus-visible:border-brand/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 aria-[invalid=true]:border-red-400/70 [color-scheme:dark]"

/** Botón principal unificado: coral -> violeta, con destello aguamarina al hover. */
export const primaryBtn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-cta-a to-cta-b px-5 py-2 text-base font-semibold text-white shadow-[0_4px_20px_rgba(220,38,38,0.28),0_2px_8px_rgba(124,58,237,0.22)] transition-all hover:-translate-y-0.5 hover:shadow-[0_0_0_1px_rgba(45,212,191,0.55),0_10px_32px_rgba(45,212,191,0.28),0_4px_12px_rgba(192,38,211,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/70 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"

export const ghostBtn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-edge/15 bg-glass-field px-5 py-2 text-base font-medium text-ink backdrop-blur-md transition-colors hover:border-brand/30 hover:bg-brand/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:cursor-not-allowed disabled:opacity-40"

/** Superficies de cristal compartidas (Onboarding y /app/*). */
export const glassCard = "rounded-2xl border border-edge/10 bg-glass backdrop-blur-lg text-ink"

export function Field({
  label,
  error,
  hint,
  className,
  children,
}: {
  label: string
  error?: string
  hint?: string
  className?: string
  /** Recibe los ids para enlazar label / error / hint por ARIA. */
  children: (a: { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined }) => React.ReactNode
}) {
  const id = React.useId()
  const descId = error || hint ? `${id}-d` : undefined
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": descId })}
      {(error || hint) && (
        <p id={descId} role={error ? "alert" : undefined} className={cn("text-sm", error ? "text-danger" : "text-ink-muted")}>
          {error ?? hint}
        </p>
      )}
    </div>
  )
}

/** Chip seleccionable (checkbox visual accesible). */
export function Chip({
  selected,
  onClick,
  children,
  disabled,
}: {
  selected: boolean
  onClick: () => void
  children: React.ReactNode
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:opacity-40",
        selected ? "border-brand/50 bg-brand/15 text-brand shadow-[0_0_18px_rgba(45,212,191,0.18)]" : "border-edge/10 bg-glass-field text-ink-soft hover:border-brand/30 hover:text-ink",
      )}
    >
      {children}
    </button>
  )
}
