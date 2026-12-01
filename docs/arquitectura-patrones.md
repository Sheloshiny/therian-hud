# Arquitectura y Patrones de Diseño — Therian Hub (v4: 5 patrones de cátedra + Adapter)

Todos los patrones viven en `src/domain/` con interfaces explícitas en TypeScript estricto (`"strict": true`). Regla de cátedra: cada patrón responde a un requisito real.

**Patrones activos (6):** `Singleton`, `Dependency Injection`, `Observer`, `Factory Method`, `Decorator` (los 5 de la cátedra) y `Adapter` (único patrón estructural extra).

La app tiene **dos modos de ejecución** que comparten la misma UI y los mismos contratos (`VITE_USE_SUPABASE`):

- **Modo Local** (por defecto, demo/offline): todo corre en el navegador y persiste en `localStorage`.
- **Modo Supabase** (`VITE_USE_SUPABASE=true`, producción): la autoridad pasa a PostgreSQL (RPC, triggers, RLS, vistas y Realtime).

---

## 1. Mapa de patrones

| Patrón | Categoría | Ubicación en `src/domain/` | Qué resuelve |
| :--- | :--- | :--- | :--- |
| **Singleton** | Creacional | `persistence/LocalStorageGateway.ts` | Punto único de acceso a `localStorage` (lectura, escritura y borrado con manejo de errores): caché local, sesión y diccionario del modo Local. |
| **Factory Method** | Creacional | `publications/CreadorPublicacion.ts` | `CreadorEncuentro` (virtual/presencial con mapa y RSVP), `CreadorSala` y `CreadorAlertaPerdido` fabrican contenido sin `if/else` acoplados; `procesarYPublicar` modera y luego crea. |
| **Dependency Injection** | No-GoF (Fowler) | `container.ts` + constructores de los servicios | `EnsambladorApp` es el *composition root*: inyecta por constructor repositorios, filtros, creadores y servicios, y **elige la implementación Local o Supabase** de cada puerto `IServicio*`. |
| **Observer** | Comportamental | `events/MotorEventosComunidad.ts` | `MotorEventosComunidad` notifica a `SuscriptorNotificaciones`, `SuscriptorBadgeTherianfobico` y `SuscriptorAuditoriaAdmin` (insulto, encuentro nuevo, match, comentario, RSVP). |
| **Decorator** | Estructural | `adapters/MediaUploadLogDecorator.ts` | `MediaUploadLogDecorator` implementa `IMediaUploadAdapter`, envuelve a otro `IMediaUploadAdapter` y agrega registro estructurado de tiempos y errores de cada subida, sin tocar a los adaptadores ni a la UI. |
| **Adapter** *(extra)* | Estructural | `supabase/Servicio*Supabase.ts`, `adapters/` | Aísla al dominio de proveedores externos: `supabase-js` detrás de los puertos `IServicio*`; `LocalCanvasMediaAdapter` y `SupabaseStorageMediaAdapter` detrás de `IMediaUploadAdapter`; `AdaptadorMapaOSM`; `AdaptadorFiltroPersistente`; `OAuthProviderAdapter`. |

Arquitectura de apoyo (no son patrones del listado): **Flux + capas** (`src/store.ts`, `StoreProvider.tsx`, `components/`) y **Ports & Adapters** (§2).

---

## 2. Ports & Adapters: `IServicio*` ⇄ `Servicio*Local` / `Servicio*Supabase`

Los **puertos** (interfaces asíncronas por caso de uso) están en `src/domain/supabase/contratos.ts`; cada uno tiene dos implementaciones y `container.ts` elige una con `modoSupabase`.

| Puerto | Responsabilidad | Implementación Local (`services/`) | Implementación Supabase (`supabase/`) |
| :--- | :--- | :--- | :--- |
| `IServicioAuth` | Registro, sesión, OAuth real, perfil y clave | — (`null`: la autenticación local vive en `StoreProvider`) | `ServicioAuthSupabase` |
| `IServicioAlertas` | Alertas de perdidos, estado y comentarios | `ServicioAlertasLocal` | `ServicioAlertasSupabase` (RPC + Realtime) |
| `IServicioEncuentros` | Encuentros virtuales/presenciales y RSVP | `ServicioEncuentrosLocal` | `ServicioEncuentrosSupabase` |
| `IServicioChat` | Salas, mensajes, match y «Contactar» | `ServicioChatLocal` | `ServicioChatSupabase` |
| `IServicioNotificaciones` | La Campana | `ServicioNotificacionesLocal` | `ServicioNotificacionesSupabase` (`v_notificaciones`) |
| `IServicioSoporte` | Reportes, diccionario, `Therianfóbico`, Modo Patita, panel Admin | `ServicioSoporteLocal` | `ServicioSoporteSupabase` |
| `IServicioDescubrir` | Mazo de Descubrir y perfiles vistos | `ServicioDescubrirLocal` | `ServicioDescubrirSupabase` (`perfiles_descubrir`) |
| `IMediaUploadAdapter` | Subida de imágenes | `LocalCanvasMediaAdapter` | `SupabaseStorageMediaAdapter` |

