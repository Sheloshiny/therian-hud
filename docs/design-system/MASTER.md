# Design System MASTER — Therian & Furry Community Hub

> **Proyecto:** Therian & Furry Community Hub  
> **Versión:** 1.0 — Sprint 1 (boceto para aprobación de cliente)  
> **Fuente:** skill `ui-ux-pro-max` (Prioridad 1 — Sistema base) + `docs/especificacion_sprint1.md`  
> **Estado:** Aprobado como sistema base inicial. No sobrescribir `tailwind.config` ni `index.css` una vez aprobada la paleta.

---

## 1. Producto y audiencia

- **Tipo:** Plataforma social de encuentros (Entertainment / Social, híbrido con tooling de comunidad).
- **Audiencia:** Usuarios finales (C-end), comunidades therian y furry, 13+ (con modo +18 separado).
- **Estética clave:** *Cute Animal Maximalism* — colores vivos, saturados, dinámicos; toques tiernos de animales (patitas, hocicos, orejas, colas, corazones con garras); fondos con gradientes multicolor, patrones de huellas, texturas de peluche.
- **Tono de copia:** Cálido, inclusivo, sin jerga excluyente. "Bienvenidx a tu manada", "Tu fursona brilla aquí".

---

## 2. Paleta de colores — Modo Estándar (Maximalista tierno / vivo)

Tokens semánticos (sin hex crudo en componentes). Colores elegidos para cumplir WCAG 2.1 AA (4.5:1 texto normal, 3:1 gráficos/grandes).

| Token | Valor Tailwind | Uso |
|-------|---------------|-----|
| `--color-primary` | `#EF4444` (rosa/magenta eléctrico vivo) | CTA primario, enlaces principales, elementos de marca |
| `--color-primary-hover` | `#DC2626` | Estado hover del primario |
| `--color-secondary` | `#06B6D4` (cian neón) | Secundario, acentos de UI, badges |
| `--color-accent` | `#FACC15` (amarillo sol) | Acentos destacados, notificaciones leves |
| `--color-accent-2` | `#FB923C` (naranja mandarina) | Acento secundario, alertas suaves |
| `--color-accent-3` | `#A3E635` (verde lima) | Éxito, confirmaciones, "match" |
| `--color-accent-4` | `#F472B6` (rosa chicle) | Detalles tiernos, toques animales |
| `--color-accent-5` | `#C084FC` (lila vibrante) | Detalles secundarios, UI suave |
| `--color-bg` | Gradiente multicolor suave (ver gradientes) | Fondo principal de la app |
| `--color-surface` | `rgba(255,255,255,0.85)` | Cards, superficies elevadas |
| `--color-surface-elev` | `rgba(255,255,255,0.92)` | Modales, paneles flotantes |
| `--color-text` | `#111827` | Texto primario (casi negro, alto contraste) |
| `--color-text-secondary` | `#4B5563` | Texto secundario, subtítulos |
| `--color-text-muted` | `#9CA3AF` | Texto de ayuda, placeholders, captions |
| `--color-border` | `#E5E7EB` | Bordes, divisores |
| `--color-error` | `#EF4444` | Errores, destructivo |
| `--color-success` | `#A3E635` | Éxito, confirmaciones |
| `--color-warning` | `#FB923C` | Advertencias suaves |
| `--color-focus` | `#06B6D4` | Anillo de foco (2-4px) |

### Gradientes de fondo (estándar)
- `--gradient-hero`: `linear-gradient(135deg, #EF4444 0%, #06B6D4 50%, #FACC15 100%)`
- `--gradient-surface`: `linear-gradient(180deg, rgba(255,255,255,0.9) 0%, rgba(249,250,251,0.7) 100%)`
- Patrón de huellas (SVG repetido) como textura sutil de fondo en secciones hero.

---

## 3. Paleta de colores — Modo Fetichista (interruptor "Patita")

Paleta oscura/provocadora: negro, burdeos, dorado, neón rosa. Aplicada mediante override de tokens CSS en `:root[data-theme="fetish"]` (cross-fade 600ms, sin recarga).

