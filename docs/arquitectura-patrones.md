# Arquitectura y Patrones de Diseño — Therian Hub (v2 Adaptativa)

Todos los patrones viven en `src/domain/` con interfaces explícitas en TypeScript estricto (`"strict": true`) y pruebas unitarias simples verificables mediante fakes. Regla de cátedra: cada patrón responde a un requisito real del cliente.

---

## 1. Mapa de patrones implementados

| Patrón | Categoría | Ubicación en `src/domain/` | Requisito del cliente que resuelve |
| :--- | :--- | :--- | :--- |
| **Singleton** | Creacional | `persistence/LocalStorageGateway.ts` | Punto único de lectura/escritura persistente (`localStorage` hoy, puente limpio a PostgreSQL/Supabase mañana) para perfiles, alertas, notificaciones y diccionario `Therian-Fóbico`. |
| **Factory Method** | Creacional | `publications/CreadorPublicacion.ts` | Crea sin `if/else` acoplados los tipos de contenido: `PostComun` (Feed), `AlertaTherianPerdido` (con recompensa, seguimiento y contacto) y `PropuestaEncuentroPresencial` (con mapa y RSVP). |
| **Builder** | Creacional | `profiles/PerfilTherianBuilder.ts` | Construye paso a paso perfiles multi-especie (varios therians por cuenta, vestuario, gustos, exclusiones, alcance zona/global y validación dura +18 para Modo Patita). |
| **Observer** | Comportamental | `events/MotorEventosComunidad.ts` | Ante eventos clave (insulto detectado, nuevo match, comentario en Therian Perdido, confirmación RSVP), notifica desacopladamente a: `SuscriptorNotificaciones` (alimenta pestaña **#1 Notificaciones**), `SuscriptorBadgeTherianfobico` y `SuscriptorAuditoriaAdmin`. |
| **Dependency Injection** | No-GoF (Fowler) | `container.ts` + servicios (`ServicioModeracion`, `ServicioChat`, `ServicioPublicaciones`) | Los servicios reciben interfaces (`IFiltroLenguaje`, `IRepositorioDiccionario`, `IGatewayPersistencia`) por constructor desde `container.ts` (Ensamblador). Prohibido hacer `new` de repositorios o filtros concretos dentro de servicios. |
| **Strategy** *(Extra)* | Comportamental | `discover/EstrategiasFiltrado.ts` | Filtros combinables en tiempo de ejecución para `Descubrir` e `Inicio`: `FiltroRegionalKm`, `FiltroGlobal`, `FiltroExclusionEspecies` (REQ-10), `FiltroModoPatita` (REQ-11) y `FiltroVisibilidadFeed`. |
| **Adapter** *(Extra)* | Estructural | `adapters/AdaptadorFiltroPersistente.ts`, `AdaptadorMapaOSM.ts`, `LocalCanvasMediaAdapter.ts` y `OAuthProviderAdapter.ts` | 1) Adapta el diccionario base + palabras personalizadas persistidas por Admin (**#2**) a `IFiltroLenguaje` (intercambiable por API externa). 2) Traduce coordenadas/zona a URL/embed seguro de OpenStreetMap para **#3 Mapa y RSVP**. 3) `IMediaUploadAdapter` → `LocalCanvasMediaAdapter` recorta y comprime imágenes en `<canvas>` (punto de enchufe de la API de almacenamiento). 4) `IOAuthProviderAdapter` → `OAuthProviderAdapter` encapsula el acceso con Google, X, Facebook y Bluesky (hoy simulado). |
| **Proxy** *(Extra)* | Estructural | `security/ProxySeguridadComunidad.ts` | Controla barreras duras antes del servicio real: bloquea encuentros a `No-Therian` (REQ-06), bloquea Modo Patita a `< 18` (REQ-11), y bloquea a no-`ADMIN` de quitar `Therianfóbico` (REQ-09) o editar el diccionario persistente (**#2**). |
| **Flux + Capas MVC** | Arquitectónico | `store/useHubStore.ts` + `components/` | Flujo unidireccional que sincroniza al instante escritorio (3 columnas), móvil (dock), contador de Notificaciones, tema (Claro/Oscuro/Patita) y cartel `Therianfóbico`. Las vistas solo renderizan y despachan acciones. |

---

## 2. Diagrama UML actualizado (Mermaid)

```mermaid
classDiagram
    %% ===== SINGLETON + DI =====
    class LocalStorageGateway {
        -LocalStorageGateway instancia$
        -LocalStorageGateway()
        +obtenerInstancia()$ LocalStorageGateway
        +leer(clave: string)
        +guardar(clave: string, valor: any)
    }

    class EnsambladorApp {
        +armarServicios() ContenedorServicios
    }

    %% ===== FACTORY METHOD =====
    class CreadorPublicacion {
        <<abstract>>
        +crearPublicacion(datos)* Publicacion
        +procesarYPublicar(datos, filtro: IFiltroLenguaje) Publicacion
    }
    class CreadorPostComun
    class CreadorAlertaPerdido
    class CreadorEncuentroPresencial
    class Publicacion {
        <<abstract>>
        +validar()* bool
    }
    class PostComun
    class AlertaTherianPerdido {
        +string recompensa
        +string estadoSeguimiento
        +Lista comentarios
    }
    class PropuestaEncuentroPresencial {
        +Coordenadas ubicacion
        +MapaRSVP asistentes
    }

    CreadorPublicacion <|-- CreadorPostComun
    CreadorPublicacion <|-- CreadorAlertaPerdido
    CreadorPublicacion <|-- CreadorEncuentroPresencial
    Publicacion <|-- PostComun
    Publicacion <|-- AlertaTherianPerdido
    Publicacion <|-- PropuestaEncuentroPresencial
    CreadorPostComun ..> PostComun : crea
    CreadorAlertaPerdido ..> AlertaTherianPerdido : crea
    CreadorEncuentroPresencial ..> PropuestaEncuentroPresencial : crea

    %% ===== OBSERVER (Notificaciones #1 + Moderación) =====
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

    %% ===== ADAPTER (#2 Diccionario + #3 Mapa) & PROXY =====
    class IFiltroLenguaje {
        <<interface>>
        +evaluar(texto: string) ResultadoFiltro
    }
    class AdaptadorFiltroPersistente {
        -IRepositorioDiccionario repoPalabras
        +evaluar(texto: string) ResultadoFiltro
    }
    class IServicioComunidad {
        <<interface>>
        +listarEncuentros(u: Usuario)
        +quitarEtiquetaTherianfobico(admin: Usuario, objetivoId: string)
        +actualizarDiccionario(admin: Usuario, palabras: Lista)
    }
    class ProxySeguridadComunidad {
        -IServicioComunidad real
    }

    IFiltroLenguaje <|.. AdaptadorFiltroPersistente
    IServicioComunidad <|.. ProxySeguridadComunidad
    EnsambladorApp ..> LocalStorageGateway : usa
    EnsambladorApp ..> AdaptadorFiltroPersistente : crea e inyecta
    EnsambladorApp ..> ProxySeguridadComunidad : crea e inyecta
```

---

## 3. Implementación real en el código (v2)

| Pieza | Archivo |
| :--- | :--- |
| Singleton | `src/domain/persistence/LocalStorageGateway.ts` (+ `RepositorioDB.ts`, fuente de verdad observable por la UI) |
| Factory Method | `src/domain/publications/CreadorPublicacion.ts` → `CreadorEncuentro` (virtual / presencial con mapa y RSVP) y `CreadorAlertaPerdido` |
| Builder | `src/domain/profiles/PerfilTherianBuilder.ts` (registro en 2 pasos, edición multi-therian, preferencias, validación +18) |
| Observer | `src/domain/events/MotorEventosComunidad.ts` → `SuscriptorNotificaciones`, `SuscriptorBadgeTherianfobico`, `SuscriptorAuditoriaAdmin` |
| Dependency Injection | `src/domain/container.ts` (`EnsambladorApp.armarServicios()`); servicios en `src/domain/services/` reciben interfaces por constructor |
| Strategy | `src/domain/discover/EstrategiasFiltrado.ts` |
| Adapter | `src/domain/adapters/` (`AdaptadorFiltroPersistente`, `AdaptadorMapaOSM`, `LocalCanvasMediaAdapter`, `OAuthProviderAdapter`) |
| Proxy | `src/domain/security/ProxySeguridadComunidad.ts` (REQ-06 corregido: el chat 1 a 1 queda libre para No-Therian; se bloquean encuentros y salas de manada) |
| Flux + capas | `src/store.tsx` (`useSyncExternalStore` sobre `RepositorioDB`) + `src/screens/` + `src/components/` |

Notas de diseño:
- El diccionario `Therian-Fóbico` vive dentro de la DB persistida (`palabrasProhibidas`); solo el Administrador (vía Proxy) lo edita.
- El Proxy relee al usuario desde el repositorio antes de decidir, para no confiar en una copia vieja del cliente.
- Persistencia: clave `therianhub-v2` (datos) y `therianhub-v2-sesion` (sesión) en `localStorage`.
