"use client"

import * as React from "react"
import { useNavigate } from "react-router-dom"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import {
  ArrowLeftRight, Check, ChevronDown, Eye, EyeOff, FileText, KeyRound, LogOut, MapPin, PawPrint, ShieldCheck, Shield,
  User, UserCheck, Users, Lock, X, AlertCircle, CheckCircle2,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { createPortal } from "react-dom"
import { useAuthStore } from "@/store/useAuthStore"
import { useOnboardingStore } from "@/store/useOnboardingStore"
import {
  useAccountSettings, useAccountSettingsStore, type LocationPrivacy, type ProfileVisibility,
} from "@/store/useAccountSettingsStore"
import { isAdult } from "@/lib/profile"

export const DEMO_ACCOUNTS = ["alex@demo.local", "luna@demo.local", "kitsu@demo.local"] as const

interface UserDropdownMenuProps {
  user: { name: string; avatar?: string }
  onLogout: () => void
  /** Tono de la barra (el menú siempre es cristal oscuro; esto solo ajusta el botón disparador). */
  light: boolean
}

type ModalKind = "security" | "password" | "accounts" | null

const ITEM =
  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300/60"

export function UserDropdownMenu({ user, onLogout, light }: UserDropdownMenuProps) {
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const [open, setOpen] = React.useState(false)
  const [modal, setModal] = React.useState<ModalKind>(null)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const menuId = React.useId()

  // Cierre al hacer clic afuera o presionar Escape.
  React.useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener("pointerdown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  const go = (to: string) => {
    setOpen(false)
    navigate(to)
  }
  const closeModal = React.useCallback(() => setModal(null), [])
  const openModal = (m: ModalKind) => {
    setOpen(false)
    setModal(m)
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex items-center gap-2 rounded-full border py-1 pl-1 pr-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60 md:pr-3",
          light
            ? "border-slate-900/10 bg-white/60 text-slate-900 hover:bg-white/90"
            : "border-white/10 bg-white/[0.05] text-white hover:bg-white/10",
        )}
      >
        <Avatar src={user.avatar} name={user.name} light={light} />
        <span className="hidden max-w-[9rem] truncate md:block">{user.name}</span>
        <ChevronDown size={16} aria-hidden className={cn("transition-transform", open && "rotate-180")} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label="Menú de usuario"
            initial={reduce ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 top-full z-50 mt-2 w-64 origin-top-right rounded-2xl border border-white/15 bg-[#0D101B]/95 p-1.5 text-white shadow-2xl backdrop-blur-xl"
          >
            <div className="px-3 pb-2 pt-2">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-white/50">Tu cuenta</p>
            </div>
            <Sep />
            <MenuItem icon={User} onClick={() => go("/app/profile")}>Mi perfil</MenuItem>
            <MenuItem icon={Shield} onClick={() => openModal("security")}>Seguridad y privacidad</MenuItem>
            <MenuItem icon={KeyRound} onClick={() => openModal("password")}>Cambiar contraseña</MenuItem>
            <MenuItem icon={ArrowLeftRight} onClick={() => openModal("accounts")}>Cambiar de cuenta</MenuItem>
            <MenuItem icon={FileText} onClick={() => go("/terms")}>Términos y condiciones</MenuItem>
            <Sep />
            <button
              type="button"
              role="menuitem"
              onClick={() => { setOpen(false); onLogout() }}
              className={cn(ITEM, "text-rose-400 hover:bg-rose-500/10 hover:text-rose-300")}
            >
              <LogOut size={18} aria-hidden /> Cerrar sesión
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <SecurityModal open={modal === "security"} onClose={closeModal} />
      <PasswordModal open={modal === "password"} onClose={closeModal} />
      <AccountsModal open={modal === "accounts"} onClose={closeModal} />
    </div>
  )
}

function Sep() {
  return <div role="separator" className="my-1.5 border-t border-white/10" />
}

function MenuItem({ icon: Icon, onClick, children }: { icon: typeof User; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className={ITEM}>
      <Icon size={18} aria-hidden className="text-teal-300" /> {children}
    </button>
  )
}

function Avatar({ src, name, light }: { src?: string; name: string; light: boolean }) {
  return src ? (
    <img src={src} alt="" className="h-8 w-8 rounded-full border border-white/40 object-cover" />
  ) : (
    <span className={cn("flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold", light ? "border-teal-600/25 bg-teal-400/20 text-teal-800" : "border-teal-300/25 bg-teal-400/15 text-teal-100")}>
      {name.slice(0, 1).toUpperCase() || <PawPrint size={14} aria-hidden />}
    </span>
  )
}

/* ── Modal de cristal compartido (portal propio: sin dependencias extra) ── */
function GlassModal({
  open, onClose, title, description, icon: Icon, children,
}: {
  open: boolean; onClose: () => void; title: string; description: string; icon: typeof User; children: React.ReactNode
}) {
  const titleId = React.useId()
  const descId = React.useId()
  const panelRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!open) return
    const prevFocus = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    panelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); return }
      if (e.key !== "Tab" || !panelRef.current) return
      // Trampa de foco dentro del modal.
      const f = panelRef.current.querySelectorAll<HTMLElement>('button, input, [href], [tabindex]:not([tabindex="-1"])')
      if (!f.length) return
      const first = f[0], last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = prevOverflow
      prevFocus?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className="relative grid max-h-[90vh] w-full max-w-md gap-5 overflow-y-auto rounded-2xl border border-white/15 bg-[#0D101B]/95 p-6 text-white shadow-2xl backdrop-blur-xl focus:outline-none"
      >
        <div className="flex items-start gap-3 pr-8">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal-300/25 bg-teal-400/15 text-teal-200">
            <Icon size={20} aria-hidden />
          </span>
          <div>
            <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
            <p id={descId} className="text-sm text-white/60">{description}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300/60"
        >
          <X size={18} aria-hidden />
        </button>
        {children}
      </div>
    </div>,
    document.body,
  )
}

