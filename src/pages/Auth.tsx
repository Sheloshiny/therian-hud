"use client"

import * as React from "react"
import { Link, Navigate, useNavigate, useParams } from "react-router-dom"
import { useForm, type UseFormRegisterReturn } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion"
import { toast } from "sonner"
import { Check, Eye, EyeOff, PawPrint } from "lucide-react"
import { useAuthStore } from "@/store/useAuthStore"
import { cn } from "@/lib/utils"
import { usePrivacyMode } from "@/components/providers/PrivacyModeProvider"

/* ─────────────────────────────────────────────────────────────────────────────
 * Esquemas de validación (sin cambios)
 * ──────────────────────────────────────────────────────────────────────────── */

const loginSchema = z.object({
  email: z.string().email("Ingresá un email válido"),
  password: z.string().min(1, "Ingresá tu clave"),
  remember: z.boolean().optional(),
})

const registerSchema = z
  .object({
    email: z.string().email("Ingresá un email válido"),
    password: z.string().min(8, "Mínimo 8 caracteres"),
    confirm: z.string(),
    terms: z.boolean().refine((v) => v, "Tenés que aceptar los términos"),
    newsletter: z.boolean().optional(),
    website: z.string().max(0).optional(), // honeypot: un humano lo deja vacío
  })
  .refine((d) => d.password === d.confirm, { message: "Las claves no coinciden", path: ["confirm"] })

const forgotSchema = z.object({ email: z.string().email("Ingresá un email válido") })

const OAUTH = ["Google", "Apple", "Discord", "Telegram", "X"] as const

/** Medidor simple de fortaleza (0-4). zxcvbn queda para cuando haya backend real. */
function strength(pw: string) {
  let s = 0
  if (pw.length >= 8) s++
  if (pw.length >= 12) s++
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++
  return s
}
const STRENGTH_LABEL = ["Muy débil", "Débil", "Aceptable", "Buena", "Excelente"]
const STRENGTH_COLOR = ["bg-red-500", "bg-orange-500", "bg-yellow-400", "bg-lime-500", "bg-green-500"]

/* ─────────────────────────────────────────────────────────────────────────────
 * Estado visual compartido: default | focus | error | success | loading
 * La tarjeta, el orbe y el fondo reaccionan al mismo estado.
 * ──────────────────────────────────────────────────────────────────────────── */

type Tone = "default" | "focus" | "error" | "success" | "loading"
type Status = "idle" | "loading" | "success"

/** Colores del orbe por estado, en "r,g,b", tomados de la paleta del tema. */
const TONES: Record<Tone, { hi: string; a: string; b: string; c: string }> = {
  default: { hi: "207,250,254", a: "6,182,212", b: "192,132,252", c: "244,114,182" }, // cian → lila → rosa
  focus: { hi: "254,249,195", a: "250,204,21", b: "251,146,60", c: "244,114,182" }, // amarillo → naranja
  error: { hi: "254,226,226", a: "248,113,113", b: "239,68,68", c: "153,27,27" }, // rojo primario
  success: { hi: "236,252,203", a: "163,230,53", b: "6,182,212", c: "21,128,61" }, // lima → cian
  loading: { hi: "243,232,255", a: "192,132,252", b: "244,114,182", c: "6,182,212" }, // lila → rosa
}

const rgba = (rgb: string, alpha: number) => `rgba(${rgb},${alpha})`

interface Fx {
  status: Status
  setFocus: (v: boolean) => void
  setError: (v: boolean) => void
  /** Corre la secuencia cargando → éxito y recién entonces ejecuta `done`. */
  run: (done: () => void) => void
}
const FxContext = React.createContext<Fx | null>(null)
function useFx() {
  const ctx = React.useContext(FxContext)
  if (!ctx) throw new Error("useFx fuera de <Auth>")
  return ctx
}

