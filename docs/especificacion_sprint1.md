# Especificación Técnica y Funcional — Sprint 1
**Proyecto:** Therian & Furry Community Hub  
**Versión:** 1.0  
**Fecha:** 2026-11-27  
**Estado:** Borrador para aprobación del cliente  

---

## 1. Visión y Estilo Visual

### 1.1 Concepto Central
Plataforma web social y de encuentros que unifica a las comunidades **Therian** y **Furry** bajo un mismo techo digital, priorizando la seguridad, la expresión identitaria y el descubrimiento orgánico de conexiones significativas (amistad, manada, encuentros grupales, romance o exploración).

### 1.2 Estética: *Cute Animal Maximalism*
| Dimensión | Definición |
|-----------|------------|
| **Paleta** | Colores vivos, saturados y dinámicos: magenta eléctrico, cian neón, amarillo sol, naranja mandarina, verde lima, rosa chicle, lila vibrante. Fondos con gradientes multicolor, patrones de huellas, siluetas de orejas/colas y texturas de peluche. |
| **Tipografía** | Display: *Fredoka One* / *Baloo 2* (redondeada, amigable, legible). UI: *Inter* / *DM Sans* (neutral, accesible). Tamaños generosos, *line-height* amplio. |
| **Iconografía** | Set propio: patitas, hocicos, orejas, colas, corazones con garras, huellas brillantes. Estilo *flat* con *stroke* variable y *micro-bounce* al hover. |
| **Micro-interacciones** | *Spring animations* (Framer Motion / React Spring): tarjetas que "respiran", botones que se estiran como goma, *confetti* de huellas al match, transiciones de página con *page-flip* suave. *Reduced-motion* respetado. |
| **Tono de copia** | Cálido, inclusivo, sin jerga excluyente. "Bienvenidx a tu manada", "Tu fursona brilla aquí". |

### 1.3 Principios de Accesibilidad (WCAG 2.1 AA)
- Contraste mínimo 4.5:1 en texto, 3:1 en elementos gráficos.
- Navegación 100% por teclado, *focus-visible* evidente.
- *Alt text* descriptivo en todo media; *aria-labels* en controles solo-icono.
- Modo *high-contrast* y *reduced-motion* alternables desde onboarding.

---

## 2. Arquitectura en 4 Fases / Módulos

> **Nota:** Cada módulo es un *feature slice* desplegable independientemente (feature flags). El Sprint 1 cubre **Módulos 1 y 2 completos** + **esqueleto navegable del Módulo 3** (wizard + feed vacío + discovery vacío + chat vacío + perfil vacío) + **Módulo 4 base** (auth guards, privacy switch, moderation stubs).

---

### MÓDULO 1 — Landing Page Pública (`/`, `/about`, `/events`, `/faq`, `/terms`, `/team`)

| Sección | Detalle Funcional | Notas de UI/UX |
|---------|-------------------|----------------|
| **Hero** | Video/animación de fondo (WebM loop < 3 MB) con fursuits y therians en naturaleza. CTA primario "Únete a la Manada" → `/auth/register`. CTA secundario "Explora" → `/about`. | *Scroll-snap* a secciones. *Parallax* sutil en capas. |
| **Acerca de** | Manifiesto de valores (Seguridad, Amor, Respeto, Inclusión). Ilustraciones *maximalistas* animadas al *intersection observer*. | Acordeones para FAQ incrustados. |
| **Calendario Eventos Mundiales** | Feed de eventos (API pública). Filtros: tipo (convención, meetup, walk, online), mes, región. Tarjeta con contador *countdown* y botón "Me interesa" (guarda en localStorage si no logueado). | Vista *masonry* responsive. |
| **Carrusel Fotos** | Grid infinito (IntersectionObserver + lazy load). Lightbox con navegación teclado. Etiquetas: #fursuit #therianwalk #art. | *Aspect-ratio* fijo 4:5. *Blurhash* placeholder. |
| **Seguridad / Amor / Respeto** | 3 pilares visuales con iconos animados. Enlace a *Código de Conducta* y *Guía de Seguridad en Encuentros*. | *Sticky* al scroll. |
| **FAQ** | Acordeones categorizados: Cuenta, Privacidad, Eventos, Modo Privado, Moderación. Búsqueda *fuzzy* (Fuse.js). | |
| **Términos y Condiciones** | Versión markdown renderizada. Checkbox obligatorio en registro. | |
| **Equipo** | Cards con foto, rol, pronombres, red social. *Hover* → micro-bio. | |
| **Redes Sociales** | Iconos Telegram, Instagram, X, BlueSky, Facebook. *Hover* → tooltip con handle. Abren en pestaña nueva `rel="noopener"`. | |