Los `Servicio*Local` delegan en `IServicioComunidad`: `ControlAccesoLocal` (guardia del modo demo) sobre `ServicioComunidad`, que usa `ServicioPublicaciones`, `ServicioChat` y `ServicioModeracion`. Los `Servicio*Supabase` **escriben solo por RPC y leen por tablas/vistas protegidas por RLS**.

---

## 3. Decorator sobre la subida de imágenes

```ts
// container.ts
const media: IMediaUploadAdapter = modoSupabase
  ? new MediaUploadLogDecorator(new SupabaseStorageMediaAdapter(), 'SupabaseStorageMediaAdapter')
  : new MediaUploadLogDecorator(new LocalCanvasMediaAdapter(), 'LocalCanvasMediaAdapter')
```

- **Contrato chico:** `IMediaUploadAdapter` tiene un solo método, `upload(file, kind): Promise<string>`.
- **Qué agrega:** por cada subida emite un registro `{ evento: 'media.upload', adaptador, tipo, bytes, ms, resultado, error? }` (`console.info` si salió bien, `console.error` si falló) y **re-lanza el error original**, así que `SubidaImagen.tsx` sigue mostrando el mismo mensaje.
- **Por qué es Decorator y no una modificación de los adaptadores:** el comportamiento extra se apila sobre cualquiera de los dos adaptadores (o sobre uno futuro) sin duplicar código; el escritor de logs es inyectable (`EscritorLog`), por lo que es testeable sin consola.

---

## 4. Modo Local vs. Modo Supabase

| Patrón | Modo Local | Modo Supabase (producción) | Quién tiene la autoridad en Supabase |
| :--- | :--- | :--- | :--- |
| **Dependency Injection** | Activo | **Activo**: elige los `Servicio*Supabase` | — (cliente) |
| **Adapter** | `AdaptadorMapaOSM`, `AdaptadorFiltroPersistente`, `LocalCanvasMediaAdapter`, `OAuthProviderAdapter` | **Activo**: `Servicio*Supabase`, `SupabaseStorageMediaAdapter`, `AdaptadorMapaOSM` | — (cliente) |
| **Decorator** | Activo sobre `LocalCanvasMediaAdapter` | **Activo** sobre `SupabaseStorageMediaAdapter` | — (cliente) |
| **Singleton** | Activo: persiste datos y sesión | Activo con otro rol: caché local (la sesión la guarda `supabase.auth`) | — |
| **Factory Method** | Activo | **Inactivo**: las altas son RPC `crear_sala`, `crear_encuentro_*`, `publicar_alerta` | **RPC** de PostgreSQL |
| **Observer** | Activo (`MotorEventosComunidad` + 3 suscriptores) | **Inactivo**: lo reemplazan los triggers `trg_notif_*` y Supabase Realtime | **Triggers + Realtime** |

---

## 5. Por qué ya no hay Proxy, Strategy ni Builder

Se retiraron como patrones porque PostgreSQL absorbe sus responsabilidades. Se verificó contra `supabase/migrations/`:

| Antes | Responsabilidad | Quién la cumple ahora | Evidencia |
| :--- | :--- | :--- | :--- |
| **Proxy** (`ProxySeguridadComunidad`) | Encuentros/salas solo para therians (REQ-06) | RLS + RPC | `virtuales_select`/`presenciales_select` exigen `es_therian()`; las RPC `crear_*`, `alternar_*`, `responder_rsvp` lo validan (`…0002`, `…0004`) |
| | Patita solo +18 y aislamiento de lo privado (REQ-11) | RPC + RLS | `activar_patita` valida `edad_de() >= 18`; políticas `not privado or patita_activa()` en descubrir, encuentros, alertas y salas |
| | Diccionario y `Therianfóbico` solo ADMIN (REQ-09) | RPC | `actualizar_diccionario` y `quitar_etiqueta_therianfobico` exigen `es_admin()` |
| **Builder** (validación) | Edad 13–99/120, +18 para Patita, campos obligatorios | Constraints + funciones | `CHECK` de las tablas, `edad_de()` desde `birth_date`, `handle_new_user`, `activar_patita` |
| **Strategy** (filtros) | Aislamiento Patita y «No-Therian no ve encuentros» | RLS | Mismas políticas de arriba |

**Lo que Supabase NO cubre y por eso sigue en el cliente:** el filtrado de **preferencias** de Descubrir — alcance Zona/Global en km (REQ-01), exclusión de especies (REQ-10) y «ya vistos». La vista/tabla `perfiles_descubrir` solo aplica el aislamiento Patita; el resto se filtra en el cliente (`filtrarDescubrir`). Son preferencias de UX, no seguridad, así que no hace falta duplicarlas en el servidor.

### Cómo quedó cada pieza

