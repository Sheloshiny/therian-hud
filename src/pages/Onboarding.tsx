"use client"

import * as React from "react"
import { Navigate, useNavigate, useParams } from "react-router-dom"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import { PawPrint, ArrowLeft, ArrowRight, Check, X, MapPin, Globe, Minus, Ban, Star } from "lucide-react"
import { toast } from "sonner"
import { useOnboardingStore } from "@/store/useOnboardingStore"
import { useAuthStore } from "@/store/useAuthStore"
import { usePrivacyStore } from "@/store/usePrivacyStore"
import { PawSwitch } from "@/components/blocks/PawSwitch"
import { usePrivacyMode } from "@/components/providers/PrivacyModeProvider"
import { Chip, Field, inputCls, primaryBtn, ghostBtn } from "@/components/blocks/Field"
import {
  GEAR, INTENTS, LIKES, PRONOUNS, SPECIES, STEPS, ageFrom, isAdult, speciesInfo, validateStep,
  type Affinity, type Profile,
} from "@/lib/profile"

type StepProps = { p: Profile; patch: (v: Partial<Profile>) => void; errors: Record<string, string> }

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

function Err({ msg }: { msg?: string }) {
  return msg ? <p role="alert" className="mt-2 text-sm text-danger">{msg}</p> : null
}

/* 1 — Identidad */
function StepIdentity({ p, patch, errors }: StepProps) {
  const age = ageFrom(p.birthDate)
  return (
    <div className="space-y-5">
      <Field label="Nombre de tu fursona / identidad" error={errors.fursonaName} hint="2 a 30 caracteres">
        {(a) => <input {...a} className={inputCls} value={p.fursonaName} maxLength={30} onChange={(e) => patch({ fursonaName: e.target.value })} />}
      </Field>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">Pronombres</legend>
        <div className="flex flex-wrap gap-2">
          {PRONOUNS.map((x) => (
            <Chip key={x} selected={p.pronouns.includes(x)} onClick={() => patch({ pronouns: toggle(p.pronouns, x) })}>{x}</Chip>
          ))}
        </div>
      </fieldset>
      <Field
        label="Fecha de nacimiento"
        error={errors.birthDate}
        hint={age !== null && age >= 13 ? `Edad: ${age} años` : "Debés tener 13 años o más"}
      >
        {(a) => <input {...a} type="date" className={inputCls} value={p.birthDate} max={new Date().toISOString().slice(0, 10)} onChange={(e) => patch({ birthDate: e.target.value })} />}
      </Field>
    </div>
  )
}

/* 2 — Especies */
function StepSpecies({ p, patch, errors }: StepProps) {
  const [other, setOther] = React.useState("")
  const custom = p.species.filter((s) => !SPECIES.some((x) => x.id === s))
  const add = () => {
    const v = other.trim().toLowerCase()
    if (!v || p.species.includes(v) || p.species.length >= 5) return
    patch({ species: [...p.species, v] })
    setOther("")
  }
  return (
    <div className="space-y-4">
      <p className="text-ink-muted">La primera que elijas es tu especie principal ({p.species[0] ? speciesInfo(p.species[0]).label : "—"}). Hasta 5.</p>
      <div className="flex flex-wrap gap-2">
        {[...SPECIES, ...custom.map((c) => ({ id: c, label: c, icon: PawPrint }))].map((s) => (
          <Chip key={s.id} selected={p.species.includes(s.id)} disabled={!p.species.includes(s.id) && p.species.length >= 5} onClick={() => patch({ species: toggle(p.species, s.id) })}>
            <s.icon size={16} aria-hidden /> {s.label}
          </Chip>
        ))}
      </div>
      <div className="flex gap-2">
        <input aria-label="Otra especie" placeholder="Otra…" className={inputCls} value={other} onChange={(e) => setOther(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add() } }} maxLength={24} />
        <button type="button" className={ghostBtn} onClick={add}>Agregar</button>
      </div>
      <Err msg={errors.species} />
    </div>
  )
}

/* 3 — Avatar */
async function toAvatar(file: File): Promise<string> {
  const bmp = await createImageBitmap(file)
  const size = Math.min(bmp.width, bmp.height)
  const c = document.createElement("canvas")
  c.width = c.height = 384 // se guarda reducido: localStorage no soporta 5 MB
  c.getContext("2d")!.drawImage(bmp, (bmp.width - size) / 2, (bmp.height - size) / 2, size, size, 0, 0, 384, 384)
  return c.toDataURL("image/webp", 0.85)
}