**Rutas públicas:** `/`, `/about`, `/events`, `/events/:id`, `/gallery`, `/safety`, `/faq`, `/terms`, `/team`, `/privacy-policy`.

---

### MÓDULO 2 — Autenticación y Onboarding (`/auth/*`)

#### 2.1 Flujo de Pantallas
```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  /login     │────▶│  /register  │────▶│ /onboarding │────▶│  /app       │
│  (card)     │     │  (card)     │     │ (wizard)    │     │ (core)      │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
       │                   │                   │
       ▼                   ▼                   ▼
  OAuth providers    Email verification    Multi-step form
  (Google, Phone,    + magic link          (ver Módulo 3.1)
   Social)            + password reset
```

#### 2.2 Card de Login / Registro
- **Diseño único** (flip animation 3D): cara A = Login, cara B = Registro. Transición *spring* 400ms.
- **Campos Login:** Email, Password, "Recordarme", "¿Olvidaste clave?", botones OAuth (Google, Apple, Discord, Telegram, X).
- **Campos Registro:** Email, Password (medidor fortaleza *zxcvbn*), Confirmar, Checkbox Términos, Checkbox Newsletter (opcional), honeypot invisible.
- **Recuperación:** `/auth/forgot` → email → link mágico (JWT 15 min) → `/auth/reset/:token`.
- **Verificación email:** Magic link + código 6 dígitos (respaldo). Reenvío cada 60s.
- **Rate limiting:** 5 intentos / 15 min / IP + email. *Turnstile* (Cloudflare) invisible.

#### 2.3 Onboarding → Wizard de Perfil (ver Módulo 3.1)
- Tras registro exitoso, redirección automática a `/onboarding/step/1` con *progress bar* superior (patitas rellenándose).
- *Skip* permitido solo en pasos no obligatorios (marcados ⭐). Datos mínimos para entrar: nombre fursona, una especie, foto/avatar, intención, privacidad inicial.

---

### MÓDULO 3 — Core App (Experiencia Principal) (`/app/*`)

> **Arquitectura interna:** *Feature-based* + *Domain-driven* slices. Estado global: **Zustand** (persistencia *localForage*). Datos servidor: **TanStack Query** (SWR-like). Formularios: **React Hook Form + Zod**.

#### 3.1 Wizard de Perfil / Onboarding (Estilo Spotify/Tinder)
**Pasos (1 pantalla = 1 paso, navegación *prev/next* + swipe lateral en móvil):**