const btnPrimary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-teal-300/40 bg-teal-400/20 px-5 text-sm font-semibold text-teal-100 transition-colors hover:bg-teal-400/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300/60 disabled:cursor-not-allowed disabled:opacity-50"
const btnGhost =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-5 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300/60"

/* ── Seguridad y privacidad ── */
const VISIBILITY: { id: ProfileVisibility; label: string; hint: string; icon: typeof Eye }[] = [
  { id: "public", label: "Pública", hint: "Cualquiera en la app puede verte", icon: Eye },
  { id: "matches", label: "Solo conexiones", hint: "Solo quienes conectaron con vos", icon: Users },
  { id: "private", label: "Privada", hint: "No aparecés en descubrir ni búsqueda", icon: EyeOff },
]
const LOCATION: { id: LocationPrivacy; label: string; hint: string }[] = [
  { id: "approximate", label: "Aproximada", hint: "Solo la distancia en km" },
  { id: "city", label: "Ciudad", hint: "Mostrar la ciudad, nunca coordenadas" },
  { id: "hidden", label: "Oculta", hint: "No mostrar ubicación" },
]

function SecurityModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const email = useAuthStore((s) => s.user?.email)
  const birthDate = useAuthStore((s) => s.profile?.birthDate)
  const settings = useAccountSettings(email)
  const update = useAccountSettingsStore((s) => s.update)
  const set = (patch: Parameters<typeof update>[1]) => email && update(email, patch)
  const adult = birthDate ? isAdult(birthDate) : false

  return (
    <GlassModal open={open} onClose={onClose} title="Seguridad y privacidad" description="Los cambios se guardan al instante en esta cuenta." icon={Shield}>
      <div className="space-y-5">
        <OptionGroup legend="Visibilidad del perfil">
          {VISIBILITY.map((o) => (
            <Option key={o.id} selected={settings.visibility === o.id} onSelect={() => set({ visibility: o.id })} label={o.label} hint={o.hint} icon={o.icon} />
          ))}
        </OptionGroup>
        <OptionGroup legend="Privacidad de ubicación">
          {LOCATION.map((o) => (
            <Option key={o.id} selected={settings.location === o.id} onSelect={() => set({ location: o.id })} label={o.label} hint={o.hint} icon={MapPin} />
          ))}
        </OptionGroup>
        <div>
          <p className="mb-2 text-sm font-semibold text-white/90">Estado de verificación</p>
          <ul className="space-y-2">
            <Status ok={adult} icon={UserCheck} label="Mayoría de edad (+18)" detail={adult ? "Verificada con tu fecha de nacimiento" : "Sin verificar"} />
            <Status ok={false} icon={ShieldCheck} label="Verificación Therian" detail="Pendiente · disponible en un próximo sprint" />
          </ul>
        </div>
        <div className="flex justify-end">
          <button type="button" className={btnGhost} onClick={onClose}>Listo</button>
        </div>
      </div>
    </GlassModal>
  )
}

