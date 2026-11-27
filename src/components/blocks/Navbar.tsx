"use client"

import * as React from "react"
import { Link, useLocation } from "react-router-dom"
import { Menu, Heart, Users, Search, PawPrint, LogOut, MessageCircle, User, FileText } from "lucide-react"
import { cn } from "@/lib/utils"
import { PawSwitch } from "@/components/blocks/PawSwitch"
import { motion, AnimatePresence } from "framer-motion"
import { usePrivacyMode } from "@/components/providers/PrivacyModeProvider"
import { UserDropdownMenu } from "@/components/blocks/UserDropdownMenu"
import { useAuthStore } from "@/store/useAuthStore"

interface NavbarProps {
  user?: { name: string; avatar?: string } | null
  onLogout?: () => void
}

const NAV_ITEMS = [
  { href: "/app/feed", label: "Feed", icon: Heart },
  { href: "/app/discover", label: "Descubrir", icon: Users },
  { href: "/app/chat", label: "Chat", icon: MessageCircle },
  { href: "/app/search", label: "Buscar", icon: Search },
  { href: "/app/profile", label: "Perfil", icon: PawPrint },
]

const PUBLIC_ITEMS = [
  { href: "/#features", label: "Características" },
  { href: "/#comunidad", label: "Comunidad" },
  { href: "/#pilares", label: "Pilares" },
  { href: "/#faq", label: "Preguntas" },
]