/** Conecta un formulario con el estado visual: foco en campos de texto y errores. */
function useFormTone(hasErrors: boolean) {
  const { setFocus, setError } = useFx()
  React.useEffect(() => {
    setError(hasErrors)
    return () => setError(false)
  }, [hasErrors, setError])
  const isText = (t: EventTarget) => t instanceof HTMLInputElement && t.type !== "checkbox"
  return {
    onFocus: (e: React.FocusEvent) => isText(e.target) && setFocus(true),
    onBlur: (e: React.FocusEvent) => isText(e.target) && setFocus(false),
  }
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Fondo
 * ──────────────────────────────────────────────────────────────────────────── */

function seededRandom(seed: number) {
  let s = seed
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

const rand = seededRandom(137)
const DUST = Array.from({ length: 34 }, (_, i) => {
  const roll = rand
  return {
    id: i,
    x: roll() * 100,
    y: roll() * 100,
    size: 1.4 + roll() * 2.8,
    opacity: 0.06 + roll() * 0.12,
    duration: 20 + roll() * 18,
    delay: roll() * 14,
    yRange: 22 + roll() * 28,
    color: roll() > 0.66 ? "6,182,212" : roll() > 0.33 ? "244,114,182" : "250,204,21",
  }
})

function NoiseCanvas() {
  const ref = React.useRef<HTMLCanvasElement>(null)
  React.useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const size = (canvas.width = canvas.height = 256)
    const img = ctx.createImageData(size, size)
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.floor(Math.random() * 255)
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v
      img.data[i + 3] = 18
    }
    ctx.putImageData(img, 0, 0)
  }, [])
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-30 [image-rendering:pixelated]" />
}

/** Fondo claro del modo estándar: el mismo aguamarina del Inicio, con destellos suaves. */
function LightBackground({ still }: { still: boolean }) {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden bg-gradient-to-br from-teal-200 via-cyan-100 to-emerald-100">
      <motion.div className="absolute left-1/4 top-1/4 hidden h-72 w-72 rounded-full bg-teal-300/40 blur-3xl md:block" animate={still ? undefined : { opacity: [0.6, 1, 0.6] }} transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div className="absolute right-1/4 top-3/4 hidden h-96 w-96 rounded-full bg-sky-200/50 blur-3xl md:block" animate={still ? undefined : { opacity: [1, 0.6, 1] }} transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }} />
      <div className="absolute bottom-1/4 left-1/2 hidden h-80 w-80 rounded-full bg-fuchsia-200/40 blur-3xl md:block" />
    </div>
  )
}