| Pieza | Archivo | Qué es hoy |
| :--- | :--- | :--- |
| `ControlAccesoLocal` | `security/ControlAccesoLocal.ts` | Guardia simple del **modo demo/offline** (antes `ProxySeguridadComunidad`). Relee al usuario del repositorio y valida REQ-06, REQ-09 y REQ-11 antes de delegar. **En producción la seguridad la ejercen RLS y RPC.** No se presenta como patrón. |
| Filtrado | `discover/EstrategiasFiltrado.ts` | Funciones puras: `filtrarDescubrir(perfiles, me, vistos)`, `esVisibleEnFeed(item, me)` y `filtrarPorModoPatita(items, me)`. Sin clases ni interfaz `EstrategiaFiltro`. |
| Validación de perfiles | `profiles/PerfilTherianBuilder.ts` | `validarUsuario(u)` (función pura) + helper fluido inmutable que arma `User` y valida en `build()`. Documentado como helper, no como Builder GoF. |

---

## 6. Diagrama UML (Mermaid)

```mermaid
classDiagram
    class LocalStorageGateway {
        <<Singleton>>
        -instancia$ LocalStorageGateway
        -LocalStorageGateway()
        +obtenerInstancia()$ LocalStorageGateway
        +leer(clave)
        +guardar(clave, valor)
        +borrar(clave)
    }

    class EnsambladorApp {
        <<Dependency Injection>>
        +armarServicios() ContenedorServicios
    }

    class IServicioAlertas { <<interface>> }
    class ServicioAlertasLocal
    class ServicioAlertasSupabase
    IServicioAlertas <|.. ServicioAlertasLocal
    IServicioAlertas <|.. ServicioAlertasSupabase
    EnsambladorApp ..> IServicioAlertas : elige según modoSupabase
    EnsambladorApp ..> LocalStorageGateway : obtenerInstancia()

    class CreadorPublicacion {
        <<Factory Method>>
        #crearPublicacion(datos, autor)* P
        +procesarYPublicar(datos, autor, filtro) ResultadoCreacion
    }
    CreadorPublicacion <|-- CreadorEncuentro
    CreadorPublicacion <|-- CreadorSala
    CreadorPublicacion <|-- CreadorAlertaPerdido

    class MotorEventosComunidad {
        <<Observer · Subject>>
        +suscribir(s)
        +emitir(evento)
    }
    class ISuscriptorComunidad { <<interface>> +alRecibirEvento(evento) }
    MotorEventosComunidad --> ISuscriptorComunidad : notifica
    ISuscriptorComunidad <|.. SuscriptorNotificaciones
    ISuscriptorComunidad <|.. SuscriptorBadgeTherianfobico
    ISuscriptorComunidad <|.. SuscriptorAuditoriaAdmin

    class IMediaUploadAdapter { <<interface>> +upload(file, kind) Promise~string~ }
    class MediaUploadLogDecorator {
        <<Decorator>>
        -envuelto IMediaUploadAdapter
        +upload(file, kind) Promise~string~
    }
    class LocalCanvasMediaAdapter { <<Adapter>> }
    class SupabaseStorageMediaAdapter { <<Adapter>> }
    IMediaUploadAdapter <|.. MediaUploadLogDecorator
    IMediaUploadAdapter <|.. LocalCanvasMediaAdapter
    IMediaUploadAdapter <|.. SupabaseStorageMediaAdapter
    MediaUploadLogDecorator o--> IMediaUploadAdapter : envuelve
    EnsambladorApp ..> MediaUploadLogDecorator : crea y envuelve el adaptador
```

---

## 7. Implementación real en el código

| Pieza | Archivo |
| :--- | :--- |
| Singleton | `src/domain/persistence/LocalStorageGateway.ts` (+ `RepositorioDB.ts`) |
| Factory Method | `src/domain/publications/CreadorPublicacion.ts` |
| Observer | `src/domain/events/MotorEventosComunidad.ts` |
| Dependency Injection | `src/domain/container.ts` (`EnsambladorApp.armarServicios()`) |
| Decorator | `src/domain/adapters/MediaUploadLogDecorator.ts` |
| Adapter | `src/domain/adapters/`, `src/domain/supabase/Servicio*Supabase.ts`, puertos en `src/domain/supabase/contratos.ts` |
| Guardia del modo demo | `src/domain/security/ControlAccesoLocal.ts` |
| Filtrado puro | `src/domain/discover/EstrategiasFiltrado.ts` |
| Validación de perfiles | `src/domain/profiles/PerfilTherianBuilder.ts` (`validarUsuario`) |
| Regla de Modo Patita | `src/domain/profiles/modoPatita.ts` (`esPatitaActiva`, `puedeActivarPatita`) |

Notas de diseño:
- **Regla única de Modo Patita (REQ-11):** `esPatitaActiva(u)` = activado **y** mayor de 18; `puedeActivarPatita(u)` = mayor de 18.
- El diccionario `Therian-Fóbico` vive en `palabrasProhibidas` (Local) o en la tabla `palabras_prohibidas` (Supabase); solo el Administrador lo edita.
- Persistencia local: claves `therianhub-v2` (datos) y `therianhub-v2-sesion` (sesión, solo modo Local), siempre vía `LocalStorageGateway`.
