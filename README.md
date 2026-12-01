<p align="center">
  <img src="./docs/logo/TherianHubLogo.jpg" alt="Logo de Therian Hub" width="140" />
</p>

<h1 align="center">Therian Hub</h1>

<p align="center">
  La red social de la comunidad therian: descubrí a tu manada, organizá encuentros y ayudá a encontrar therians perdidos.<br/>
  Una sola base de código, un solo link: <b>web y app (PWA) idénticas</b>.
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" />
  <img alt="TypeScript 7" src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" />
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white" />
  <img alt="Netlify" src="https://img.shields.io/badge/Netlify-deploy-00C7B7?logo=netlify&logoColor=white" />
</p>

<p align="center">
  <a href="https://therian-hud-fj7k.netlify.app"><b>Ver demo en producción →</b></a>
</p>

---

## Sobre el proyecto

**Therian Hub** es una red social pensada para la comunidad therian. `therianhub-lite` es la versión liviana y *mobile-first*: **una única base de código y un único link** para escritorio y celular, con **paridad total** de paleta, interfaz, secciones y funciones (Web = App/PWA).

La app tiene **dos modos de ejecución** que comparten la misma UI y los mismos contratos, y se elige con `VITE_USE_SUPABASE`:

| Modo | Para qué sirve | Dónde vive la información |
| :--- | :--- | :--- |
| **Modo Local** (por defecto) | Demo offline y desarrollo sin configurar nada | `localStorage` del navegador |
| **Modo Supabase** (producción) | Cuentas reales, tiempo real y seguridad en el servidor | PostgreSQL + Auth + Realtime + Storage |

## Funcionalidades principales

### Las 4 secciones

| Sección | Qué hace |
| :--- | :--- |
| **Inicio** | Feed de **encuentros nuevos** y **alertas de therians perdidos** (filtro `Todos / Encuentros / Perdidos`), con recompensa, estado, comentarios y `Contactar`. |
| **Descubrir** | Tarjetas tipo Tinder con deslizamiento y animación de match (`✕` / `✓`). Filtra por alcance Zona/Global, exclusión de especies y Modo Patita. |
| **Social** | Chat 1 a 1 y salas grupales, encuentros virtuales y encuentros presenciales con mapa OpenStreetMap y RSVP (`Asistiré` / `Tal vez` / `No puedo`). |
| **Perfil** | Cabecera editable (banner, foto, badges), varios therians por cuenta, editor `Mi Tarjeta Descubrir` con vista previa en vivo y panel Admin. |

### Reglas transversales

- **Modo Patita +18:** un único botón en la barra superior; bloqueado para menores de 18 y con aislamiento total del contenido privado. Tiene su propio tema.
- **Filtro anti-insultos:** bloquea mensajes y comentarios ofensivos y asigna el cartel público rojo `Therianfóbico`. Solo el rol Administrador edita el diccionario y quita el cartel.
- **Campana de notificaciones:** contador de no leídas para encuentros nuevos, matches, mensajes, comentarios, RSVP y moderación (sin sonidos).
- **Google OAuth:** acceso real con Google; las cuentas nuevas completan su **fecha de nacimiento** en un paso obligatorio.
- **3 temas *Glassprismatic*:** Claro, Oscuro y Patita (`data-theme`), con transiciones de ingreso propias.

## Stack tecnológico

| Capa | Tecnología |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 7 (`strict`), Tailwind CSS v4, `lucide-react` |
| **Build y lint** | Vite 8, `oxlint` |
| **Backend** | Supabase: PostgreSQL, Auth (email + Google), Realtime, Storage |
| **Mapas** | OpenStreetMap vía `AdaptadorMapaOSM` (sin API key) |
| **Despliegue** | Netlify (SPA) |

Solo **6 dependencias de producción** (`@supabase/supabase-js`, `@tailwindcss/vite`, `lucide-react`, `react`, `react-dom`, `tailwindcss`) y **animaciones en CSS puro** (sin librerías de animación; respeta `prefers-reduced-motion`).