function Background({ still }: { still: boolean }) {
  const light = usePrivacyMode().mode !== "fetish"
  if (light) return <LightBackground still={still} />
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden" style={{ background: "linear-gradient(160deg,#0c0414 0%,#10061c 40%,#0a0512 70%,#06030c 100%)" }}>
      <motion.div
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse 75% 55% at 22% 28%, rgba(192,38,211,0.28) 0%, transparent 65%)" }}
        animate={still ? undefined : { opacity: [0.6, 1, 0.7, 0.6] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse 65% 50% at 78% 76%, rgba(6,182,212,0.22) 0%, transparent 65%)" }}
        animate={still ? undefined : { opacity: [1, 0.55, 0.85, 1] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse 50% 40% at 50% 50%, rgba(239,68,68,0.12) 0%, transparent 70%)" }}
        animate={still ? undefined : { opacity: [0.4, 0.75, 0.4] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut", delay: 2 }}
      />
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 60% 30% at 50% 0%, rgba(250,204,21,0.07) 0%, transparent 60%)" }} />

      {DUST.map((p) => (
        <motion.span
          key={p.id}
          className="absolute rounded-full"
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size, background: rgba(p.color, 1), opacity: p.opacity }}
          animate={still ? undefined : { y: [0, -p.yRange, 0], opacity: [p.opacity, p.opacity * 0.25, p.opacity] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}

      {/* Viñeta y grano */}
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 70% 70% at 50% 50%, transparent 40%, rgba(0,0,0,0.55) 100%)" }} />
      <NoiseCanvas />
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Orbe reactivo
 * ──────────────────────────────────────────────────────────────────────────── */

const BURST = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  angle: i * (360 / 14) * (Math.PI / 180),
  dist: 110 + (i % 5) * 22,
  size: 1.5 + (i % 3) * 0.8,
}))

const RAYS = Array.from({ length: 10 }, (_, i) => ({
  angle: i * 36,
  length: 80 + (i % 5) * 32,
  opacity: 0.05 + (i % 4) * 0.014,
}))

/** Capa SVG que gira sobre su centro (el giro lo hace el contenedor, no el <g>). */
function Spin({ duration, reverse, still, children }: { duration: number; reverse?: boolean; still: boolean; children: React.ReactNode }) {
  return (
    <motion.svg
      viewBox="-300 -300 600 600"
      className="absolute inset-0 h-full w-full overflow-visible"
      animate={still ? undefined : { rotate: reverse ? -360 : 360 }}
      transition={{ duration, repeat: Infinity, ease: "linear" }}
    >
      {children}
    </motion.svg>
  )
}

interface RingProps {
  rx: number
  ry: number
  color: string
  width: number
  dash?: string
  duration: number
  reverse?: boolean
  still: boolean
  dots: { cx: number; cy: number; r: number; alpha: number }[]
  dotColor: string
  alpha: number
}

function OrbRing({ rx, ry, color, width, dash, duration, reverse, still, dots, dotColor, alpha }: RingProps) {
  return (
    <Spin duration={duration} reverse={reverse} still={still}>
      <motion.ellipse
        cx={0}
        cy={0}
        rx={rx}
        ry={ry}
        fill="none"
        strokeWidth={width}
        strokeDasharray={dash}
        initial={false}
        animate={{ stroke: rgba(color, alpha) }}
        transition={{ duration: 0.6 }}
      />
      {dots.map((d, i) => (
        <g key={i}>
          <motion.circle cx={d.cx} cy={d.cy} r={d.r + 2} initial={false} animate={{ fill: rgba(dotColor, 0.15) }} transition={{ duration: 0.6 }} />
          <motion.circle cx={d.cx} cy={d.cy} r={d.r} initial={false} animate={{ fill: rgba(dotColor, d.alpha) }} transition={{ duration: 0.6 }} />
        </g>
      ))}
    </Spin>
  )
}

function Orb({ tone, springX, springY, still }: { tone: Tone; springX: MotionValue<number>; springY: MotionValue<number>; still: boolean }) {
  const x = useTransform(springX, [0, 1], [-22, 22])
  const y = useTransform(springY, [0, 1], [-18, 18])
  const t = TONES[tone]
  const isSuccess = tone === "success"
  const fade = { duration: 0.55 }

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      <motion.div className="relative h-[600px] w-[600px] shrink-0" style={{ x, y }}>
        {/* Resplandor exterior */}
        <AnimatePresence>
          <motion.div
            key={`bloom-${tone}`}
            className="absolute -left-[225px] -top-[225px] h-[1050px] w-[1050px] rounded-full blur-[55px]"
            style={{ background: `radial-gradient(circle, ${rgba(t.a, 0.2)} 0%, ${rgba(t.b, 0.1)} 35%, ${rgba(t.c, 0.04)} 55%, transparent 70%)` }}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: isSuccess ? [1, 1.12, 1.05] : still ? 1 : [1, 1.045, 1] }}
            exit={{ opacity: 0 }}
            transition={{ opacity: fade, scale: isSuccess ? { duration: 0.9, ease: "easeOut" } : { duration: 8, repeat: Infinity, ease: "easeInOut" } }}
          />
        </AnimatePresence>

        {/* Rayos de luz */}
        <Spin duration={100} still={still}>
          {RAYS.map((r, i) => {
            const rad = (r.angle * Math.PI) / 180
            return (
              <motion.line
                key={i}
                x1={Math.cos(rad) * 68}
                y1={Math.sin(rad) * 68}
                x2={Math.cos(rad) * (68 + r.length)}
                y2={Math.sin(rad) * (68 + r.length)}
                strokeWidth={1}
                initial={false}
                animate={{ stroke: rgba(t.hi, r.opacity * 2.4) }}
                transition={{ duration: 0.6 }}
              />
            )
          })}
        </Spin>

        {/* Anillos orbitales */}
        <OrbRing rx={232} ry={54} color={t.a} alpha={0.3} width={1.3} dash="14 9" duration={30} still={still} dotColor={t.hi}
          dots={[{ cx: 232, cy: 0, r: 3.5, alpha: 0.9 }, { cx: -232, cy: 0, r: 2.5, alpha: 0.6 }]} />
        <OrbRing rx={186} ry={74} color={t.b} alpha={0.28} width={1} duration={42} reverse still={still} dotColor={t.b}
          dots={[{ cx: 186, cy: 0, r: 3, alpha: 0.85 }]} />
        <OrbRing rx={142} ry={35} color={t.c} alpha={0.34} width={0.9} dash="9 7" duration={21} still={still} dotColor={t.hi}
          dots={[{ cx: 142, cy: 0, r: 2.2, alpha: 0.9 }, { cx: -70, cy: 0, r: 1.5, alpha: 0.55 }]} />

        {/* Partículas ambientales */}
        <Spin duration={24} still={still}>
          <circle cx={158} cy={0} r={1.8} fill="rgba(255,255,255,0.45)" />
          <circle cx={-105} cy={112} r={1.4} fill="rgba(255,255,255,0.35)" />
          <circle cx={38} cy={-153} r={2} fill="rgba(255,255,255,0.5)" />
        </Spin>
        <Spin duration={16} reverse still={still}>
          <circle cx={120} cy={0} r={1.5} fill="rgba(255,255,255,0.42)" />
          <circle cx={0} cy={-118} r={1.8} fill="rgba(255,255,255,0.48)" />
          <circle cx={-98} cy={68} r={1.4} fill="rgba(255,255,255,0.36)" />
        </Spin>

        {/* Brillo medio */}
        <AnimatePresence>
          <motion.div
            key={`glow-${tone}`}
            className="absolute left-[105px] top-[105px] h-[390px] w-[390px] rounded-full blur-[20px]"
            style={{ background: `radial-gradient(circle, ${rgba(t.a, 0.42)} 0%, ${rgba(t.b, 0.22)} 45%, transparent 72%)` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, scale: isSuccess ? [1, 1.18, 1.08] : still ? 1 : [1, 1.038, 1] }}
            exit={{ opacity: 0 }}
            transition={{ opacity: fade, scale: isSuccess ? { duration: 0.8, ease: "easeOut" } : { duration: 6, repeat: Infinity, ease: "easeInOut" } }}
          />
        </AnimatePresence>

        {/* Núcleo */}
        <div className="absolute left-[241px] top-[241px] h-[118px] w-[118px]">
          <motion.div
            className="relative h-full w-full"
            animate={still ? undefined : { scale: tone === "loading" ? [1, 1.09, 1] : [1, 1.032, 1] }}
            transition={{ duration: tone === "loading" ? 1.1 : 6, repeat: Infinity, ease: "easeInOut" }}
          >
            <AnimatePresence>
              <motion.div
                key={`core-${tone}`}
                className="absolute inset-0 rounded-full"
                style={{
                  background: `radial-gradient(circle, ${rgba(t.hi, 1)} 0%, ${rgba(t.a, 0.96)} 16%, ${rgba(t.b, 0.88)} 36%, ${rgba(t.c, 0.64)} 64%, ${rgba(t.c, 0.28)} 82%, transparent 100%)`,
                  boxShadow: `0 0 22px ${rgba(t.a, 0.88)}, 0 0 52px ${rgba(t.b, 0.66)}, 0 0 105px ${rgba(t.c, 0.46)}, 0 0 210px ${rgba(t.c, 0.28)}`,
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, scale: isSuccess ? [1, 1.3, 1.12] : 1 }}
                exit={{ opacity: 0 }}
                transition={{ opacity: fade, scale: { duration: 0.72, ease: "easeOut" } }}
              />
            </AnimatePresence>
            <div className="absolute left-[calc(50%-24px)] top-[calc(50%-24px)] h-8 w-8 rounded-full" style={{ background: "radial-gradient(circle, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.4) 50%, transparent 80%)" }} />
          </motion.div>
        </div>

        {/* Ráfaga de partículas al entrar */}
        <AnimatePresence>
          {isSuccess && !still && (
            <svg key="burst" viewBox="-300 -300 600 600" className="absolute inset-0 h-full w-full overflow-visible">
              {BURST.map((p) => (
                <motion.circle
                  key={p.id}
                  cx={0}
                  cy={0}
                  r={p.size}
                  fill={rgba(TONES.success.a, 0.8)}
                  initial={{ x: 0, y: 0, opacity: 0.9, scale: 1 }}
                  animate={{ x: Math.cos(p.angle) * p.dist, y: Math.sin(p.angle) * p.dist, opacity: 0, scale: 0.4 }}
                  transition={{ duration: 1, ease: "easeOut", delay: p.id * 0.018 }}
                />
              ))}
            </svg>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Campos y botones de la tarjeta
 * ──────────────────────────────────────────────────────────────────────────── */

interface FloatingFieldProps {
  label: string
  type?: string
  error?: string
  autoComplete?: string
  registration: UseFormRegisterReturn
  right?: React.ReactNode
}

/** Input con label flotante. El "levantado" es CSS puro (placeholder-shown), así que funciona con react-hook-form sin estado extra. */
function FloatingField({ label, type = "text", error, autoComplete, registration, right }: FloatingFieldProps) {
  const id = React.useId()
  const errId = `${id}-e`
  const reduce = useReducedMotion()
  return (
    <div>
      <motion.div
        key={error ? "err" : "ok"}
        animate={error && !reduce ? { x: [0, -3, 3, -2.5, 2.5, -1.5, 1.5, 0] } : { x: 0 }}
        transition={{ duration: 0.4, ease: "easeInOut" }}
        className={cn(
          "relative rounded-[13px] transition-[box-shadow,background-color] duration-200",
          error
            ? "bg-red-500/[0.05] shadow-[0_0_0_1.5px_rgba(248,113,113,0.7),0_0_20px_rgba(239,68,68,0.14)]"
            : "bg-glass ring-1 ring-inset ring-edge/20 focus-within:bg-glass-hi focus-within:ring-2 focus-within:ring-brand focus-within:shadow-[0_0_24px_rgb(var(--brand)/0.25)]",
        )}
      >
        <input
          {...registration}
          id={id}
          type={type}
          placeholder=" "
          autoComplete={autoComplete}
          aria-invalid={!!error}
          aria-describedby={error ? errId : undefined}
          className={cn(
            "peer block h-[58px] w-full rounded-[13px] border-none bg-transparent pb-2 pl-4 pt-[26px] text-[15px] text-ink outline-none",
            error ? "caret-red-300" : "caret-secondary",
            right ? "pr-14" : "pr-4",
          )}
        />
        <label
          htmlFor={id}
          className={cn(
            "pointer-events-none absolute left-4 top-0 origin-left translate-y-[19px] whitespace-nowrap text-[15px] leading-[22px] transition-all duration-200",
            "peer-focus:translate-y-[7px] peer-focus:scale-[0.77] peer-[:not(:placeholder-shown)]:translate-y-[7px] peer-[:not(:placeholder-shown)]:scale-[0.77]",
            error ? "text-danger" : "text-ink-muted peer-focus:text-brand",
          )}
        >
          {label}
        </label>
        {right && <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center">{right}</div>}
      </motion.div>
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            id={errId}
            role="alert"
            initial={{ opacity: 0, y: -5, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto", marginTop: 7 }}
            exit={{ opacity: 0, y: -4, height: 0, marginTop: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden pl-1 text-[13px] text-danger"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

function PasswordField({ label, error, autoComplete, registration }: Omit<FloatingFieldProps, "type" | "right">) {
  const [show, setShow] = React.useState(false)
  return (
    <FloatingField
      label={label}
      error={error}
      autoComplete={autoComplete}
      registration={registration}
      type={show ? "text" : "password"}
      right={
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Ocultar clave" : "Mostrar clave"}
          aria-pressed={show}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-secondary"
        >
          {show ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
        </button>
      }
    />
  )
}

/** Botón principal: cargando y éxito se leen en el propio botón además del orbe. */
function CtaButton({ children }: { children: React.ReactNode }) {
  const { status } = useFx()
  const reduce = useReducedMotion()
  const [hover, setHover] = React.useState(false)
  const [ripples, setRipples] = React.useState<number[]>([])
  const busy = status !== "idle"
  const lit = hover && !busy
  const light = usePrivacyMode().mode !== "fetish"

  const onPointerDown = () => {
    if (busy || reduce) return
    const id = Date.now()
    setRipples((r) => [...r, id])
    window.setTimeout(() => setRipples((r) => r.filter((x) => x !== id)), 660)
  }

  return (
    <motion.button
      type="submit"
      disabled={busy}
      aria-busy={status === "loading"}
      onHoverStart={() => setHover(true)}
      onHoverEnd={() => setHover(false)}
      onPointerDown={onPointerDown}
      whileTap={busy || reduce ? undefined : { scale: 0.982 }}
      animate={{
        y: lit && !reduce ? -2 : 0,
        boxShadow: light
          ? lit ? "0 8px 28px rgba(13,148,136,0.45)" : "0 6px 20px rgba(15,23,42,0.22)"
          : lit ? "0 0 35px rgba(94,234,212,0.65)" : "0 0 25px rgba(255,255,255,0.45)",
      }}
      transition={{ duration: 0.16 }}
      className="relative flex h-[50px] w-full items-center justify-center overflow-hidden rounded-2xl bg-brand-strong text-brand-on hover:bg-brand text-[15px] font-semibold transition-all disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
    >
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 w-full"
        style={{ background: "linear-gradient(90deg,transparent 0%,rgba(94,234,212,0.35) 50%,transparent 100%)" }}
        initial={false}
        animate={{ x: lit && !reduce ? "200%" : "-100%" }}
        transition={lit ? { duration: 0.48, ease: "easeInOut" } : { duration: 0 }}
      />
      {ripples.map((id) => (
        <motion.span
          key={id}
          aria-hidden
          className="pointer-events-none absolute left-[calc(50%-45px)] top-[calc(50%-45px)] h-[90px] w-[90px] rounded-full bg-teal-300/40"
          initial={{ scale: 0, opacity: 0.55 }}
          animate={{ scale: 5.5, opacity: 0 }}
          transition={{ duration: 0.62, ease: "easeOut" }}
        />
      ))}
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={status}
          className="relative z-10 flex items-center gap-2.5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {status === "loading" && (
            <>
              <motion.span
                aria-hidden
                className="h-[17px] w-[17px] rounded-full border-2 border-brand-on/30 border-t-brand-on"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.7, repeat: Infinity, ease: "linear" }}
              />
              Conectando…
            </>
          )}
          {status === "success" && (
            <>
              <Check size={18} aria-hidden />
              ¡Listo!
            </>
          )}
          {status === "idle" && children}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  )
}

const checkCls = "h-5 w-5 shrink-0 accent-secondary"
const linkCls = "font-semibold text-brand underline underline-offset-2 hover:text-ink"

function OAuthRow() {
  const login = useAuthStore((s) => s.login)
  const { run, status } = useFx()
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3" aria-hidden>
        <span className="h-px flex-1 bg-edge/10" />
        <span className="text-xs tracking-wide text-ink-faint">o continuá con</span>
        <span className="h-px flex-1 bg-edge/10" />
      </div>
      <p className="sr-only">o continuá con</p>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {OAUTH.map((p) => (
          <motion.button
            key={p}
            type="button"
            disabled={status !== "idle"}
            whileTap={{ scale: 0.97 }}
            className="min-h-11 rounded-xl border border-edge/10 bg-glass px-2 text-sm text-ink-soft [&:last-child:nth-child(odd)]:col-span-2 sm:[&:last-child:nth-child(odd)]:col-span-1 transition-colors hover:border-edge/20 hover:bg-glass-hi hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => {
              toast.info(`${p}: demo, sin proveedor real en Sprint 1`)
              run(() => login(`${p.toLowerCase()}@demo.local`))
            }}
          >
            {p}
          </motion.button>
        ))}
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Formularios (misma lógica, validación y store que antes)
 * ──────────────────────────────────────────────────────────────────────────── */

function LoginForm() {
  const login = useAuthStore((s) => s.login)
  const { run } = useFx()
  const f = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) })
  const e = f.formState.errors
  const tone = useFormTone(Object.keys(e).length > 0)
  return (
    <form noValidate onSubmit={f.handleSubmit((d) => run(() => login(d.email)))} className="space-y-3.5" aria-label="Iniciar sesión" {...tone}>
      <FloatingField label="Email" type="email" autoComplete="email" error={e.email?.message} registration={f.register("email")} />
      <PasswordField label="Clave" autoComplete="current-password" error={e.password?.message} registration={f.register("password")} />
      <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm text-ink-soft">
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" className={checkCls} {...f.register("remember")} /> Recordarme
        </label>
        <Link to="/auth/forgot" className={linkCls}>
          ¿Olvidaste tu clave?
        </Link>
      </div>
      <CtaButton>Entrar a la manada</CtaButton>
      <OAuthRow />
    </form>
  )
}

function RegisterForm() {
  const register_ = useAuthStore((s) => s.register)
  const { run } = useFx()
  const f = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema), defaultValues: { password: "" } })
  const e = f.formState.errors
  const tone = useFormTone(Object.keys(e).length > 0)
  const pw = f.watch("password") ?? ""
  const score = strength(pw)
  return (
    <form
      noValidate
      onSubmit={f.handleSubmit((d) =>
        run(() => {
          register_(d.email)
          toast.success("Cuenta creada. Verificación de email: mock, saltada en Sprint 1")
        }),
      )}
      className="relative space-y-3.5"
      aria-label="Crear cuenta"
      {...tone}
    >
      <FloatingField label="Email" type="email" autoComplete="email" error={e.email?.message} registration={f.register("email")} />
      <PasswordField label="Clave" autoComplete="new-password" error={e.password?.message} registration={f.register("password")} />
      {pw && (
        <div aria-live="polite">
          <div className="h-2 overflow-hidden rounded-full bg-edge/10">
            <div className={`h-full transition-all ${STRENGTH_COLOR[score]}`} style={{ width: `${((score + 1) / 5) * 100}%` }} />
          </div>
          <p className="mt-1 text-sm text-ink-muted">Fortaleza: {STRENGTH_LABEL[score]}</p>
        </div>
      )}
      <PasswordField label="Confirmar clave" autoComplete="new-password" error={e.confirm?.message} registration={f.register("confirm")} />
      {/* honeypot invisible para bots */}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" {...f.register("website")} />
      <div className="text-sm text-ink-soft">
        <label className="flex min-h-11 items-start gap-2">
          <input type="checkbox" className={cn(checkCls, "mt-2.5")} aria-invalid={!!e.terms} {...f.register("terms")} />
          <span className="pt-2.5">
            Acepto los{" "}
            <Link to="/terms" className={linkCls}>
              Términos y Condiciones
            </Link>
          </span>
        </label>
        {e.terms && (
          <p role="alert" className="text-sm text-danger">
            {e.terms.message}
          </p>
        )}
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" className={checkCls} {...f.register("newsletter")} /> Quiero recibir novedades (opcional)
        </label>
      </div>
      <CtaButton>Únete a la Manada</CtaButton>
      <OAuthRow />
    </form>
  )
}