function OptionGroup({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-white/90">{legend}</legend>
      <div role="radiogroup" aria-label={legend} className="space-y-1.5">{children}</div>
    </fieldset>
  )
}

function Option({ selected, onSelect, label, hint, icon: Icon }: { selected: boolean; onSelect: () => void; label: string; hint: string; icon: typeof Eye }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300/60",
        selected ? "border-teal-300/40 bg-teal-400/15 text-teal-100" : "border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/10",
      )}
    >
      <Icon size={18} aria-hidden className="shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-white/55">{hint}</span>
      </span>
      <Check size={16} aria-hidden className={cn("shrink-0", selected ? "opacity-100" : "opacity-0")} />
    </button>
  )
}

function Status({ ok, icon: Icon, label, detail }: { ok: boolean; icon: typeof Eye; label: string; detail: string }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <Icon size={18} aria-hidden className={ok ? "text-teal-300" : "text-white/40"} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-white/90">{label}</span>
        <span className="block text-xs text-white/55">{detail}</span>
      </span>
      <span className={cn("rounded-full border px-2 py-0.5 text-xs font-semibold", ok ? "border-teal-300/30 bg-teal-400/15 text-teal-200" : "border-white/15 bg-white/[0.05] text-white/60")}>
        {ok ? "Verificado" : "Pendiente"}
      </span>
    </li>
  )
}

/* ── Cambiar contraseña (mock: el adapter no guarda claves) ── */
function strength(pw: string) {
  let s = 0
  if (pw.length >= 8) s++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++
  if (/\d/.test(pw)) s++
  if (/[^A-Za-z0-9]/.test(pw)) s++
  return s
}
const STRENGTH_LABEL = ["Muy débil", "Débil", "Aceptable", "Buena", "Fuerte"]

function PasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm] = React.useState({ current: "", next: "", confirm: "" })
  const [show, setShow] = React.useState(false)
  const [touched, setTouched] = React.useState(false)
  const [done, setDone] = React.useState(false)
  const ids = { current: React.useId(), next: React.useId(), confirm: React.useId() }

  const reset = () => { setForm({ current: "", next: "", confirm: "" }); setShow(false); setTouched(false); setDone(false) }
  const close = () => { onClose(); window.setTimeout(reset, 200) }

  const errors: Partial<Record<keyof typeof form, string>> = {}
  if (!form.current) errors.current = "Ingresá tu contraseña actual."
  if (form.next.length < 8) errors.next = "Mínimo 8 caracteres."
  else if (form.next === form.current) errors.next = "Debe ser distinta a la actual."
  if (form.confirm !== form.next) errors.confirm = "Las contraseñas no coinciden."
  const score = strength(form.next)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (Object.keys(errors).length) return
    setDone(true)
    toast.success("Contraseña actualizada (demo: sin backend)")
  }

  return (
    <GlassModal open={open} onClose={close} title="Cambiar contraseña" description="Usá una clave que no uses en otros sitios." icon={KeyRound}>
      {done ? (
        <div className="space-y-4 text-center" role="status">
          <CheckCircle2 size={44} aria-hidden className="mx-auto text-teal-300" />
          <p className="text-sm text-white/80">Listo, tu contraseña se actualizó correctamente.</p>
          <button type="button" className={btnPrimary} onClick={close}>Cerrar</button>
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="space-y-4">
          <PwField id={ids.current} label="Contraseña actual" value={form.current} show={show} autoComplete="current-password" error={touched ? errors.current : undefined} onChange={(v) => setForm((f) => ({ ...f, current: v }))} />
          <div>
            <PwField id={ids.next} label="Nueva contraseña" value={form.next} show={show} autoComplete="new-password" error={touched ? errors.next : undefined} onChange={(v) => setForm((f) => ({ ...f, next: v }))} />
            <div className="mt-2 flex items-center gap-2" aria-live="polite">
              <div className="flex flex-1 gap-1" aria-hidden>
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors", form.next && score >= i ? (score <= 1 ? "bg-rose-400" : score <= 2 ? "bg-amber-400" : "bg-teal-300") : "bg-white/10")} />
                ))}
              </div>
              <span className="w-20 text-right text-xs text-white/55">{form.next ? STRENGTH_LABEL[score] : ""}</span>
            </div>
          </div>
          <PwField id={ids.confirm} label="Confirmar nueva contraseña" value={form.confirm} show={show} autoComplete="new-password" error={touched ? errors.confirm : undefined} ok={!!form.confirm && form.confirm === form.next} onChange={(v) => setForm((f) => ({ ...f, confirm: v }))} />
          <label className="flex cursor-pointer items-center gap-2 text-sm text-white/70">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="h-4 w-4 accent-teal-400" />
            Mostrar contraseñas
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className={btnGhost} onClick={close}>Cancelar</button>
            <button type="submit" className={btnPrimary}><Lock size={16} aria-hidden /> Actualizar</button>
          </div>
        </form>
      )}
    </GlassModal>
  )
}