| Paso | Campos | Validación | Notas |
|------|--------|------------|-------|
| 1. Identidad | `fursonaName` (2-30 chars, único), `pronouns` (select multi), `birthDate` (edad ≥ 13, calc. rango) | Zod `regex` no-simbolos-raros | Autocomplete sugiere nombres populares |
| 2. Especies / Identidades | **Multi-select** con chips: Especie principal + secundarias (máx 5). Input libre "Otra..." → chip nuevo. | Min 1, max 5 | Icono por especie (SVG dinámico) |
| 3. Foto / Avatar | Upload drag-drop (WebP/AVIF, max 5 MB, 1024x1024). Recorte circular *cropper.js*. Placeholder: silueta especie principal. | `accept="image/*"` + *file-type* check | Múltiples fotos → álbum (opcional, paso extra) |
| 4. Gustos & Actividades | **Categorías multi-check:** Arte, Roleplay, Walks, Vocalizaciones (ladridos, aullidos, maullidos), Dormir (nidos), Comer (snacks), Crafting (fursuit making), Gaming, Música. | Min 3 | Chips con emoji + label |
| 5. Gear / Vestuario | Tags: *Partial*, *Fullsuit*, *Kigurumi*, *Ears/Tail only*, *None*, *Custom*. Multi-select. | — | Tooltip con foto ejemplo |
| 6. Alcance & Ubicación | Radio: `local` (radio km configurable 10-500) / `global`. Si local: selector ciudad + coords (browser Geolocation API opcional). | — | Privacidad: coords *fuzzeadas* ±1km |
| 7. Filtros de Afinidad / Exclusión | **Matriz especie × especie** (UI: grid colapsable). Ej: Perro ❌ Ave, Gato ✅ Zorro. Default: todos ✅. | — | Persiste como `affinityMap: Record<Species, 'include'|'exclude'|'neutral'>` |
| 8. Intención | Radio group con iconos: 🤝 Amigos/Manada, 👥 Encuentros Grupales, 💕 Romántico, 💬 Chat sin compromiso, 🔭 Solo explorar. | Requerido | Define visibilidad en Discovery |
| 9. Privacidad Inicial | **Patita Switch** (ver Módulo 4.2) — estado inicial OFF. Explicación contextual inline. | — | Guarda `privacyMode: 'standard' \| 'fetish'` |

**Persistencia:** Cada paso *auto-save* a `localForage` (clave `onboarding:v1`). Permite retomar tras recarga.

---

#### 3.2 Feed Principal (`/app/feed`)
**Composición (algoritmo *weighted merge*):**
1. **Publicaciones** de seguidos + recomendadas (collaborative filtering ligero).
2. **Eventos** locales/globales cercanos en fecha (boost +20% si match especie/afinidad).
3. **Foros activos** (últimos 3 mensajes < 2h).
4. **🚨 Therian Perdido / Alerta de Comunidad** (siempre *pinned* top 24h, luego decae).

**Tarjeta unificada (`<FeedCard />`):**
- Tipo discriminado: `post` | `event` | `forum` | `alert`.
- Acciones: 👍 / 💬 / 🔁 (repost) / ⋮ (menú: reportar, silenciar, guardar).
- *Infinite scroll* + *pull-to-refresh* (mobile).
- *Skeleton loaders* con forma de huella.

**Alerta Therian Perdido:**
- Formulario dedicado (`/app/alert/new`): foto, última ubicación (mapa *Leaflet* + *OpenStreetMap*), descripción, contacto (tel/email/Telegram opcional), recompensa (opcional, *hearts* virtuales).
- Difusión: push notification (Web Push API) a usuarios en radio 50 km + especie afín.
- Recompensa: quien marque "Encontrado" recibe *badge* "Héroe de la Manada" + 500 *bones* (moneda interna).

---

#### 3.3 Descubrimiento — Swipe / Match (`/app/discover`)
**Reglas de Visibilidad (Business Logic Crítico):**
| Usuario A | Usuario B | Visible? |
|-----------|-----------|----------|
| Therian verificado | Therian verificado | ✅ Sí |
| Therian verificado | Furry (no therian) | ❌ No (solo si B tiene modo fetish ON y A también) |
| Furry | Furry | ✅ Sí |
| Cualquiera | Modo Fetish ON | Solo si ambos tienen modo ON |

**Implementación:** *Strategy Pattern* `VisibilityStrategy` inyectado en `DiscoveryService`.
- `StandardVisibilityStrategy`
- `TherianOnlyStrategy`
- `FetishModeStrategy` (compone las dos anteriores + filtro `privacyMode === 'fetish'`).

**UI Tarjeta Interactiva (`<SwipeCard />`):**
- Front: Foto full-bleed, nombre, edad, especie principal, 3 gustos chips, distancia, badges.
- Overlay *swipe left* (rojo, icono X) / *swipe right* (verde, icono ✓) con *rotation* `±15deg` + *spring back*.
- Botones fijos abajo: `X` | `⭐ Super Like` (1/día free) | `✓` | `⋮` (menú: reportar, bloquear, ver perfil completo).
- *Keyboard accessible:* `←` / `→` / `Enter` (like) / `Escape` (pass).
- *Haptic feedback* (Vibration API) en móvil.

