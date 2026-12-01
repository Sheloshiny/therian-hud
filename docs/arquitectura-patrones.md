# Arquitectura y Patrones de Diseño — Therian Hub (v3: Local + Supabase)

Todos los patrones viven en `src/domain/` con interfaces explícitas en TypeScript estricto (`"strict": true`). Regla de cátedra: cada patrón responde a un requisito real del cliente.

La app tiene **dos modos de ejecución** que comparten la misma UI y los mismos contratos (`VITE_USE_SUPABASE`):

- **Modo Local** (por defecto): todo corre en el navegador y persiste en `localStorage`.
- **Modo Supabase** (`VITE_USE_SUPABASE=true`, el de producción): la autoridad pasa a PostgreSQL (RPC, triggers, RLS y Realtime). El cliente sigue aplicando DI, Builder, Strategy y Adapter.

---

## 1. Mapa de patrones implementados

| Patrón | Categoría | Ubicación en `src/domain/` | Requisito del cliente que resuelve |
| :--- | :--- | :--- | :--- |
| **Singleton** | Creacional | `persistence/LocalStorageGateway.ts` | Punto único de acceso a `localStorage` (lectura, escritura y borrado con manejo de errores) para la caché local, la sesión del modo Local y el diccionario `Therian-Fóbico` del modo Local. **No** es el puente a Supabase (ver §3). |
| **Factory Method** | Creacional | `publications/CreadorPublicacion.ts` | Crea sin `if/else` acoplados los contenidos del modo Local: `CreadorEncuentro` (virtual / presencial con mapa y RSVP), `CreadorSala` (sala grupal) y `CreadorAlertaPerdido` (recompensa, estado, comentarios y contacto). Combina Factory Method con Template Method (`procesarYPublicar` modera y luego fabrica). |
| **Builder** | Creacional | `profiles/PerfilTherianBuilder.ts` | Construye paso a paso perfiles multi-especie (varios therians por cuenta, vestuario, gustos, exclusiones, alcance zona/global y validación dura +18 para Modo Patita). |
| **Observer** | Comportamental | `events/MotorEventosComunidad.ts` | Ante eventos clave (insulto detectado, encuentro creado, match, comentario en Perdidos, RSVP) notifica desacopladamente a `SuscriptorNotificaciones`, `SuscriptorBadgeTherianfobico` y `SuscriptorAuditoriaAdmin`. En modo Supabase el mismo comportamiento lo dan los triggers SQL y Realtime. |
| **Dependency Injection** | No-GoF (Fowler) | `container.ts` + servicios | `EnsambladorApp` es el *composition root*: inyecta por constructor los repositorios, filtros, creadores y servicios, y **elige la implementación Local o Supabase** de cada puerto `IServicio*`. |
| **Strategy** *(Extra)* | Comportamental | `discover/EstrategiasFiltrado.ts` | Filtros combinables en tiempo de ejecución para `Descubrir`, `Inicio` y `Social`: `FiltroRegionalKm` / `FiltroGlobal` (intercambiables según el alcance), `FiltroExclusionEspecies` (REQ-10), `FiltroModoPatita` (REQ-11), `FiltroNoVistos` y `FiltroVisibilidadFeed`. La composición con `aplicarFiltros` sigue además la idea de *Specification*. |
| **Adapter** *(Extra)* | Estructural | `supabase/Servicio*Supabase.ts`, `adapters/` | Aísla al dominio de proveedores externos: `supabase-js` (PostgREST/RPC/Realtime/Auth) detrás de los puertos `IServicio*`; `IMediaUploadAdapter` con `LocalCanvasMediaAdapter` y `SupabaseStorageMediaAdapter`; `AdaptadorMapaOSM` (ciudad → URL de OpenStreetMap); `AdaptadorFiltroPersistente` (diccionario persistido → `IFiltroLenguaje`, modo Local); `OAuthProviderAdapter` (flujo social simulado del modo Local). |
| **Proxy** *(Extra)* | Estructural | `security/ProxySeguridadComunidad.ts` | **Control de acceso de capa de aplicación (fail-fast y modo Local).** Antepone las barreras duras al servicio real: encuentros y salas de manada solo para therians (REQ-06), Modo Patita solo para +18 (REQ-11), diccionario y remoción de `Therianfóbico` solo para `ADMIN` (REQ-09). **La seguridad real en producción es RLS/RPC de PostgreSQL**, no este Proxy. |
| **Flux + Capas** | Arquitectónico | `src/store.ts` + `src/StoreProvider.tsx` + `components/` | Flujo unidireccional: `StoreProvider` mantiene el estado (`useSyncExternalStore` sobre `RepositorioDB`) y despacha a los puertos; las vistas solo renderizan y llaman acciones del `Store`. |

