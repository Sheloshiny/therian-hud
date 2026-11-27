import { cn } from "@/lib/utils"

/**
 * Fondo unificado (Onboarding y /app/*).
 * Modo estándar: aguamarina claro, igual que el Inicio. Modo fetichista: base oscura con halos fucsia y rosa.
 * Ambas capas conviven y se fusionan con la transición de 600 ms.
 */
export function AmbientBackground({ fetish = false }: { fetish?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-canvas">
      {/* Claro (estándar) */}
      <div className={cn("absolute inset-0 transition-opacity duration-[600ms]", fetish ? "opacity-0" : "opacity-100")}>
        <div className="absolute inset-0 bg-gradient-to-br from-teal-200 via-cyan-100 to-emerald-100" />
        <div className="absolute left-1/4 top-1/4 h-72 w-72 rounded-full bg-teal-300/40 blur-3xl" />
        <div className="absolute right-1/4 top-3/4 h-96 w-96 rounded-full bg-sky-200/50 blur-3xl" />
        <div className="absolute bottom-1/4 left-1/2 h-80 w-80 rounded-full bg-teal-300/40 blur-3xl" />
      </div>
      {/* Oscuro (fetichista) */}
      <div className={cn("absolute inset-0 transition-opacity duration-[600ms]", fetish ? "opacity-100" : "opacity-0")}>
        <div className="absolute inset-0 bg-gradient-to-b from-[#05020A] via-[#0A0414] to-[#05020A]" />
        <div className="absolute -left-[10%] -top-[15%] h-[60vmax] w-[60vmax] rounded-full bg-violet-600/[0.16] blur-[110px]" />
        <div className="absolute -right-[10%] top-[35%] h-[50vmax] w-[50vmax] rounded-full bg-fuchsia-700/[0.09] blur-[120px]" />
        <div className="absolute -bottom-[20%] left-[20%] h-[45vmax] w-[45vmax] rounded-full bg-rose-700/[0.13] blur-[120px]" />
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 70% 70% at 50% 50%, transparent 35%, rgba(0,0,0,0.7) 100%)" }} />
      </div>
    </div>
  )
}