## Arquitectura y patrones de diseño

La UI sigue un flujo **Flux** (`StoreProvider` mantiene el estado y despacha a los servicios; las pantallas solo renderizan) sobre **Ports & Adapters**: cada caso de uso es un puerto `IServicio*` con dos implementaciones, `Servicio*Local` y `Servicio*Supabase`. El ensamblador de `src/domain/container.ts` elige cuál usar según `VITE_USE_SUPABASE`.

### 6 patrones activos

| Patrón | Dónde | Para qué |
| :--- | :--- | :--- |
| **Singleton** | `LocalStorageGateway` | Acceso único a `localStorage` en modo Local. |
| **Dependency Injection** | `container.ts` (`EnsambladorApp`) | *Composition root*: inyecta dependencias por constructor y elige Local o Supabase. |
| **Observer** | `MotorEventosComunidad` + 3 suscriptores | Notificaciones, cartel `Therianfóbico` y auditoría ante eventos de la comunidad. |
| **Factory Method** | `CreadorPublicacion` → `CreadorEncuentro`, `CreadorSala`, `CreadorAlertaPerdido` | Fabrica encuentros, salas y alertas (modera y luego crea). |
| **Decorator** | `MediaUploadLogDecorator` sobre `IMediaUploadAdapter` | Registra tiempos y errores de cada subida de imagen, envolviendo tanto a `LocalCanvasMediaAdapter` como a `SupabaseStorageMediaAdapter`. |
| **Adapter** *(extra)* | `Servicio*Supabase`, adaptadores de media, mapa, filtro y OAuth | Aísla al dominio de Supabase, Storage, OpenStreetMap y proveedores sociales. |

> **¿Y Proxy, Strategy y Builder?** Se retiraron como patrones porque PostgreSQL absorbe sus responsabilidades: la **seguridad** (roles, Modo Patita, No-Therian) la ejercen RLS y RPC; el **aislamiento de lo privado**, las políticas de lectura; y la **validación**, los `CHECK`, `edad_de()` y `activar_patita`. En el cliente quedan `ControlAccesoLocal` (guardia del modo demo/offline), funciones puras de filtrado de preferencias (zona, especies excluidas, vistos) y `validarUsuario`.

Más detalle: [`docs/arquitectura-patrones.md`](./docs/arquitectura-patrones.md) · diagramas UML en [`docs/diagramas/`](./docs/diagramas/) ([casos de uso](./docs/diagramas/casos-de-uso.puml) y [clases](./docs/diagramas/clases-patrones.puml)).

### Diagramas

**Casos de uso**

<p align="center">
  <img src="./docs/diagramas/Imagen_CasoUso_TherianHub.png" alt="Diagrama de casos de uso de Therian Hub" width="100%" />
</p>

**Clases y patrones**

<p align="center">
  <img src="./docs/diagramas/DiagramaClaseTherianHub.png" alt="Diagrama de clases y patrones de Therian Hub" width="100%" />
</p>

## Backend en Supabase y calidad

- **Esquema:** 29 tablas, 47 políticas RLS vigentes, 22 RPC expuestas al cliente, Realtime y Storage (bucket `media` restringido a la carpeta de cada usuario).
- **Escribir = RPC; leer = tablas/vistas con RLS.** Las funciones internas (`_moderar`, `_notificar`, triggers) no son ejecutables por el cliente.
- **Verificación automatizada:**
  - **46 checks SQL en PGlite** (PostgreSQL 17 en WASM): migraciones idempotentes, RLS, permisos por columna, filtro anti-insultos, Modo Patita y RPC con distintos roles.
  - **71 checks E2E** con `npm run smoke:supabase`, incluyendo casos negativos (la seguridad debe rechazar).

Guía completa en [`supabase/README.md`](./supabase/README.md).

## Instalación y arranque rápido

Requiere Node.js 22 o superior (el mismo que usa Netlify).