---

## 2. Ports & Adapters: `IServicio*` ⇄ `Servicio*Local` / `Servicio*Supabase`

Es la pieza que hizo posible la migración a Supabase. Los **puertos** (interfaces asíncronas por caso de uso) están en `src/domain/supabase/contratos.ts`; cada uno tiene dos implementaciones y `container.ts` elige una con `modoSupabase`.

| Puerto | Responsabilidad | Implementación Local (`services/`) | Implementación Supabase (`supabase/`) |
| :--- | :--- | :--- | :--- |
| `IServicioAuth` | Registro, sesión, OAuth real, perfil y clave | — (`null`: la autenticación local vive en `StoreProvider`) | `ServicioAuthSupabase` (`supabase.auth`) |
| `IServicioAlertas` | Alertas de perdidos, estado y comentarios | `ServicioAlertasLocal` | `ServicioAlertasSupabase` (RPC + Realtime) |
| `IServicioEncuentros` | Encuentros virtuales/presenciales y RSVP | `ServicioEncuentrosLocal` | `ServicioEncuentrosSupabase` |
| `IServicioChat` | Salas, mensajes, match y «Contactar» | `ServicioChatLocal` | `ServicioChatSupabase` |
| `IServicioNotificaciones` | La Campana | `ServicioNotificacionesLocal` | `ServicioNotificacionesSupabase` (`v_notificaciones`) |
| `IServicioSoporte` | Reportes, diccionario, `Therianfóbico`, Modo Patita, panel Admin | `ServicioSoporteLocal` | `ServicioSoporteSupabase` |
| `IServicioDescubrir` | Mazo de Descubrir y perfiles vistos | `ServicioDescubrirLocal` | `ServicioDescubrirSupabase` (`perfiles_descubrir`) |
| `IMediaUploadAdapter` | Subida de imágenes | `LocalCanvasMediaAdapter` | `SupabaseStorageMediaAdapter` |

Los `Servicio*Local` delegan en `IServicioComunidad` (el Proxy sobre `ServicioComunidad`, que a su vez usa `ServicioPublicaciones`, `ServicioChat` y `ServicioModeracion`). Los `Servicio*Supabase` **escriben solo por RPC y leen por tablas/vistas protegidas por RLS**.

---

## 3. Modo Local vs. Modo Supabase

