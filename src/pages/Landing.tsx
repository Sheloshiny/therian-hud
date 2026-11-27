"use client"

import * as React from "react"
import { Link, useLocation } from "react-router-dom"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import {
  ArrowRight, Calendar, ChevronDown, Compass, ExternalLink, Heart, Lock, MapPin, MessageCircle,
  Megaphone, PawPrint, ShieldCheck, Sparkles, UserRound, Users,
} from "lucide-react"
import { usePrivacyMode } from "@/components/providers/PrivacyModeProvider"
import { cn } from "@/lib/utils"

/* Utilidades de vidrio (solo para la página pública; /app/* no las usa). */
const glass = "backdrop-blur-xl bg-white/60 border border-white/80 text-slate-900 shadow-[0_8px_32px_rgba(13,148,136,0.12)]"
const glassBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border px-8 py-3.5 font-semibold backdrop-blur-sm transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-teal-100"
const btnPrimary = "border-slate-900 bg-slate-900 text-white shadow-lg hover:scale-105 hover:bg-slate-800"
const btnGlass = "border-white/80 bg-white/60 text-slate-900 hover:bg-white/90"

const FEATURES = [
  { icon: UserRound, title: "Perfil de fursona", description: "Elegí hasta 5 especies, tus gustos, tu gear y tu intención. Tu identidad, con tus reglas.", gradient: "from-sky-400/20 to-cyan-400/20" },
  { icon: Compass, title: "Descubrir", description: "Deslizá perfiles compatibles con tu manada y conectá cuando el gusto es mutuo.", gradient: "from-yellow-400/20 to-orange-400/20" },
  { icon: Megaphone, title: "Feed y alertas", description: "Compartí fotos y novedades, o lanzá una alerta de comunidad cuando alguien necesita ayuda.", gradient: "from-rose-400/20 to-pink-400/20" },
  { icon: MessageCircle, title: "Chats y salas", description: "Conversaciones 1 a 1 con estado en vivo y salas grupales para cada walk o taller.", gradient: "from-emerald-400/20 to-green-400/20" },
  { icon: Lock, title: "Modo Patita +18", description: "Un interruptor que cambia el tema y aísla el contenido adulto de quienes no lo activaron.", gradient: "from-fuchsia-400/20 to-purple-400/20" },
  { icon: ShieldCheck, title: "Espacio seguro", description: "Modo estándar desde los 13 años, moderación activa y control total sobre tu visibilidad.", gradient: "from-indigo-400/20 to-blue-400/20" },
]