| Token | Valor fetichista | Uso |
|-------|-----------------|-----|
| `--color-primary` | `#D946EF` (neón rosa/magenta oscuro) | CTA primario en modo fetish |
| `--color-secondary` | `#F43F5E` (rosa neón oscuro) | Secundario fetish |
| `--color-accent` | `#FBBF24` (dorado) | Acentos dorados, premium |
| `--color-accent-2` | `#C026D3` (púrpura neón) | Acento secundario fetish |
| `--color-bg` | `#09090B` (casi negro) | Fondo oscuro |
| `--color-surface` | `#18181B` | Cards/superficies oscuras |
| `--color-surface-elev` | `#27272A` | Modales oscuros elevados |
| `--color-text` | `#F4F4F5` | Texto primario claro |
| `--color-text-secondary` | `#A1A1AA` | Texto secundario oscuro |
| `--color-text-muted` | `#71717A` | Texto muted oscuro |
| `--color-border` | `#3F3F46` | Bordes oscuros |
| `--color-error` | `#F87171` | Error en modo oscuro |
| `--color-success` | `#4ADE80` | Éxito en modo oscuro |
| `--color-warning` | `#FCD34D` | Advertencia en modo oscuro |
| `--color-focus` | `#FBBF24` | Foco dorado |

### Gradientes fetichista
- `--gradient-hero`: `linear-gradient(135deg, #09090B 0%, #4C0519 50%, #D946EF 100%)`
- Efecto brillo pulsante en la patita del switch (modo fetish).

---

## 4. Tipografía

| Rol | Familia | Tamaño | Peso | Line-height | Uso |
|-----|---------|--------|------|-------------|-----|
| `--font-display` | `Fredoka One` (display) / fallback `Baloo 2`, system-ui | — | 400 | 1.1–1.25 | Títulos grandes, Hero, branding |
| `--font-ui` | `Inter` / `DM Sans` (UI) | — | 400 | 1.5–1.6 | Cuerpo, navegación, formularios |
| `--text-xs` | font-ui | 0.75rem (12px) | 400 | 1.4 | Captions, etiquetas pequeñas |
| `--text-sm` | font-ui | 0.875rem (14px) | 400 | 1.5 | Texto secundario, helper text |
| `--text-base` | font-ui | 1rem (16px) | 400 | 1.6 | Cuerpo base (mínimo accesible) |
| `--text-lg` | font-ui | 1.125rem (18px) | 500 | 1.5 | Subtítulos, labels de formulario |
| `--text-xl` | font-ui | 1.25rem (20px) | 600 | 1.5 | Títulos de sección |
| `--text-2xl` | font-ui | 1.5rem (24px) | 700 | 1.4 | Títulos de página |
| `--text-3xl` | font-display | 1.875rem (30px) | 400 | 1.25 | Títulos hero grandes |
| `--text-4xl` | font-display | 2.25rem (36px) | 400 | 1.2 | Hero principal |
| `--text-5xl` | font-display | 3rem (48px) | 400 | 1.1 | Hero display masivo |

**Jerarquía de pesos:** Headings bold (600–700 para display, 500–600 para UI), body regular (400), labels medium (500). Nunca texto body menor a 12px. Soporte de escalado del sistema (no truncar texto que crece).

---

## 5. Estructura de layout base

### Breakpoints (mobile-first, sistemáticos)
| Nombre | Valor | Uso |
|--------|-------|-----|
| `sm` | 640px | Teléfono pequeño / landscape |
| `md` | 768px | Tablet pequeña |
| `lg` | 1024px | Tablet / escritorio pequeño (sidebar aparece) |
| `xl` | 1280px | Escritorio |
| `2xl` | 1536px | Escritorio grande |

### Contenedor
- `max-w-7xl` en escritorio, padding adaptativo (`px-4` móvil → `px-8` lg).
- Nunca anchos fijos en px para contenedores de contenido.

### Espaciado (sistema 4/8dp)
Escala base: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96.
- Sección vertical: `py-16` (móvil) → `py-24` (desktop).
- Gap entre componentes: `gap-4`, `gap-6`, `gap-8`.
- Padding de card: `p-6` (móvil) → `p-8` (desktop).

### Radio de bordes
- `rounded-sm` = 0.25rem (4px) — inputs pequeños, badges.
- `rounded-md` = 0.375rem (6px) — botones, cards.
- `rounded-lg` = 0.5rem (8px) — modales, paneles.
- `rounded-xl` = 0.75rem (12px) — containers grandes, avatares circulares usan `rounded-full`.
- Elementos con estilo animal pueden usar `rounded-full` (patitas, avatares).