export function Navbar({ user, onLogout }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const { pathname } = useLocation()
  const inApp = pathname.startsWith("/app")
  const { mode } = usePrivacyMode()
  // Modo estándar: todo el sitio es claro (aguamarina). El Inicio siempre usa cristal blanco; el resto solo se oscurece en modo fetichista.
  const light = pathname === "/" || mode !== "fetish"
  const isActive = (href: string) => pathname === href
  const hasProfile = useAuthStore((s) => !!s.profile)
  // Logo público solo en Landing y Auth. Dentro de la sesión nunca saca al usuario a la Landing.
  const publicLogo = !user || pathname === "/" || pathname.startsWith("/auth")

  return (
    <nav className={cn(
      "sticky top-0 z-40 w-full border-b backdrop-blur-sm md:backdrop-blur-md",
      light
        ? "border-white/80 bg-white/60 text-slate-900 shadow-[0_4px_24px_rgba(13,148,136,0.12)] backdrop-blur-sm md:backdrop-blur-xl"
        : inApp
          ? "border-white/10 bg-canvas/85 text-white backdrop-blur-sm md:backdrop-blur-xl"
          : "border-white/20 bg-slate-900/30 text-white shadow-lg",
    )}>
      <div className={cn("flex items-center justify-between px-4 py-3", !inApp && "mx-auto max-w-7xl")}>
        {/* Marca */}
        {publicLogo ? (
          <Link to="/" className="flex min-w-0 shrink items-center gap-2">
            <LogoMark light={light} inApp={inApp} />
            <span className={cn("whitespace-nowrap font-display text-base font-bold tracking-tight sm:text-xl", light ? "text-slate-900" : "text-white")}>Therian<span className={light ? "text-teal-700" : "text-brand"}>&amp;Furry</span>Hub</span>
          </Link>
        ) : hasProfile ? (
          <Link to="/app/feed" aria-label="Ir al feed" className="flex items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60">
            <LogoMark light={light} inApp={inApp} />
          </Link>
        ) : (
          <span className="flex items-center"><LogoMark light={light} inApp={inApp} /></span>
        )}

        {/* Enlaces de navegación (desktop) */}
        {!inApp && (
          <div className="hidden md:flex items-center gap-6">
            {PUBLIC_ITEMS.map((item) => (
              <Link key={item.href} to={item.href}
                className={cn("group relative px-3 py-2 text-sm font-medium transition-colors", light ? "text-slate-700 hover:text-slate-950" : "text-white/80 hover:text-white")}>
                {item.label}
                <span aria-hidden className={cn("absolute -bottom-0.5 left-3 h-0.5 w-0 transition-all duration-300 group-hover:w-[calc(100%-1.5rem)]", light ? "bg-teal-600" : "bg-white/70")} />
              </Link>
            ))}
            {user && (
              <Link to="/app/feed" className={cn("px-3 py-2 text-sm font-semibold", light ? "text-teal-700 hover:text-slate-950" : "text-brand hover:text-ink")}>Ir a la app</Link>
            )}
          </div>
        )}
        <div className={cn("hidden items-center gap-1", inApp && "md:flex")}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                to={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  isActive(item.href)
                    ? light ? "border border-teal-600/30 bg-teal-500/15 text-teal-800 backdrop-blur-md" : "border border-brand/25 bg-brand/15 text-brand backdrop-blur-md"
                    : light ? "text-slate-700 hover:text-slate-950 hover:bg-white/80" : "text-white/65 hover:text-white hover:bg-white/10",
                )}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>

        {/* Acciones derecha */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <PawSwitch size="sm" />
              <div className={cn("pl-2 border-l", light ? "border-slate-900/10" : inApp ? "border-white/10" : "border-white/20")}>
                <UserDropdownMenu user={user} onLogout={onLogout ?? (() => {})} light={light} />
              </div>
            </>
          ) : (
            <>
              <Link
                to="/auth/login"
                className={cn("hidden rounded-lg px-4 py-2 text-sm font-medium transition-colors sm:inline-block", light ? "text-slate-800 hover:bg-white/80" : "text-white/90 hover:bg-white/20")}
              >
                Iniciar sesión
              </Link>
              <Link
                to="/auth/register"
                className={cn("inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-semibold backdrop-blur-sm sm:px-5 transition-all duration-300", light ? "border-slate-900 bg-slate-900 text-white hover:bg-slate-800" : "border-white/30 bg-white/20 text-white hover:bg-white/30")}
              >
                <PawPrint size={16} aria-hidden className="hidden sm:block" /> Sumate<span className="hidden sm:inline">&nbsp;a la manada</span>
              </Link>
            </>
          )}
        </div>

        {/* Botón menú móvil */}
        {!inApp && <button
          onClick={() => setMobileMenuOpen((p) => !p)}
          className={cn("md:hidden p-2 rounded-md transition-colors", light ? "text-slate-900 hover:bg-white/80" : inApp ? "text-white/70 hover:text-white hover:bg-white/10" : "text-white hover:bg-white/20")}
          aria-label="Abrir menú"
          aria-expanded={mobileMenuOpen}
        >
          <Menu size={22} />
        </button>}
      </div>

      {/* Menú móvil */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className={cn("md:hidden border-t p-4 space-y-2 backdrop-blur", light ? "border-white/80 bg-white/85 text-slate-900" : inApp ? "border-white/10 bg-canvas/90 text-white" : "border-white/20 bg-slate-900/70 text-white")}
          >
            {!inApp && PUBLIC_ITEMS.map((item) => (
              <Link key={item.href} to={item.href} onClick={() => setMobileMenuOpen(false)}
                className={cn("block rounded-md px-3 py-2 text-sm font-medium", light ? "text-slate-800 hover:bg-white/80" : "text-white/90 hover:bg-white/20")}>
                {item.label}
              </Link>
            ))}
            {!inApp && !user && (
              <Link to="/auth/login" onClick={() => setMobileMenuOpen(false)} className={cn("block rounded-md px-3 py-2 text-sm font-medium", light ? "text-slate-800 hover:bg-white/80" : "text-white/90 hover:bg-white/20")}>
                Iniciar sesión
              </Link>
            )}
            {(inApp || user) && NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                    isActive(item.href) ? (light ? "border border-teal-600/30 bg-teal-500/15 text-teal-800" : "border border-brand/25 bg-brand/15 text-brand") : light ? "text-slate-800 hover:bg-white/80" : !inApp ? "text-white/90 hover:bg-white/20" : "text-white/70 hover:text-white hover:bg-white/10",
                  )}
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </Link>
              )
            })}
            {user && (
              <div className={cn("pt-4 border-t space-y-1", light ? "border-slate-900/10" : inApp ? "border-white/10" : "border-white/20")}>
                <PawSwitch size="md" />
                {[
                  { to: "/app/profile", label: "Mi perfil", icon: User, show: hasProfile },
                  { to: "/terms", label: "Términos y condiciones", icon: FileText, show: true },
                ].filter((i) => i.show).map(({ to, label, icon: Icon }) => (
                  <Link key={to} to={to} onClick={() => setMobileMenuOpen(false)}
                    className={cn("flex w-full items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors", light ? "text-slate-800 hover:bg-white/80" : "text-white/80 hover:bg-white/10")}>
                    <span>{label}</span><Icon size={18} aria-hidden />
                  </Link>
                ))}
                <button
                  onClick={onLogout}
                  className={cn("w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors hover:bg-red-500/10", light ? "text-red-600" : "text-rose-400")}
                >
                  <span>Cerrar sesión</span>
                  <LogOut size={18} />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}

function LogoMark({ light, inApp }: { light: boolean; inApp: boolean }) {
  return (
    <div className={cn("flex items-center justify-center w-8 h-8 rounded-full font-display font-bold text-xs border backdrop-blur-sm", light ? "border-white/80 bg-white/80 text-teal-700" : inApp ? "border-brand/25 bg-brand/15 text-brand" : "border-white/30 bg-white/20 text-white")}>
      <PawPrint size={16} aria-hidden />
    </div>
  )
}