function StepAvatar({ p, patch }: StepProps) {
  const [over, setOver] = React.useState(false)
  const handle = async (file?: File) => {
    if (!file) return
    if (!file.type.startsWith("image/")) return toast.error("El archivo debe ser una imagen")
    if (file.size > 5 * 1024 * 1024) return toast.error("Máximo 5 MB")
    try { patch({ avatar: await toAvatar(file) }) } catch { toast.error("No se pudo leer la imagen") }
  }
  const main = p.species[0] ? speciesInfo(p.species[0]) : null
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex h-40 w-40 items-center justify-center overflow-hidden rounded-full border-2 border-brand/40 bg-glass-field text-brand shadow-[0_0_40px_rgba(45,212,191,0.18)] backdrop-blur-md">
        {p.avatar ? <img src={p.avatar} alt="Tu avatar" className="h-full w-full object-cover" /> : <span aria-hidden>{React.createElement(main?.icon ?? PawPrint, { size: 72, strokeWidth: 1.5 })}</span>}
      </div>
      <label
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files[0]) }}
        className={`flex min-h-24 w-full cursor-pointer items-center justify-center rounded-xl border-2 border-dashed p-4 backdrop-blur-md text-center focus-within:ring-2 focus-within:ring-focus ${over ? "border-brand/60 bg-brand/10" : "border-edge/15 bg-glass text-ink-soft"}`}
      >
        Arrastrá una imagen o hacé clic para elegirla (máx. 5 MB)
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => handle(e.target.files?.[0])} />
      </label>
      {p.avatar && <button type="button" className={ghostBtn} onClick={() => patch({ avatar: null })}><X size={16} /> Quitar foto</button>}
      <p className="text-sm text-ink-muted">Si la salteás usamos la silueta de tu especie principal.</p>
    </div>
  )
}

/* 4 — Gustos */
function StepLikes({ p, patch, errors }: StepProps) {
  return (
    <div className="space-y-3">
      <p className="text-ink-muted">Elegí al menos 3. ({p.likes.length} seleccionados)</p>
      <div className="flex flex-wrap gap-2">
        {LIKES.map((l) => <Chip key={l.id} selected={p.likes.includes(l.id)} onClick={() => patch({ likes: toggle(p.likes, l.id) })}><l.icon size={16} aria-hidden /> {l.label}</Chip>)}
      </div>
      <Err msg={errors.likes} />
    </div>
  )
}

/* 5 — Gear */
function StepGear({ p, patch }: StepProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {GEAR.map((g) => <Chip key={g} selected={p.gear.includes(g)} onClick={() => patch({ gear: toggle(p.gear, g) })}>{g}</Chip>)}
    </div>
  )
}