**Match:** Modal *confetti* + "¡Nueva conexión!" → abre chat directo (`/app/chat/:matchId`).

---

#### 3.4 Mensajería (`/app/chat`)
**Arquitectura:** *WebSocket* (Socket.io / Ably / Pusher) + *optimistic UI* (TanStack Query mutations).

| Funcionalidad | Detalle |
|---------------|---------|
| **Chat 1:1** | Lista conversaciones (últimas 50). Estados: 🟢 Conectado, 🟡 Ausente (5 min idle), 🔴 Ocupado (DND), ⚫ Desconectado. *Typing indicator* (debounce 800ms). |
| **Reacciones** | Emoji picker (categorizado: Therian, Furry, Comunes). *Long press* en móvil → picker. |
| **Adjuntos** | Imágenes (max 5 MB, compresión client-side *browser-image-compression*), Audios (WebM/Opus, max 2 min, *MediaRecorder API*), Ubicación (mapa estático + link abrir en Maps). |
| **Salas Grupales** | Crear sala (máx 50). Roles: *Host* (creador), *Co-host*, *Participante*. *Spotlight mode*: solo host/co-host o usuario seleccionado transmite video/audio (WebRTC SFU — *mediasoup* o *LiveKit*). Chat lateral persistente. |
| **Encuentros Presenciales** | Botón "Compartir ubicación en vivo" (WebRTC *DataChannel* o *Geolocation* polling 30s). Expira en 4h o al salir. |
| **Notificaciones** | Web Push (VAPID) + in-app *toast* (Sonner). Agrupadas por conversación. |

**Estado (`ChatState` — *State Pattern*):**
```
Idle → Connecting → Connected → (Typing | Sending | Receiving) → Idle
                          ↓
                      Disconnected → Reconnecting → Connected
```
Persistencia *IndexedDB* (Dexie.js) para offline-first: mensajes pendientes en *outbox* → *sync* al reconectar.

---

#### 3.5 Perfil Personalizable y Búsqueda (`/app/@username`, `/app/search`)
**Perfil (`<ProfilePage />`):**
- **Header:** Cover photo (16:9, parallax), avatar circular (anillo de color = especie principal), nombre, pronombres, badges, *Patita Switch* (si verificado +18), botones: Editar / Seguir / Mensaje / ⋮.
- **Tabs (navegación sticky):**
  1. **Muro/Feed** — Posts propios + donde te etiquetan. *Composer* fijo arriba.
  2. **Álbumes** — Grid masonry, lightbox, *drag-to-reorder* (dnd-kit).
  3. **Pensamientos** — Micro-posts (280 chars), *threads* estilo X.
  4. **Comunidades** — Chips clicables (foros, grupos, eventos organizados).
  5. **Info** — Localidad (ciudad + país, sin coords exactas), descripción larga, especies, gustos, gear, intención, rango edad, alcance.
- **Edición:** Modal *wizard* (mismo componente que onboarding, pre-rellenado). *Diff preview* antes de guardar.

**Búsqueda Global (`/app/search?q=`):**
- *Fuse.js* índice client-side (perfiles, foros, posts, eventos) + *server-side* para usuarios no seguidos (paginado).
- Filtros laterales: Tipo (Perfiles/Foros/Eventos/Posts), Especie, Intención, Alcance, Edad, Distancia, Modo Fetish (solo si usuario actual lo tiene ON).
- *Recent searches* (localStorage, max 10). *Saved searches* → alertas email/push.

---

### MÓDULO 4 — Seguridad, Moderación y Modo Privado ("Modo Fetichista")

#### 4.1 Moderación Automatizada
| Capa | Tecnología | Acción |
|------|------------|--------|
| **Pre-envío (client)** | *Perspective API* (Google Jigsaw) + lista negra local (regex) | Toast warning "Tu mensaje puede ofender"; no bloquea envío. |
| **Post-envío (server)** | *Perspective API* (threshold 0.85) + *Custom ML* (fine-tuned BERT en español/inglés therian slang) | Si *toxicidad* > 0.9 → *shadow-hide* + flag para revisión humana. |
| **Patrón repetido** | Contador *strikes* por usuario (Redis sorted set, TTL 90 días) | 3 strikes → **Badge visible** "⚠️ Usuario Therianfóbico" (21 días). 5 strikes → *timeout* 7 días. 7 strikes → *ban* revisión manual. |
| **Apelación** | Formulario `/appeal` → cola moderadores (Discord webhook + dashboard admin). | SLA 48h. |