| Patrón | Modo Local | Modo Supabase (producción) | Quién tiene la autoridad en Supabase |
| :--- | :--- | :--- | :--- |
| **Dependency Injection** | Activo | **Activo en cliente**: elige los `Servicio*Supabase` | — (cliente) |
| **Builder** | Activo (registro, edición de perfil) | **Activo en cliente** (validación de UX); el servidor revalida edad y Patita | PostgreSQL (`handle_new_user`, `edad_de`, `activar_patita`) |
| **Strategy** | Activo | **Activo en cliente** sobre los perfiles/feeds ya leídos | Cliente (y la vista `perfiles_descubrir` filtra además en el servidor) |
| **Adapter** | `AdaptadorMapaOSM`, `AdaptadorFiltroPersistente`, `LocalCanvasMediaAdapter`, `OAuthProviderAdapter` | **Activo**: `Servicio*Supabase`, `SupabaseStorageMediaAdapter`, `AdaptadorMapaOSM`. El OAuth real va por `IServicioAuth.iniciarConProveedor` | — (cliente) |
| **Singleton** | Activo: persiste datos y sesión | Activo con otro rol: caché local del estado remoto (la sesión la guarda `supabase.auth`) | — |
| **Factory Method** | Activo (`CreadorEncuentro`, `CreadorSala`, `CreadorAlertaPerdido`) | **Inactivo**: las altas son RPC `crear_sala`, `crear_encuentro_*`, `publicar_alerta` | **RPC** de PostgreSQL |
| **Observer** | Activo (`MotorEventosComunidad` + 3 suscriptores) | **Inactivo**: lo reemplazan triggers `trg_notif_*` y `suscribir()` de cada puerto (Supabase Realtime) | **Triggers + Realtime** |
| **Proxy** | Activo: es la barrera de las reglas de negocio | **Fuera del camino de escritura**; solo `permisos()` se usa como pista de UX (fail-fast) | **RLS + RPC** (`es_therian`, `es_admin`, `patita_activa`) |

Resumen: en producción siguen ejecutándose en el cliente **DI, Builder, Strategy y Adapter**; la autoridad de **Factory → RPC**, **Observer → Triggers/Realtime** y **Proxy → RLS/RPC** migró a PostgreSQL. El código local de esos tres patrones se conserva como implementación del modo Local y como referencia del comportamiento esperado.

### Rol del Proxy (redefinido)

`ProxySeguridadComunidad` es **control de acceso de capa de aplicación (fail-fast y modo local)**. Un Proxy en el navegador es evitable por definición (en modo Local su "fuente de verdad" es `localStorage`), por lo que **no se presenta como seguridad**: la seguridad real en producción es RLS/RPC. Su valor es (1) responder rápido y con mensajes claros sin ir al servidor, (2) ser la única barrera del modo demo/offline y (3) mantener las reglas de autorización fuera de `ServicioComunidad`.

---

## 4. Diagrama UML (Mermaid)

```mermaid
classDiagram
    %% ===== SINGLETON + DI =====
    class LocalStorageGateway {
        -LocalStorageGateway instancia$
        -LocalStorageGateway()
        +obtenerInstancia()$ LocalStorageGateway
        +leer(clave: string)
        +guardar(clave: string, valor: any)
        +borrar(clave: string)
    }

    class EnsambladorApp {
        +armarServicios() ContenedorServicios
    }

    %% ===== PORTS & ADAPTERS =====
    class IServicioAlertas {
        <<interface>>
    }
    class ServicioAlertasLocal
    class ServicioAlertasSupabase
    IServicioAlertas <|.. ServicioAlertasLocal
    IServicioAlertas <|.. ServicioAlertasSupabase
    EnsambladorApp ..> IServicioAlertas : elige según modoSupabase

    %% ===== FACTORY METHOD (modo Local) =====
    class CreadorPublicacion {
        <<abstract>>
        #crearPublicacion(datos, autor)* P
        #textoEvaluable(datos)* string
        +procesarYPublicar(datos, autor, filtro: IFiltroLenguaje) ResultadoCreacion
    }
    class CreadorEncuentro
    class CreadorSala
    class CreadorAlertaPerdido
    CreadorPublicacion <|-- CreadorEncuentro
    CreadorPublicacion <|-- CreadorSala
    CreadorPublicacion <|-- CreadorAlertaPerdido

    %% ===== OBSERVER (modo Local) =====
    class MotorEventosComunidad {
        -Lista suscriptores
        +suscribir(s: ISuscriptorComunidad)
        +emitir(evento: EventoComunidad)
    }
    class ISuscriptorComunidad {
        <<interface>>
        +alRecibirEvento(evento: EventoComunidad)
    }
    class SuscriptorNotificaciones
    class SuscriptorBadgeTherianfobico
    class SuscriptorAuditoriaAdmin
    MotorEventosComunidad --> ISuscriptorComunidad : notifica
    ISuscriptorComunidad <|.. SuscriptorNotificaciones
    ISuscriptorComunidad <|.. SuscriptorBadgeTherianfobico
    ISuscriptorComunidad <|.. SuscriptorAuditoriaAdmin

    %% ===== ADAPTER (filtro) & PROXY =====
    class IFiltroLenguaje {
        <<interface>>
        +evaluar(texto: string) ResultadoFiltro
    }
    class AdaptadorFiltroPersistente {
        -IRepositorioDiccionario repoPalabras
    }
    class IServicioComunidad {
        <<interface>>
    }
    class ServicioComunidad
    class ProxySeguridadComunidad {
        -IServicioComunidad real
    }
    IFiltroLenguaje <|.. AdaptadorFiltroPersistente
    IServicioComunidad <|.. ServicioComunidad
    IServicioComunidad <|.. ProxySeguridadComunidad
    ProxySeguridadComunidad --> IServicioComunidad : delega
    ServicioAlertasLocal ..> IServicioComunidad : usa
    EnsambladorApp ..> LocalStorageGateway : usa
    EnsambladorApp ..> ProxySeguridadComunidad : crea e inyecta
```