```bash
git clone https://github.com/Sheloshiny/therian-hud.git
cd therian-hud
npm install
npm run dev      # http://localhost:5173 (también por red local desde el celular)
```

Arranca en **Modo Local** sin configurar nada.

### Activar Modo Supabase

Copiá `.env.example` a `.env.local` y completá:

| Variable | Valor | Notas |
| :--- | :--- | :--- |
| `VITE_USE_SUPABASE` | `true` | `false` o vacío = Modo Local. |
| `VITE_SUPABASE_URL` | `https://<tu-proyecto>.supabase.co` | URL del proyecto. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | clave *publishable/anon* | Es pública por diseño: la seguridad la dan RLS y RPC. |
| `VITE_DEMO_PASSWORD` | clave de prueba (mín. 6 caracteres) | **Solo en tu máquina.** |

> ⚠️ **No subas `VITE_DEMO_PASSWORD` ni la `service_role` a producción.** Todo `VITE_*` queda dentro del JavaScript público: con la clave demo cualquiera podría entrar como Administrador. Sin esa variable, los accesos rápidos se ocultan solos en modo Supabase.

Reiniciá `npm run dev` después de editar `.env.local`. Para aplicar las migraciones y crear el proyecto, seguí [`supabase/README.md`](./supabase/README.md).

### Cuentas demo

Los 4 accesos rápidos usan estas cuentas (todas `@therianhub.app`, con la clave `VITE_DEMO_PASSWORD`):

| Cuenta | Perfil |
| :--- | :--- |
| `luna@therianhub.app` | Therian, mayor de 18 |
| `mateo@therianhub.app` | No-Therian, mayor de 18 |
| `tomi@therianhub.app` | Therian, **menor de 18** |
| `admin@therianhub.app` | Administrador |

## Scripts disponibles

| Comando | Qué hace |
| :--- | :--- |
| `npm run dev` | Servidor de desarrollo en `http://localhost:5173`. |
| `npm run build` | `tsc -b && vite build` → `dist/`. |
| `npm run lint` | Linter `oxlint`. |
| `npm run preview` | Sirve el build de producción. |
| `npm run smoke:supabase` | Prueba E2E contra Supabase con las 4 cuentas demo. |
| `npm run demo:preparar` | Completa los datos de las cuentas demo e informa migraciones pendientes. |
| `npm run demo:pendientes` | Regenera `supabase/pendientes.sql` (requiere `bash`). |
| `npm run smoke:limpiar` | Lista restos `[smoke]`; con `-- --borrar` los elimina. |

## Documentación y estructura del repositorio

```
therianhub-lite/
├── src/            ← aplicación (screens, components, domain)
│   └── domain/     ← patrones, puertos y servicios (Local y Supabase)
├── supabase/       ← migraciones, seed, cuentas demo y guía del backend
├── scripts/        ← smoke test, preparación de demo y limpieza
├── docs/           ← arquitectura, diagramas, logo y referencias visuales
└── netlify.toml    ← build, SPA y cabeceras
```

| Documento | Contenido |
| :--- | :--- |
| [`FICHA_TECNICA_PROYECTO.md`](./FICHA_TECNICA_PROYECTO.md) | Inventario técnico completo del proyecto. |
| [`BITACORA_EVOLUCION.md`](./BITACORA_EVOLUCION.md) | Historia, decisiones y banco de prompts. |
| [`AUDITORIA_PATRONES_ARQUITECTURA.md`](./AUDITORIA_PATRONES_ARQUITECTURA.md) | Auditoría técnica de patrones y arquitectura. |
| [`docs/arquitectura-patrones.md`](./docs/arquitectura-patrones.md) | Patrones activos, Ports & Adapters y UML. |
| [`supabase/README.md`](./supabase/README.md) | Backend: subida, modelo de datos, reglas, tiempo real y despliegue. |
| [`CLAUDE.md`](./CLAUDE.md) | Directivas vigentes de producto y diseño. |
