import * as React from "react"
import { cn } from "@/lib/utils"

/** Avatar circular: imagen real con fallback a iniciales si falta o falla la carga. */
export function UserAvatar({ name, src, className, children }: { name: string; src?: string; className?: string; children?: React.ReactNode }) {
  const [failed, setFailed] = React.useState(false)
  React.useEffect(() => setFailed(false), [src])
  return (
    <span className={cn("relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-brand/20 bg-brand/15 text-sm font-semibold text-brand", className)}>
      {src && !failed ? (
        <img src={src} alt={`Avatar de ${name}`} onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : (
        children ?? name.trim().slice(0, 2).toUpperCase()
      )}
    </span>
  )
}