function PwField({ id, label, value, show, error, ok, autoComplete, onChange }: {
  id: string; label: string; value: string; show: boolean; error?: string; ok?: boolean; autoComplete: string; onChange: (v: string) => void
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-white/90">{label}</label>
      <input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        autoComplete={autoComplete}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-e` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "min-h-11 w-full rounded-lg border bg-white/[0.05] px-3 text-base text-white backdrop-blur-md transition-colors placeholder:text-white/40 focus-visible:outline-none focus-visible:ring-2",
          error ? "border-rose-400/60 focus-visible:ring-rose-400/40" : ok ? "border-teal-300/50 focus-visible:ring-teal-400/40" : "border-white/10 focus-visible:border-teal-400/60 focus-visible:ring-teal-400/40",
        )}
      />
      {error && (
        <p id={`${id}-e`} role="alert" className="flex items-center gap-1.5 text-sm text-rose-300">
          <AlertCircle size={14} aria-hidden /> {error}
        </p>
      )}
    </div>
  )
}

/* ── Cambiar de cuenta ── */
function AccountsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const current = useAuthStore((s) => s.user?.email)
  const profiles = useAuthStore((s) => s.profiles)
  const login = useAuthStore((s) => s.login)

  const switchTo = (email: string) => {
    onClose()
    if (email === current) return
    // El borrador del onboarding es de la cuenta que se deja: no debe contaminar a la siguiente.
    useOnboardingStore.getState().reset()
    login(email)
    navigate(useAuthStore.getState().profile ? "/app/feed" : "/onboarding/step/1")
  }
  const accounts = Array.from(new Set<string>([...DEMO_ACCOUNTS, ...Object.keys(profiles)]))

  return (
    <GlassModal open={open} onClose={onClose} title="Cambiar de cuenta" description="Cada cuenta conserva su propio perfil." icon={ArrowLeftRight}>
      <ul className="space-y-1.5">
        {accounts.map((email) => {
          const active = email === current
          const label = profiles[email]?.fursonaName ?? email.split("@")[0]
          return (
            <li key={email}>
              <button
                type="button"
                onClick={() => switchTo(email)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300/60",
                  active ? "border-teal-300/40 bg-teal-400/15" : "border-white/10 bg-white/[0.04] hover:bg-white/10",
                )}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-teal-300/25 bg-teal-400/15 text-sm font-bold text-teal-100">
                  {label.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium capitalize">{label}</span>
                  <span className="block truncate text-xs text-white/55">{email}{!profiles[email] && " · sin perfil"}</span>
                </span>
                {active && <Check size={16} aria-hidden className="text-teal-300" />}
              </button>
            </li>
          )
        })}
      </ul>
      <button
        type="button"
        className={btnGhost}
        onClick={() => {
          onClose()
          useAuthStore.getState().logout()
          navigate("/auth/login")
        }}
      >
        Usar otra cuenta
      </button>
    </GlassModal>
  )
}
