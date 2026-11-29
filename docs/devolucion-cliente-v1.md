# Devolución del Cliente v1 — Validación de Therian Hub

**Fecha:** 29/11/2026  
**Fuentes:** Audio de devolución del grupo cliente + Encuesta cerrada de Google Forms ("Validación de Prototipo Funcional Ideal").

---

## 1. Síntesis del audio del cliente

- **Paridad Web vs. Móvil:** La versión móvil se sentía distinta a la web (demasiado enfocada en formato tipo Tinder), mientras que la web les gustó mucho más a todos por su enfoque de red social (publicar, comentar y gestionar contenido). Piden que la versión móvil se parezca lo más posible a la interfaz web.
- **Seguimiento en "Therian Perdido":** En celular faltaba comunicación y seguimiento de la pérdida (comentar avistamientos y contactar directo al dueño).
- **Lo aprobado sin cambios:** Sistema de mensajería, esquema de publicaciones y la separación visual entre publicaciones importantes y alertas por pérdida.

---

## 2. Decisiones cerradas de la encuesta

| Dimensión | Decisión aprobada | Impacto directo en desarrollo |
| :--- | :--- | :--- |
| **Urgencia** | Alta (próximos días) | Priorizar entregable funcional rápido y estable. |
| **Alcance** | LITE con ampliaciones controladas | Mantener los 12 REQ + únicamente lo priorizado aquí. |
| **Plataforma** | Ambas versiones (móvil compacta + web amplia) | Un único proyecto adaptativo (`< md` compacto / `md+` red social amplia). |
| **Diseño** | **NO** al neobrutalismo (`#ffe600`, `#da1e7c`, bordes 2px, sombras duras, Space Grotesk) | Reemplazar por completo con la estética limpia de `docs/referencia-visual/` y `src/index.css`. |
| **Modo Oscuro** | **SÍ** | Modo oscuro general disponible para todas las edades, separado del Modo Patita +18. |
| **Navegación** | Parcial · No quitar pestañas (`Explorar`, `Encuentros`, `Perdidos`) · Agregar `Notificaciones` + conservar Feed del audio | 5 secciones principales: `Inicio (Feed)`, `Explorar`, `Encuentros`, `Perdidos`, `Notificaciones` + menú `⋮`. |
| **UX aprobada** | Flujo match `✕` / `✓`, filtro anti-insultos + cartel `Therianfóbico`, feedback de bloqueo | Conservar lógica intacta; NO agregar Super Like ni reescribir el flujo de match. |
| **Descartado** | **NO** a sonidos en match/mensajes · **NO** a buscador geográfico de chats grupales | Prohibido implementar estas funciones. |
| **Ajustes menores** | Modo Patita (`Sí, con ajustes`) · Textos rioplatenses (`Sí, con ajustes`) | Tono cálido, natural y sin jerga forzada; Patita claro, aislado y fácil de ajustar. |
| **Datos mock** | **14 perfiles** (sin cambios) y datos mock actuales aprobados | Conservar exactamente los 14 perfiles y sus historias/especies/ciudades en `src/data.ts`. |

---

## 3. Top 3 Criterios de Aceptación (Bloque 7)

1. **#1 — Notificaciones:** Pestaña dedicada con contador de no leídas (matches, mensajes, comentarios/contacto en Therian Perdido, confirmaciones de encuentros y avisos de moderación). **Sin sonido.**
2. **#2 — Palabras persistentes para lenguaje `Therian-Fóbico`:** Diccionario persistente (`localStorage`) donde únicamente el rol `Administrador` puede agregar o quitar palabras/frases que activan la etiqueta pública `Therianfóbico`.
3. **#3 — Encuentros presenciales con mapa y RSVP:** Propuestas de encuentros presenciales con vista previa de ubicación en mapa (OpenStreetMap / selector de punto sin API keys pagas) y botones interactivos de asistencia (**Asistiré / Tal vez / No puedo**) con conteo en vivo.
```[cite: 60, 61, 62, 63, 64, 65, 66]

---

## 4. Archivo `docs/arquitectura-patrones.md`

Guardalo en `C:\Users\nacht\therianhub-lite\docs\arquitectura-patrones.md`. Actualicé los **5 patrones base + 3 extras + Flux/MVC** para que cubran exactamente las nuevas funciones de esta versión (Feed, Notificaciones #1, Diccionario Persistente #2 y Mapa/RSVP #3) sin agregar código muerto:

```markdown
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
| **Strategy** *(Extra)* | Comportamental | `discover/EstrategiasFiltrado.ts` | Filtros combinables en tiempo de ejecución para `Explorar` y `Feed`: `FiltroRegionalKm`, `FiltroGlobal`, `FiltroExclusionEspecies` (REQ-10) y `FiltroModoPatita` (REQ-11). |
| **Adapter** *(Extra)* | Estructural | `adapters/AdaptadorFiltroPersistente.ts` y `adapters/AdaptadorMapaOSM.ts` | 1) Adapta el diccionario base + palabras personalizadas persistidas por Admin (**#2**) a `IFiltroLenguaje` (intercambiable por API externa). 2) Traduce coordenadas/zona a URL/embed seguro de OpenStreetMap para **#3 Mapa y RSVP**. |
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