**Badge Therianfóbico:** Diseño *maximalista* (patita tachada, rojo neón). Tooltip: "Este usuario ha recibido advertencias por lenguaje hiriente hacia la comunidad. Sus mensajes están filtrados." *Click* → modal con evidencias anonimizadas.

#### 4.2 Interruptor de Privacidad — **Patita Switch** (`<PawSwitch />`)
**Componente visual:**
- Base: huella de pata (SVG 48x48). *Thumb*: cojín central + 4 dedos.
- Estados: `standard` (colores tema base, patita relajada) ↔ `fetish` (patita "estirada", brillo pulsante, paleta *dark seduction*: negro, burdeos, dorado, neón rosa).
- Texto explicativo *inline* (accesible):  
  > **Modo Estándar** — Experiencia general, segura para todas las edades.  
  > **Modo Fetichista (+18)** — Estética atrevida, conecta solo con quienes también lo activaron. Tu condición fetichista **nunca** se muestra a quienes no lo tengan activo.

**Lógica de Aislamiento (Privacy Isolation):**
```
┌─────────────────────────────────────────────────────────────┐
│                    USUARIO ESTÁNDAR                          │
│  Ve: perfiles estándar + perfiles fetish (SIN etiqueta)     │
│  NO ve: badge fetish, contenido explícito, filtro fetish    │
├─────────────────────────────────────────────────────────────┤
│                    USUARIO FETISH (modo ON)                 │
│  Ve: TODO lo de arriba + badge fetish en otros fetish       │
│  Filtra: Discovery → solo usuarios con fetish=ON            │
│  Feed: muestra posts marcados #fetish (opt-in autor)        │
└─────────────────────────────────────────────────────────────┘
```

**Implementación técnica:**
- **Context global** `PrivacyModeContext` (Zustand + *sync* cross-tab *BroadcastChannel*).
- **HOC / Wrapper** `<PrivacyGate>` en componentes sensibles:
  ```tsx
  <PrivacyGate mode="fetish" fallback={<StandardView />}>
    <FetishContent />
  </PrivacyGate>
  ```
- **API:** `GET /api/users?privacyMode=fetish` → solo devuelve `privacyMode === 'fetish'` si requester también lo tiene (header `X-Privacy-Mode: fetish` firmado JWT).
- **Persistencia:** `localStorage.privacyMode` + cookie `HttpOnly; Secure; SameSite=Lax` para SSR/hidratación.

**Cambio de Tema (Theme Switch):**
- *Strategy Pattern* `ThemeStrategy`: `StandardTheme` vs `FetishTheme`.
- Tokens CSS sobrescritos: `--color-primary`, `--color-bg`, `--gradient-hero`, `--shadow-glow`, `--font-display-weight`.
- Transición *cross-fade* 600ms en `:root` (no recarga).

---

## 3. Patrones de Diseño Aplicados (Justificación Arquitectónica)