---

## 5. Implementación real en el código

| Pieza | Archivo |
| :--- | :--- |
| Singleton | `src/domain/persistence/LocalStorageGateway.ts` (+ `RepositorioDB.ts`, fuente de verdad observable por la UI) |
| Factory Method | `src/domain/publications/CreadorPublicacion.ts` → `CreadorEncuentro`, `CreadorSala`, `CreadorAlertaPerdido` |
| Builder | `src/domain/profiles/PerfilTherianBuilder.ts` |
| Observer | `src/domain/events/MotorEventosComunidad.ts` → `SuscriptorNotificaciones`, `SuscriptorBadgeTherianfobico`, `SuscriptorAuditoriaAdmin` |
| Dependency Injection | `src/domain/container.ts` (`EnsambladorApp.armarServicios()`) |
| Ports & Adapters | `src/domain/supabase/contratos.ts` (puertos), `src/domain/services/Servicio*Local.ts`, `src/domain/supabase/Servicio*Supabase.ts`, `src/domain/adapters/` |
| Strategy | `src/domain/discover/EstrategiasFiltrado.ts` |
| Proxy | `src/domain/security/ProxySeguridadComunidad.ts` |
| Regla de Modo Patita | `src/domain/profiles/modoPatita.ts` (`esPatitaActiva`, `puedeActivarPatita`) |
| Flux + capas | `src/store.ts` (contrato `Store`, hooks) + `src/StoreProvider.tsx` (estado y despacho) + `src/screens/` + `src/components/` |

Notas de diseño:
- **Regla única de Modo Patita (REQ-11):** `esPatitaActiva(u)` = activado **y** mayor de 18; `puedeActivarPatita(u)` = mayor de 18. Toda la UI, el Proxy, los creadores y la visibilidad de notificaciones usan estas funciones.
- El diccionario `Therian-Fóbico` vive en la DB persistida (`palabrasProhibidas`) en modo Local y en la tabla `palabras_prohibidas` en modo Supabase; solo el Administrador lo edita.
- El Proxy relee al usuario desde el repositorio antes de decidir. En modo Local ese repositorio es `localStorage`, por eso no constituye seguridad real.
- Persistencia local: claves `therianhub-v2` (datos) y `therianhub-v2-sesion` (sesión, solo modo Local) en `localStorage`, siempre a través de `LocalStorageGateway`. «Reiniciar datos» borra únicamente esas dos claves.
