import * as React from "react"
import { Search, UserCheck, UserPlus } from "lucide-react"
import { Modal } from "@/components/profile/Modal"
import { UserAvatar } from "@/components/blocks/UserAvatar"
import { inputCls } from "@/components/blocks/Field"
import { cn } from "@/lib/utils"
import type { Person } from "@/store/useProfileExtrasStore"

/** Lista de seguidores / siguiendo con buscador y botón seguir / dejar de seguir. */
export function FollowModal({
  open, onClose, title, people, initiallyFollowing, onUnfollow,
}: { open: boolean; onClose: () => void; title: string; people: Person[]; initiallyFollowing: boolean; onUnfollow?: (id: string) => void }) {
  const [q, setQ] = React.useState("")
  const [on, setOn] = React.useState<Record<string, boolean>>({})
  const isOn = (id: string) => on[id] ?? initiallyFollowing
  const list = people.filter((p) => (p.name + p.handle).toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="relative mb-3">
        <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
        <input type="search" aria-label="Buscar usuarios" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" className={inputCls + " pl-9"} />
      </div>
      <ul className="space-y-1">
        {list.map((p) => {
          const following = isOn(p.id)
          return (
            <li key={p.id} className="flex items-center gap-3 rounded-xl p-2 hover:bg-edge/5">
              <UserAvatar name={p.name} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{p.name}</p>
                <p className="truncate text-sm text-ink-muted">@{p.handle}</p>
              </div>
              <button type="button" aria-pressed={following}
                onClick={() => { setOn((s) => ({ ...s, [p.id]: !following })); if (following && initiallyFollowing) onUnfollow?.(p.id) }}
                className={cn("inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
                  following ? "border-edge/20 bg-glass text-ink-soft hover:border-love/40 hover:text-love" : "border-brand/40 bg-brand/15 text-brand hover:bg-brand/25")}>
                {following ? <><UserCheck size={16} aria-hidden /> Siguiendo</> : <><UserPlus size={16} aria-hidden /> Seguir</>}
              </button>
            </li>
          )
        })}
        {!list.length && <li className="py-6 text-center text-ink-muted">Nadie coincide con “{q}”.</li>}
      </ul>
    </Modal>
  )
}