| Patrón | Dónde se Aplica | Por Qué (Justificación) |
|--------|-----------------|-------------------------|
| **Strategy** | `VisibilityStrategy` (Discovery), `ThemeStrategy` (Patita Switch), `ModerationStrategy` (Pre/Post/Appeal) | Reglas de negocio mutuamente excluyentes, intercambiables en runtime, testeables en aislamiento. Evita `if/else` anidados en componentes. |
| **State** | `ChatState` (WebSocket lifecycle), `OnboardingState` (wizard steps), `PrivacyModeState` (standard/fetish), `AuthState` | Transiciones explícitas, *guards* de navegación, persistencia y *rehydration* predecibles. |
| **Observer** | `TherianAlertSubject` (push + feed pin), `LiveRoomSubject` (spotlight changes, participant join/leave), `NotificationCenter` (toast, email, push) | Desacopla emisores (eventos, matches, moderación) de consumidores (UI, Web Push, email queue). Permite *subscripción dinámica* por usuario. |
| **Composite** | `ProfileIdentity` (especie principal + secundarias + gustos + gear + afinidad), `FeedItem` (Post \| Event \| Forum \| Alert) | Trata objetos parte-todo uniformemente. `ProfileIdentity` expone `matches(other: ProfileIdentity): AffinityScore`. `FeedItem` renderiza via `FeedCard` polimórfico. |
| **Decorator** | `withPrivacyGate(Component)`, `withModeration(Component)`, `withOptimisticUpdate(Mutation)` | Cruza *cross-cutting concerns* sin herencia. HOCs / *wrapper components* componibles. |
| **Factory** | `CardFactory.create(type: FeedItemType)`, `ChatRoomFactory.create(type: 'dm' \| 'group' \| 'live')` | Centraliza creación de objetos complejos con dependencias (WebSocket, tema, permisos). |
| **Adapter** | `PersistenceAdapter` (localForage ↔ IndexedDB ↔ Server), `AuthProviderAdapter` (Firebase ↔ Supabase ↔ Custom) | Cambio de *backend* sin tocar dominio. Sprint 1 usa *mock adapter*; producción inyecta real. |
| **Command** | `SendMessageCommand`, `ReportUserCommand`, `TogglePrivacyModeCommand` | *Undo/Redo* en onboarding, *outbox* offline, auditoría de acciones sensibles. |
| **Specification** | `AffinitySpec`, `VisibilitySpec`, `AgeVerificationSpec` | Reglas de negocio componibles (`and`, `or`, `not`). Ej: `VisibilitySpec.therianOnly().and(AgeSpec.over18())`. |

---

## 4. Definiciones Pendientes para Validar con el Cliente

> **Instrucción:** Cada ítem requiere **decisión binaria o valor numérico** antes de iniciar Sprint 2. Marcar ✅ resuelto, ❌ bloqueado, ⏳ en discusión.