function ForgotForm() {
  const navigate = useNavigate()
  const { run } = useFx()
  const f = useForm<z.infer<typeof forgotSchema>>({ resolver: zodResolver(forgotSchema) })
  const e = f.formState.errors
  const tone = useFormTone(Object.keys(e).length > 0)
  return (
    <form
      noValidate
      onSubmit={f.handleSubmit(() =>
        run(() => {
          toast.success("Si el email existe, te enviamos un enlace mágico (válido 15 min).")
          navigate("/auth/login")
        }),
      )}
      className="space-y-3.5"
      aria-label="Recuperar clave"
      {...tone}
    >
      <FloatingField label="Email" type="email" autoComplete="email" error={e.email?.message} registration={f.register("email")} />
      <CtaButton>Enviar enlace</CtaButton>
      <Link to="/auth/login" className={cn(linkCls, "block text-center text-sm")}>
        Volver a iniciar sesión
      </Link>
    </form>
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Tarjeta de acceso + página
 * ──────────────────────────────────────────────────────────────────────────── */

type View = "login" | "register" | "forgot"

const COPY: Record<View, { title: string; sub: string }> = {
  login: { title: "Tu manada te esperaba", sub: "Entrá para volver con tu gente." },
  register: { title: "Bienvenidx a tu manada", sub: "Creá tu cuenta en un minuto." },
  forgot: { title: "Recuperá tu clave", sub: "Te mandamos un enlace para volver a entrar." },
}

function ViewTabs({ view }: { view: "login" | "register" }) {
  const tabs = [
    { v: "login", to: "/auth/login", label: "Iniciar sesión" },
    { v: "register", to: "/auth/register", label: "Registro" },
  ] as const
  return (
    <nav aria-label="Tipo de acceso" className="mb-7 grid grid-cols-2 rounded-xl border border-edge/10 bg-edge/5 p-1">
      {tabs.map((t) => {
        const active = t.v === view
        return (
          <Link
            key={t.v}
            to={t.to}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex min-h-11 items-center justify-center rounded-lg text-sm font-semibold transition-colors",
              active ? "text-ink" : "text-ink-muted hover:text-ink",
            )}
          >
            {active && (
              <motion.span
                layoutId="auth-tab"
                aria-hidden
                className="absolute inset-0 rounded-lg border border-edge/15 bg-glass-hi"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
              />
            )}
            <span className="relative">{t.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

function AuthCard({ view, tone }: { view: View; tone: Tone }) {
  const copy = COPY[view]
  const t = TONES[tone]
  const light = usePrivacyMode().mode !== "fetish"
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        boxShadow: light
          ? `0 30px 80px rgba(13,148,136,0.18), 0 0 70px ${rgba(t.a, 0.18)}, inset 0 1px 0 rgba(255,255,255,0.9)`
          : `0 40px 100px rgba(0,0,0,0.52), 0 0 70px ${rgba(t.a, 0.16)}, inset 0 1px 0 rgba(255,255,255,0.08)`,
      }}
      transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1], boxShadow: { duration: 0.6 } }}
      className="relative w-full max-w-[440px] rounded-[22px] border border-edge/[0.14] bg-glass-field p-6 backdrop-blur-[28px] sm:p-9"
    >
      <div aria-hidden className="absolute inset-x-[10%] top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

      {view !== "forgot" && <ViewTabs view={view} />}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="mb-6">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-edge/15 bg-glass-field text-brand">
              <PawPrint size={22} aria-hidden />
            </div>
            <h1 className="mb-1.5 bg-gradient-to-br from-ink to-brand bg-clip-text font-display text-[32px] leading-[1.15] tracking-tight text-transparent">
              {copy.title}
            </h1>
            <p className="text-[15px] text-ink-muted">{copy.sub}</p>
          </div>

          {view === "login" && (
            <>
              <LoginForm />
              <p className="mt-5 text-center text-sm text-ink-soft">
                ¿Sin cuenta?{" "}
                <Link to="/auth/register" className={linkCls}>
                  Registrate
                </Link>
              </p>
            </>
          )}
          {view === "register" && (
            <>
              <RegisterForm />
              <p className="mt-5 text-center text-sm text-ink-soft">
                ¿Ya tenés cuenta?{" "}
                <Link to="/auth/login" className={linkCls}>
                  Iniciá sesión
                </Link>
              </p>
            </>
          )}
          {view === "forgot" && <ForgotForm />}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  )
}

export function Auth() {
  const { view } = useParams()
  const reduce = !!useReducedMotion()

  const [focus, setFocus] = React.useState(false)
  const [error, setError] = React.useState(false)
  const [status, setStatus] = React.useState<Status>("idle")
  const timers = React.useRef<number[]>([])
  React.useEffect(() => () => timers.current.forEach(window.clearTimeout), [])

  const busy = React.useRef(false)
  const run = React.useCallback((done: () => void) => {
    if (busy.current) return
    busy.current = true
    setFocus(false)
    setStatus("loading")
    timers.current.push(
      window.setTimeout(() => {
        setStatus("success")
        timers.current.push(
          window.setTimeout(() => {
            busy.current = false
            done()
            setStatus("idle")
          }, 900),
        )
      }, 700),
    )
  }, [])

  const fx = React.useMemo<Fx>(() => ({ status, setFocus, setError, run }), [status, run])

  // Parallax del orbe con el mouse
  const rawX = useMotionValue(0.5)
  const rawY = useMotionValue(0.5)
  const springX = useSpring(rawX, { stiffness: 22, damping: 14 })
  const springY = useSpring(rawY, { stiffness: 22, damping: 14 })
  const onMouseMove = (ev: React.MouseEvent) => {
    rawX.set(ev.clientX / window.innerWidth)
    rawY.set(ev.clientY / window.innerHeight)
  }

  if (view !== "login" && view !== "register" && view !== "forgot") return <Navigate to="/auth/login" replace />

  const tone: Tone = status === "success" ? "success" : status === "loading" ? "loading" : error ? "error" : focus ? "focus" : "default"

  return (
    <FxContext.Provider value={fx}>
      <main
        onMouseMove={reduce ? undefined : onMouseMove}
        className="relative flex min-h-[calc(100dvh-64px)] items-center justify-center px-4 py-10"
      >
        <div aria-hidden className="fixed inset-0 -z-10">
          <Background still={reduce} />
          <Orb tone={tone} springX={springX} springY={springY} still={reduce} />
        </div>
        <AuthCard view={view} tone={tone} />
      </main>
    </FxContext.Provider>
  )
}