### Sombras / elevación consistente
- `shadow-sm` — inputs, bordes sutiles.
- `shadow-md` — cards, tarjetas feed.
- `shadow-lg` — modales, dropdowns.
- `shadow-xl` — paneles flotantes, hero overlay.
- Nunca valores de sombra aleatorios por pantalla.

### Z-index scale
- 0: base
- 10: dropdowns
- 20: sticky nav
- 40: modales
- 100: toast/notificaciones
- 1000: tooltips

### Animación y movimiento (tokens globales)
- Duración micro-interacción: 150–300ms (ease-out entrar, ease-in salir).
- Transición de tema (Patita Switch): cross-fade 600ms en `:root`.
- Flip animation login/registro: 400ms spring.
- Respetar `prefers-reduced-motion` (desactivar/reducir animaciones).
- Solo transform/opacity para animaciones de rendimiento (evitar width/height/top/left).

---

## 6. Componentes shadcn/ui recomendados y adaptación

| Componente shadcn | Uso en el proyecto | Adaptación a la paleta |
|-------------------|-------------------|------------------------|
| `button` | CTA primario/secundario, acciones feed, switch patita | `--color-primary` / hover, radio `rounded-md`, focus ring `--color-focus` |
| `card` | Tarjetas feed, perfil, eventos, discovery | `--color-surface`, `shadow-md`, borde `--color-border`, radio `rounded-lg` |
| `input` | Formularios login/onboarding/búsqueda | Label visible, error debajo, focus ring, 44px altura mínima |
| `label` | Todos los campos de formulario | Nunca placeholder-only, texto `--text-lg` |
| `dialog` | Modales de edición, match, alertas | `--color-surface-elev`, `shadow-xl`, scrim 40–60% |
| `popover` | Menús de acciones (⋮), selector especie | `--color-surface-elev`, borde sutil |
| `select` | Especies, intención, alcance | Multi-select con chips (paso 2 onboarding) |
| `tabs` | Navegación perfil (Muro/Álbumes/Pensamientos/Comunidades/Info) | Sticky, estado activo con `--color-primary` |
| `scroll-area` | Listas de chat, feed | Barras de desplazamiento sutiles |
| `sheet` | Paneles laterales (filtros búsqueda, perfil rápido) | `--color-surface-elev` |
| `toast` | Notificaciones chat, errores, éxito | `sonner` con `aria-live="polite"`, auto-dismiss 3–5s |
| `switch` | Interruptor Patita (base) | Personalizado: SVG huella 48×48, pulgar cojín + 4 dedos |
| `avatar` | Perfiles, comentarios | `rounded-full`, anillo color = especie principal |
| `badge` | Badges de especie, intención, modo fetish | Pill `rounded-full`, `--color-accent` |
| `separator` | Divisores secciones | `--color-border` |

**Regla:** Un solo CTA primario por pantalla; acciones secundarias visualmente subordinadas. No emojis como iconos estructurales — usar SVG/Lucide consistentes.

---

## 7. Iconografía y micro-interacciones

- Set propio SVG: patitas, hocicos, orejas, colas, corazones con garras, huellas brillantes. Estilo flat, stroke variable, micro-bounce en hover.
- Animaciones (Framer Motion / React Spring): tarjetas que "respiran", botones que se estiran como goma, confetti de huellas al match, transiciones de página page-flip suave.
- Reduced-motion respetado siempre.

---

## 8. Accesibilidad (WCAG 2.1 AA) — no negociable

- Contraste mínimo 4.5:1 texto, 3:1 elementos gráficos (verificarse en AMBOS temas, estándar y fetichista).
- Navegación 100% por teclado, `focus-visible` evidente (anillo 2–4px `--color-focus`).
- Alt text descriptivo en todo media; `aria-labels` en controles solo-icono.
- Touch targets mínimos 44×44pt (iOS) / 48×48dp (Android), 8px+ entre targets.
- Modo high-contrast y reduced-motion alternables desde onboarding.
- Skip to main content para teclado. Jerarquía de headings h1→h6 sin saltos.
- Color no es el único indicador de información (añadir icono/texto).

---

## 9. Tokens listos para pegar