| # | Tema | Pregunta / Decisión Requerida | Impacto si No Definido | Estado |
|---|------|-------------------------------|------------------------|--------|
| 1 | **Verificación +18 Modo Fetish** | ¿Cómo verificar mayoría de edad? (a) Selfie + DNI (Jumio/Onfido), (b) Tarjeta crédito (Stripe Identity), (c) Declaración jurada + moderación humana, (d) Solo checkbox (riesgo legal). | Bloquea Módulo 4.2 completo; riesgo regulatorio (GDPR, COPPA, leyes locales). | ⏳ |
| 2 | **Moderación Contenido Explícito** | ¿Qué se permite en Modo Fetish? (a) Todo legal, (b) Solo texto/arte, (c) Fotos reales solo si verificados +18 mutuos, (d) Definir lista blanca/negra de categorías (ej. *vore*, *feral*, *cub* = prohibido). | Define `ModerationStrategy` y políticas de almacenamiento (S3 + CloudFront signed URLs vs CDN filtrado). | ⏳ |
| 3 | **Límites Archivos / Almacenamiento** | Foto perfil: 5 MB / 1024px (¿ok?). Álbumes: ¿cuántas fotos/user? (¿50? 100?). Chat: imágenes 5 MB, audio 2 min, video ¿sí/no? Retención: ¿30 días? ¿1 año? | Costos S3/Cloudflare R2, *signed URL* TTL, compresión client-side obligatoria. | ⏳ |
| 4 | **Geolocalización Precisión** | Radio "local" configurable 10-500 km (¿ok?). ¿Fuzzing ±1 km fijo o configurable? ¿Guardar historial ubicaciones? (RGPD: consentimiento explícito). | Afecta `DiscoveryService`, alertas *Therian Perdido*, "Compartir ubicación en vivo". | ⏳ |
| 5 | **Moneda Interna (Bones/Hearts)** | ¿Economía virtual? ¿Compra con dinero real? ¿Transferible entre usuarios? ¿Expiración? ¿Regulación *money transmitter*? | Si sí → Stripe Connect / wallet propio + KYC. Si no → solo gamificación (badges, rachas). | ⏳ |
| 6 | **Verificación Therian** | ¿Qué cuenta como "verificado therian"? (a) Selfie con gear + revisión humana, (b) Video corto + frase clave, (c) Referencia 2 usuarios ya verificados, (d) Solo autodeclaración. | Bloquea `TherianOnlyStrategy` y visibilidad Discovery. | ⏳ |
| 7 | **Slots Salas Grupales** | Límite 50 hardcoded (¿ok?) o configurable por host (10-100)? ¿Lista de espera? ¿Grabación permitida? | WebRTC SFU sizing, costos *mediasoup/LiveKit*, moderación en vivo. | ⏳ |
| 8 | **Notificaciones Push** | ¿Web Push obligatorio o opcional? ¿Service Worker scope `/app` o root? ¿VAPID keys gestión propia o Firebase? ¿Soporte iOS Safari (iOS 16.4+)? | Arquitectura *NotificationCenter*, permisos onboarding, *fallback* email/SMS. | ⏳ |
| 9 | **Internacionalización (i18n)** | Sprint 1 solo español (¿ok?). Próximos: inglés, portugués, francés, alemán. ¿RTL futuro? | Keys en `i18n/*.json`, *namespace* por feature, *plural rules* ICU. | ⏳ |
| 10 | **Accesibilidad Avanzada** | ¿Modo *screen-reader* optimizado (ARIA live regions para chat)? ¿Lengua de signos en video onboarding? ¿Contraste *enhanced* 7:1 opcional? | Tests *axe-core* CI, presupuesto QA. | ⏳ |
| 11 | **Datos Sensibles / RGPD** | ¿DPO designado? ¿*Data Processing Agreement* con proveedores (Auth, Push, Analytics)? ¿*Right to be forgotten* → anonimización vs borrado duro? ¿Retención logs 30/90/365 días? | Compliance legal, arquitectura *Privacy by Design*. | ⏳ |
| 12 | **Analytics / Telemetría** | ¿Qué eventos trackear? (Mixpanel/Amplitude/PostHog self-hosted). ¿Consentimiento *opt-in* granular? ¿*Session replay* (FullStory/LogRocket)? | *Event taxonomy* documento aparte, *privacy-first* por defecto. | ⏳ |
| 13 | **API Pública / Webhooks** | ¿Exponer API v1 para bots (Discord/Telegram)? ¿Rate limits? ¿OAuth 2.0 / PAT? | Define *Developer Portal* futuro, *webhook signatures*, versionado. | ⏳ |
| 14 | **Equipo Moderación Humana** | ¿Cuántos mods lanzamiento? ¿Turnos 24/7? ¿Herramientas: dashboard interno, *shadow-ban*, *silent-ban*, *appeal queue* SLA? | Contratación / voluntariado, *moderation playbook* documento. | ⏳ |
| 15 | **Branding / Assets Finales** | ¿Logos, mascota, paleta exacta (hex), *motion tokens* (duraciones, easings) aprobados por cliente? ¿Guidelines de uso comunidad? | Bloquea `ui-ux-pro-max` tokens finales; *design system* freeze. | ⏳ |

---

## 5. Próximos Pasos Inmediatos (Post-Aprobación)

1. **Freeze de tokens** → `tailwind.config.ts` + `css/variables.css` (colores, fuentes, *motion*, *breakpoints*).
2. **Repo monorepo** (Turborepo): `apps/web` (Next.js 15 App Router), `packages/ui`, `packages/config`, `packages/types`.
3. **CI/CD**: GitHub Actions → *lint, typecheck, test, build, deploy preview (Vercel), deploy prod*.
4. **Storybook** + *Chromatic* para regression visual.
5. **Mock MSW** (Mock Service Worker) para desarrollo offline completo Sprint 1.
6. **Accesibilidad CI**: `axe-core` + `lighthouse-ci` en PR.

---

**Firma / Aprobación Cliente**

| Rol | Nombre | Firma | Fecha |
|-----|--------|-------|-------|
| Product Owner | | | |
| Tech Lead | | | |
| Diseño UX/UI | | | |
| Legal / Compliance | | |

---

*Documento vivo — versión 1.0 — Sprint 1. Actualizar tras cada decisión de la tabla de pendientes.*