const EVENTOS = [
  { id: "e1", title: "Furry Fiesta Convención", date: "13 Mar 2027", city: "Barcelona, ES", type: "Convención", image: "https://images.unsplash.com/photo-1543195161-0b974e2c6a30?w=800&q=80" },
  { id: "e2", title: "Therian Walk en el bosque", date: "20 Mar 2027", city: "Barcelona, ES", type: "Walk", image: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&q=80" },
  { id: "e3", title: "Meetup de fursuits locales", date: "03 Abr 2027", city: "Madrid, ES", type: "Meetup", image: "https://images.unsplash.com/photo-1533212773817-e29b23b949f4?w=800&q=80" },
]

const PILARES = [
  { title: "Seguridad", icon: ShieldCheck, desc: "Espacios moderados para que cada persona se sienta protegida, con alertas de comunidad y control de privacidad." },
  { title: "Afecto", icon: Heart, desc: "Conexiones auténticas: amistad, manada, encuentros grupales o romance, a tu ritmo." },
  { title: "Respeto", icon: Users, desc: "Cada identidad es válida. Acá se celebra la diversidad sin juicios." },
]

const FAQ = [
  { q: "¿Qué es una fursona?", a: "Es tu personaje animal antropomorfo, tu representación en la comunidad. Podés tener una o varias." },
  { q: "¿Necesito un fursuit para participar?", a: "No. Podés participar con un avatar, arte, un nombre, o simplemente siendo vos." },
  { q: "¿Cómo funciona el Modo Patita +18?", a: "Es un interruptor que cambia el tema visual y muestra contenido adulto solo entre quienes también lo activaron." },
  { q: "¿Es segura la plataforma para menores?", a: "El modo estándar es apto desde los 13 años. El modo +18 requiere ser mayor de edad." },
]

const SOCIAL = [
  ["Telegram", "https://t.me"],
  ["Instagram", "https://instagram.com"],
  ["X", "https://x.com"],
  ["BlueSky", "https://bsky.app"],
] as const

function EventImage({ src, alt }: { src: string; alt: string }) {
  const [ok, setOk] = React.useState(true)
  return (
    <div className="relative h-44 overflow-hidden bg-gradient-to-br from-white/70 to-teal-100/60">
      {ok ? (
        <img src={src} alt={alt} loading="lazy" onError={() => setOk(false)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      ) : (
        <PawPrint aria-hidden className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 text-teal-700/60" />
      )}
    </div>
  )
}

export function Landing({ onLogin }: { onLogin: () => void }) {
  const [activeFaq, setActiveFaq] = React.useState<number | null>(null)
  const [interested, setInterested] = React.useState<string[]>([])
  const { mode } = usePrivacyMode()
  const { hash } = useLocation()
  const reduce = useReducedMotion()
  const fetish = mode === "fetish"

  // Los enlaces del Navbar usan "/#seccion": hacemos el scroll suave tras navegar.
  React.useEffect(() => {
    if (!hash) return
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" })
  }, [hash, reduce])

  const toggleInterest = (id: string) =>
    setInterested((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  const fade = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, delay },
  })

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-x-clip text-slate-900 selection:bg-teal-300/60">
      {/* Fondo aguamarina claro con destellos difuminados (solo página pública) */}
      <div aria-hidden className="fixed inset-0 -z-10 bg-gradient-to-br from-teal-200 via-cyan-100 to-emerald-100" />
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/4 top-1/4 hidden h-72 w-72 animate-pulse md:block rounded-full bg-teal-300/40 blur-3xl" />
        <div className="absolute right-1/4 top-3/4 hidden h-96 w-96 animate-pulse md:block rounded-full bg-sky-200/50 blur-3xl" />
        <div className="absolute bottom-1/4 left-1/2 hidden h-80 w-80 animate-pulse md:block rounded-full bg-teal-300/40 blur-3xl" />
      </div>

      <main className="flex-1 space-y-24 pb-24">
        {/* HERO */}
        <section id="inicio" className="scroll-mt-20 px-4 pt-16 text-center md:pt-24">
          <div className="mx-auto max-w-4xl">
            <div className={cn(glass, "rounded-3xl p-8 shadow-2xl md:p-12")}>
              <motion.div {...fade()} className="mb-8 inline-flex items-center gap-3 rounded-full border border-white/80 bg-white/70 px-6 py-2.5 text-slate-800 backdrop-blur-sm">
                <Sparkles className="h-5 w-5" aria-hidden />
                <span className="text-sm font-medium">Comunidad para therians y furries</span>
              </motion.div>

              <motion.h1 {...fade(0.1)} className="mb-6 font-display text-5xl font-bold leading-tight tracking-tight md:text-7xl">
                Tu fursona brilla
                <span className="block bg-gradient-to-r from-teal-600 to-sky-600 bg-clip-text text-transparent">en tu manada.</span>
              </motion.h1>

              <motion.p {...fade(0.2)} className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-slate-700 md:text-xl">
                La comunidad social más inclusiva para therians y furries. Hacé amistades, encontrá tu manada,
                descubrí eventos y expresate sin juicios.
              </motion.p>

              <motion.div {...fade(0.3)} className="mb-12 flex flex-col justify-center gap-4 sm:flex-row">
                <Link to="/auth/register" className={cn(glassBtn, btnPrimary)}>
                  Sumate a la manada <ArrowRight size={20} aria-hidden />
                </Link>
                <button type="button" onClick={onLogin} className={cn(glassBtn, btnGlass)}>
                  <PawPrint size={20} aria-hidden /> Probar con cuenta demo
                </button>
              </motion.div>

              <dl className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {[
                  ["12", "especies para elegir"],
                  ["13+", "modo estándar para todas las edades"],
                  ["+18", "modo Patita opcional y aislado"],
                ].map(([n, label]) => (
                  <div key={label} className="rounded-xl border border-white/80 bg-white/60 p-6 backdrop-blur-sm">
                    <dt className="font-display text-3xl font-bold">{n}</dt>
                    <dd className="text-slate-700">{label}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* CARACTERÍSTICAS */}
        <section id="features" className="scroll-mt-20 px-4">
          <div className="mx-auto max-w-7xl">
            <div className="mb-14 text-center">
              <div className={cn(glass, "inline-block rounded-2xl p-8")}>
                <h2 className="mb-3 font-display text-4xl font-bold">Todo lo que tu manada necesita</h2>
                <p className="mx-auto max-w-2xl text-slate-700">Perfiles, descubrimiento, feed, chats y privacidad en un solo lugar pensado para la comunidad.</p>
              </div>
            </div>
            <ul className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, description, gradient }) => (
                <li key={title}
                  className={cn("group rounded-2xl border border-white/80 bg-white/60 bg-gradient-to-br p-8 backdrop-blur-xl transition-all duration-500 hover:-translate-y-2 hover:bg-white/80 hover:shadow-2xl", gradient)}>
                  <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-xl bg-white/80 text-teal-700 backdrop-blur-sm transition-transform duration-300 group-hover:scale-110">
                    <Icon className="h-8 w-8" aria-hidden />
                  </div>
                  <h3 className="mb-3 text-xl font-semibold">{title}</h3>
                  <p className="leading-relaxed text-slate-700">{description}</p>
                  <div aria-hidden className="mt-6 h-1 w-0 bg-gradient-to-r from-teal-500/60 to-transparent transition-all duration-500 group-hover:w-full" />
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* COMUNIDAD / EVENTOS */}
        <section id="comunidad" className="scroll-mt-20 px-4">
          <div className="mx-auto max-w-6xl">
            <div className="mb-10">
              <h2 className="font-display text-3xl font-bold">Eventos de la comunidad</h2>
              <p className="text-slate-700">Convenciones, meetups y walks cerca de tu manada.</p>
            </div>
            <ul className="grid gap-6 md:grid-cols-3">
              {EVENTOS.map((ev) => {
                const on = interested.includes(ev.id)
                return (
                  <li key={ev.id} className={cn(glass, "group overflow-hidden rounded-2xl shadow-lg transition-transform duration-300 hover:-translate-y-1")}>
                    <EventImage src={ev.image} alt={ev.title} />
                    <div className="p-5">
                      <span className="mb-3 inline-block rounded-full border border-teal-600/20 bg-teal-100/80 px-3 py-0.5 text-xs font-medium text-teal-800">{ev.type}</span>
                      <h3 className="mb-3 font-semibold">{ev.title}</h3>
                      <p className="mb-1 flex items-center gap-2 text-sm text-slate-700"><Calendar size={14} aria-hidden /> {ev.date}</p>
                      <p className="mb-5 flex items-center gap-2 text-sm text-slate-700"><MapPin size={14} aria-hidden /> {ev.city}</p>
                      <button type="button" aria-pressed={on} onClick={() => toggleInterest(ev.id)}
                        className={cn("flex w-full items-center justify-center gap-2 rounded-lg border py-2 text-sm font-semibold transition-colors", on ? "border-teal-600/40 bg-teal-100 text-teal-900" : "border-white/80 bg-white/50 text-slate-800 hover:bg-white/90")}>
                        <Heart size={16} aria-hidden className={on ? "fill-current" : ""} /> {on ? "Te interesa" : "Me interesa"}
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>

        {/* PILARES */}
        <section id="pilares" className="scroll-mt-20 px-4">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-12 text-center font-display text-3xl font-bold">Nuestros pilares</h2>
            <ul className="grid gap-8 md:grid-cols-3">
              {PILARES.map(({ title, icon: Icon, desc }) => (
                <li key={title} className={cn(glass, "group rounded-2xl p-8 text-center transition-colors hover:bg-white/80")}>
                  <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full border border-white/80 bg-white/80 text-teal-700 transition-transform duration-300 group-hover:scale-110">
                    <Icon size={28} aria-hidden />
                  </div>
                  <h3 className="mb-3 font-display text-xl font-bold">{title}</h3>
                  <p className="text-sm leading-relaxed text-slate-700">{desc}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 px-4">
          <div className="mx-auto max-w-3xl">
            <h2 className="mb-10 font-display text-3xl font-bold">Preguntas frecuentes</h2>
            <div className="space-y-3">
              {FAQ.map((item, i) => {
                const open = activeFaq === i
                return (
                  <div key={item.q} className={cn(glass, "overflow-hidden rounded-2xl")}>
                    <h3>
                      <button type="button" aria-expanded={open} aria-controls={`faq-${i}`} onClick={() => setActiveFaq(open ? null : i)}
                        className="flex w-full items-center justify-between gap-4 p-6 text-left font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-700">
                        {item.q}
                        <ChevronDown size={18} aria-hidden className={cn("shrink-0 transition-transform duration-300", open && "rotate-180")} />
                      </button>
                    </h3>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div id={`faq-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <p className="px-6 pb-6 text-sm leading-relaxed text-slate-700">{item.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* LLAMADO FINAL */}
        <section className="px-4">
          <div className={cn(glass, "mx-auto max-w-3xl rounded-3xl p-10 text-center shadow-2xl")}>
            <PawPrint className="mx-auto mb-4 h-10 w-10" aria-hidden />
            <h2 className="mb-3 font-display text-3xl font-bold">Tu manada te está esperando</h2>
            <p className="mb-8 text-slate-700">Creá tu perfil en pocos pasos y empezá a conectar.</p>
            <Link to="/auth/register" className={cn(glassBtn, btnPrimary)}>
              Crear mi cuenta <ArrowRight size={20} aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-white/80 bg-white/50 text-slate-800 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <div className="mb-12 grid gap-12 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full border border-white/80 bg-white/80 text-teal-700"><PawPrint size={14} aria-hidden /></div>
                <span className="font-display text-lg font-bold">Therian<span className="text-teal-700">&amp;Furry</span>Hub</span>
              </div>
              <p className="max-w-xs text-sm text-slate-700">Tu comunidad segura e inclusiva para therians y furries. Sumate a la manada.</p>
            </div>
            <div>
              <h4 className="mb-4 font-semibold">Plataforma</h4>
              <ul className="space-y-2 text-sm text-slate-700">
                <li><Link to="/#features" className="hover:text-slate-950">Características</Link></li>
                <li><Link to="/#comunidad" className="hover:text-slate-950">Comunidad</Link></li>
                <li><Link to="/#faq" className="hover:text-slate-950">Preguntas</Link></li>
                <li><Link to="/auth/login" className="hover:text-slate-950">Iniciar sesión</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-semibold">Legal y redes</h4>
              <ul className="space-y-2 text-sm text-slate-700">
                <li><Link to="/terms" className="hover:text-slate-950">Términos y condiciones</Link></li>
                {SOCIAL.map(([name, url]) => (
                  <li key={name}>
                    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-slate-950">
                      {name} <ExternalLink size={12} aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="flex flex-col items-center justify-between gap-4 border-t border-white/80 pt-8 text-xs text-slate-600 md:flex-row">
            <p>© 2026 Therian &amp; Furry Community Hub. Hecho con patitas.</p>
            <p>Modo actual: <span className="font-medium text-slate-900">{fetish ? "Fetichista (+18)" : "Estándar"}</span></p>
          </div>
        </div>
      </footer>
    </div>
  )
}