/* 6 — Alcance */
function StepReach({ p, patch }: StepProps) {
  const set = (v: Partial<Profile["reach"]>) => patch({ reach: { ...p.reach, ...v } })
  const radiusId = React.useId()
  return (
    <div className="w-full space-y-5">
      <div role="radiogroup" aria-label="Alcance" className="grid grid-cols-2 gap-3">
        {(["local", "global"] as const).map((m) => (
          <button key={m} type="button" role="radio" aria-checked={p.reach.mode === m} onClick={() => set({ mode: m })}
            className={`inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border p-3 font-semibold backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 ${p.reach.mode === m ? "border-brand/50 bg-brand/15 text-brand shadow-[0_0_18px_rgba(45,212,191,0.18)]" : "border-edge/10 bg-glass-field text-ink-soft hover:border-brand/30"}`}>
            {m === "local" ? <><MapPin size={18} aria-hidden /> Local</> : <><Globe size={18} aria-hidden /> Global</>}
          </button>
        ))}
      </div>
      {/* Altura reservada: el bloque no cambia de tamaño al alternar Local/Global ni al arrastrar el slider. */}
      <div className="w-full min-h-[11.5rem]">
        {p.reach.mode === "local" && (
          <div className="w-full space-y-5">
            <Field label="Ciudad" hint="Nunca mostramos tus coordenadas exactas.">
              {(a) => <input {...a} className={inputCls} value={p.reach.city} onChange={(e) => set({ city: e.target.value })} />}
            </Field>
            <div className="w-full space-y-1.5">
              <div className="flex w-full items-baseline justify-between gap-3">
                <label htmlFor={radiusId} className="block text-sm font-semibold text-ink">Radio</label>
                <output htmlFor={radiusId} className="inline-block w-24 shrink-0 text-right tabular-nums text-sm font-semibold text-brand">{p.reach.km} km</output>
              </div>
              <input id={radiusId} type="range" min={10} max={500} step={10} className="block h-6 w-full cursor-pointer accent-brand" value={p.reach.km} onChange={(e) => set({ km: Number(e.target.value) })} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/* 7 — Afinidad */
const NEXT_AFF: Record<Affinity, Affinity> = { neutral: "include", include: "exclude", exclude: "neutral" }
const AFF_VIEW: Record<Affinity, { icon: typeof Check; label: string; cls: string }> = {
  neutral: { icon: Minus, label: "neutral", cls: "border-edge/10 bg-glass-field text-ink-muted" },
  include: { icon: Check, label: "incluida", cls: "border-brand/50 bg-brand/15 text-brand" },
  exclude: { icon: Ban, label: "excluida", cls: "border-rose-400/40 bg-rose-500/10 text-love" },
}
function StepAffinity({ p, patch }: StepProps) {
  return (
    <div className="space-y-3">
      <p className="text-ink-muted">Tocá cada especie para alternar: incluir, excluir o dejar neutral. Por defecto, todo incluido.</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {SPECIES.map((s) => {
          const v = p.affinity[s.id] ?? "include"
          const A = AFF_VIEW[v]
          return (
            <button key={s.id} type="button" onClick={() => patch({ affinity: { ...p.affinity, [s.id]: NEXT_AFF[v] } })}
              aria-label={`${s.label}: ${AFF_VIEW[v].label}. Tocar para cambiar`}
              className={`flex min-h-11 items-center justify-between gap-2 rounded-lg border px-3 py-2 font-medium backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 ${A.cls}`}>
              <span className="inline-flex items-center gap-2"><s.icon size={16} aria-hidden /> {s.label}</span><A.icon size={16} aria-hidden />
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* 8 — Intención */
function StepIntent({ p, patch, errors }: StepProps) {
  return (
    <div>
      <div role="radiogroup" aria-label="Intención" className="grid gap-3">
        {INTENTS.map((i) => (
          <button key={i.id} type="button" role="radio" aria-checked={p.intent === i.id} onClick={() => patch({ intent: i.id })}
            className={`flex min-h-14 items-center gap-3 rounded-xl border p-3 text-left text-lg font-semibold backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 ${p.intent === i.id ? "border-brand/50 bg-brand/15 text-brand shadow-[0_0_18px_rgba(45,212,191,0.18)]" : "border-edge/10 bg-glass-field text-ink-soft hover:border-brand/30"}`}>
            <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-lg border border-edge/10 bg-glass-field"><i.icon size={20} /></span>{i.label}
          </button>
        ))}
      </div>
      <Err msg={errors.intent} />
    </div>
  )
}

/* 9 — Privacidad */
function StepPrivacy({ p }: StepProps) {
  const { mode, canUseFetish } = usePrivacyMode()
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <PawSwitch size="lg" />
        <p className="font-display text-2xl">{mode === "fetish" ? "Modo Fetichista (+18)" : "Modo Estándar"}</p>
      </div>
      <p><strong>Modo Estándar</strong> — Experiencia general, segura para todas las edades.</p>
      <p><strong>Modo Fetichista (+18)</strong> — Estética atrevida, conecta solo con quienes también lo activaron. Tu condición fetichista <strong>nunca</strong> se muestra a quienes no lo tengan activo.</p>
      {!canUseFetish && (
        <p role="note" className="rounded-lg border border-edge/10 bg-glass-field p-3 text-sm text-ink-soft">
          {isAdult(p.birthDate) ? "" : "El Modo Fetichista está bloqueado: requiere ser mayor de 18 años según tu fecha de nacimiento."}
        </p>
      )}
      <p className="text-sm text-ink-muted">Podés cambiarlo cuando quieras desde la barra superior.</p>
    </div>
  )
}

const COMPONENTS: Record<number, React.ComponentType<StepProps>> = {
  1: StepIdentity, 2: StepSpecies, 3: StepAvatar, 4: StepLikes, 5: StepGear, 6: StepReach, 7: StepAffinity, 8: StepIntent, 9: StepPrivacy,
}

export function Onboarding() {
  const params = useParams()
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const { draft, patch, reset } = useOnboardingStore()
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding)
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [dir, setDir] = React.useState(1)

  // Perfil ya completo (p. ej. recién terminado el onboarding): ir directo al feed, nunca volver al paso 1.
  const hasProfile = useAuthStore((s) => !!s.profile)
  if (hasProfile) return <Navigate to="/app/feed" replace />

  const n = Number(params.step)
  if (!Number.isInteger(n) || n < 1 || n > STEPS.length) return <Navigate to="/onboarding/step/1" replace />

  // No se puede saltar adelante si falta un paso obligatorio previo.
  const firstBlocked = STEPS.find((s) => s.n < n && !s.skippable && Object.keys(validateStep(s.n, draft)).length)
  if (firstBlocked) return <Navigate to={`/onboarding/step/${firstBlocked.n}`} replace />

  const meta = STEPS[n - 1]
  const Step = COMPONENTS[n]
  const go = (to: number) => { setDir(to > n ? 1 : -1); setErrors({}); navigate(`/onboarding/step/${to}`) }

  const next = () => {
    const errs = validateStep(n, draft)
    if (Object.keys(errs).length) return setErrors(errs)
    if (n < STEPS.length) return go(n + 1)
    const privacyMode = isAdult(draft.birthDate) ? usePrivacyStore.getState().mode : "standard"
    completeOnboarding({ ...draft, privacyMode })
    reset()
    toast.success("¡Perfil listo! Bienvenidx a tu manada")
    navigate("/app/feed", { replace: true })
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 text-ink">
      <div className="mb-4" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={n} aria-label={`Paso ${n} de ${STEPS.length}: ${meta.title}`}>
        <div className="h-1 w-full overflow-hidden rounded-full bg-edge/10">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-teal-300 via-cyan-300 to-teal-400 shadow-[0_0_12px_rgba(45,212,191,0.7)]"
            initial={false} animate={{ width: `${(n / STEPS.length) * 100}%` }} transition={{ duration: reduce ? 0 : 0.35, ease: "easeOut" }}
          />
        </div>
      </div>

      <motion.section
        drag="x" dragDirectionLock dragSnapToOrigin dragElastic={0.15} dragConstraints={{ left: 0, right: 0 }}
        onDragEnd={(_, i) => { if (i.offset.x < -100) next(); else if (i.offset.x > 100 && n > 1) go(n - 1) }}
        className="relative rounded-[22px] border border-edge/15 bg-glass-field p-6 text-ink shadow-2xl backdrop-blur-xl sm:p-8"
        aria-labelledby="step-title"
      >
        <p className="flex items-center gap-1.5 text-sm font-semibold text-brand">Paso {n} de {STEPS.length}{meta.skippable && <span className="inline-flex items-center gap-1 text-ink-muted">· <Star size={13} aria-hidden /> opcional</span>}</p>
        <h1 id="step-title" className="mb-5 bg-gradient-to-br from-white to-pink-200 bg-clip-text font-display text-3xl text-transparent">{meta.title}</h1>
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div key={n} initial={reduce ? false : { opacity: 0, x: 40 * dir }} animate={{ opacity: 1, x: 0 }} exit={reduce ? undefined : { opacity: 0, x: -40 * dir }} transition={{ duration: reduce ? 0 : 0.2 }}>
            <Step p={draft} patch={patch} errors={errors} />
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex items-center justify-between gap-2">
          <button type="button" className={ghostBtn} disabled={n === 1} onClick={() => go(n - 1)}><ArrowLeft size={18} /> Atrás</button>
          <div className="flex gap-2">
            {meta.skippable && <button type="button" className={ghostBtn} onClick={() => go(n + 1)}>Saltar</button>}
            <button type="button" className={primaryBtn} onClick={next}>
              {n === STEPS.length ? <>Terminar <Check size={18} /></> : <>Siguiente <ArrowRight size={18} /></>}
            </button>
          </div>
        </div>
      </motion.section>
    </main>
  )
}