### tailwind.config.ts (extracto relevante)
```ts
import type { Config } from "tailwindcss"

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Fredoka One", "Baloo 2", "system-ui", "sans-serif"],
        ui: ["Inter", "DM Sans", "system-ui", "sans-serif"],
      },
      colors: {
        // Estándar
        primary: "#EF4444",
        "primary-hover": "#DC2626",
        secondary: "#06B6D4",
        accent: "#FACC15",
        "accent-2": "#FB923C",
        "accent-3": "#A3E635",
        "accent-4": "#F472B6",
        "accent-5": "#C084FC",
        surface: "rgba(255,255,255,0.85)",
        "surface-elev": "rgba(255,255,255,0.92)",
        text: "#111827",
        "text-secondary": "#4B5563",
        "text-muted": "#9CA3AF",
        border: "#E5E7EB",
        error: "#EF4444",
        success: "#A3E635",
        warning: "#FB923C",
        focus: "#06B6D4",
        // Fetichista (overriden via [data-theme="fetish"])
      },
      borderRadius: {
        sm: "4px",
        md: "6px",
        lg: "8px",
        xl: "12px",
        full: "9999px",
      },
      animation: {
        "paw-pulse": "pawPulse 2s infinite ease-in-out",
        "card-breathe": "cardBreathe 4s infinite ease-in-out",
      },
      keyframes: {
        pawPulse: {
          "0%, 100%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.05)", opacity: "0.85" },
        },
        cardBreathe: {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.02)" },
        },
      },
    },
  },
  plugins: [],
}
export default config
```

### index.css (variables CSS + theme)
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --color-primary: #EF4444;
    --color-primary-hover: #DC2626;
    --color-secondary: #06B6D4;
    --color-accent: #FACC15;
    --color-accent-2: #FB923C;
    --color-accent-3: #A3E635;
    --color-accent-4: #F472B6;
    --color-accent-5: #C084FC;
    --color-bg: linear-gradient(135deg, #EF4444 0%, #06B6D4 50%, #FACC15 100%);
    --color-surface: rgba(255,255,255,0.85);
    --color-surface-elev: rgba(255,255,255,0.92);
    --color-text: #111827;
    --color-text-secondary: #4B5563;
    --color-text-muted: #9CA3AF;
    --color-border: #E5E7EB;
    --color-error: #EF4444;
    --color-success: #A3E635;
    --color-warning: #FB923C;
    --color-focus: #06B6D4;
    --gradient-hero: linear-gradient(135deg, #EF4444 0%, #06B6D4 50%, #FACC15 100%);
    --radius-sm: 4px;
    --radius-md: 6px;
    --radius-lg: 8px;
    --radius-xl: 12px;
    --transition-theme: 600ms cross-fade;
    --font-display: "Fredoka One", "Baloo 2", system-ui, sans-serif;
    --font-ui: "Inter", "DM Sans", system-ui, sans-serif;
  }

  /* Modo fetichista — override de tokens vía data-theme */
  [data-theme="fetish"] {
    --color-primary: #D946EF;
    --color-primary-hover: #C026D3;
    --color-secondary: #F43F5E;
    --color-accent: #FBBF24;
    --color-accent-2: #C026D3;
    --color-bg: #09090B;
    --color-surface: #18181B;
    --color-surface-elev: #27272A;
    --color-text: #F4F4F5;
    --color-text-secondary: #A1A1AA;
    --color-text-muted: #71717A;
    --color-border: #3F3F46;
    --color-error: #F87171;
    --color-success: #4ADE80;
    --color-warning: #FCD34D;
    --color-focus: #FBBF24;
    --gradient-hero: linear-gradient(135deg, #09090B 0%, #4C0519 50%, #D946EF 100%);
  }

  html {
    scroll-behavior: smooth;
    font-smoothing: antialiased;
  }

  body {
    background: var(--color-bg);
    color: var(--color-text);
    font-family: var(--font-ui);
    transition: background-color 600ms ease, color 600ms ease;
    min-height: 100dvh;
  }

  /* Focus visible */
  :focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  /* Reduced motion */
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
}
```

---

## 10. Jerarquía de skills (recordatorio del proyecto)

- **Prioridad 1 (Sistema base):** `ui-ux-pro-max` — tokens iniciales (colores, fuentes, layout). ✅ Definido arriba.
- **Prioridad 2 (Refinamiento):** `impeccable` — solo cuando se pida auditar/pulir una vista ya creada.
- **Restricción:** Nunca invocar dos skills de diseño en el mismo turno ni sobrescribir `tailwind.config` ni `index.css` una vez aprobada la paleta inicial.

---

> Este MASTER.md es el Source of Truth. Las overrides por página viven en `design-system/pages/<pagina>.md` si fueran necesarias.