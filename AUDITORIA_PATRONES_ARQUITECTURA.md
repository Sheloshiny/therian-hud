# Auditoría técnica de patrones y arquitectura — Therian Hub (`therianhub-lite`)

> **Actualización 2026-12-01 — arquitectura vigente: 6 patrones.** Esta auditoría analiza el estado previo (8 patrones). Se resolvió con el siguiente criterio: quedan **Singleton, Dependency Injection, Observer, Factory Method, Decorator y Adapter** (5 de la cátedra + Adapter como único extra estructural). **Proxy, Strategy y Builder ya no se presentan como patrones** porque PostgreSQL absorbe sus responsabilidades: `ProxySeguridadComunidad` pasó a ser `ControlAccesoLocal` (guardia del modo demo; en producción rigen RLS/RPC), `EstrategiasFiltrado` son funciones puras (`filtrarDescubrir`, `esVisibleEnFeed`, `filtrarPorModoPatita`) y `PerfilTherianBuilder` es un helper con `validarUsuario`. Se sumó `MediaUploadLogDecorator` sobre `IMediaUploadAdapter`. Las secciones §2.3, §2.6, §2.8, §3.a, §3.c y el plan de §5 se conservan como **registro histórico del análisis**; la descripción vigente está en `docs/arquitectura-patrones.md`.


- **Fecha:** 2026-12-01
- **Alcance leído:** `docs/arquitectura-patrones.md`, `src/domain/**` (todos los archivos), `src/store.ts`, `src/StoreProvider.tsx`, `supabase/migrations/…0002_funciones_triggers.sql` (solo para contrastar reglas de negocio) y búsquedas dirigidas en `src/screens/` y `src/components/`.
- **Alcance NO leído:** SQL de RLS completo, tests (no existen en el repo), CSS, `data.ts` salvo referencias.
- **Convención de líneas:** `archivo:línea` según el estado actual de `main` (working tree sin cambios de código).
- **Método:** lectura del código real + `grep` de imports/uso. Nada de lo afirmado proviene del documento de arquitectura; cuando el documento miente o está desactualizado, se indica.

---

## 1. Veredicto ejecutivo y Auditoría de Desvíos

### 1.1 Veredicto

La arquitectura **es coherente y defendible en modo Local**: los 8 patrones de ese momento existían con estructura reconocible, los servicios reciben dependencias por constructor y no hay ni una sola pantalla que llame a `supabaseClient`, `localStorage` o `fetch` (búsqueda negativa verificada en `src/screens/` y `src/components/`).

El problema es otro: **la integración con Supabase no se hizo "dentro" de los patrones, sino al lado.** Se añadió una segunda arquitectura (puertos `IServicio*` + adaptadores `Servicio*Supabase` + triggers/RLS/RPC en PostgreSQL) que **reemplaza funcionalmente a cuatro de los ocho patrones** cuando `VITE_USE_SUPABASE=true` (que es el modo de producción en Netlify), pero **la documentación sigue describiendo solo la arquitectura local**. Hoy, en producción, la lógica que defendés como "Factory, Observer, Proxy" **no se ejecuta**: la ejecuta PostgreSQL.

Resumen brutal:
- Ningún patrón está en estado "Óptimo" en el código real.
- `Proxy` y `Observer` quedan **fuera del camino de ejecución** en modo Supabase.
- `Adapter` está **mal etiquetado** en 2 de sus 4 usos y uno (`OAuthProviderAdapter`) es código muerto en producción.
- La verdadera joya arquitectónica del proyecto (los puertos `IServicio*` con doble implementación Local/Supabase = **Ports & Adapters / Repository**) **no figura en la documentación**.
- Existe una fuga recurrente de reglas de negocio hacia la UI (regla "Patita efectiva" duplicada ≥ 10 veces).

### 1.2 Tabla resumen de los 8 patrones (estado previo a la alineación)

| # | Patrón | Estado real | Modo Local | Modo Supabase (`VITE_USE_SUPABASE=true`) |
|---|---|---|---|---|
| 1 | **Singleton** (`LocalStorageGateway`) | **Sobre-ingeniería / Reemplazable** (estructura GoF correcta; valor técnico marginal) | Activo: persiste `therianhub-v2` y la sesión | **Sigue activo pero con otro rol**: ya no es "puente a Postgres" (la doc miente), es caché local del estado remoto (`StoreProvider.tsx:42` → `repo.mutar` → `gateway.guardar`). La sesión ya no pasa por él (`StoreProvider.tsx:15,24`). |
| 2 | **Factory Method** (`CreadorPublicacion`) | **Bien aplicado con matices** | Activo (alertas, encuentros, salas) | **Inactivo**. Las altas se hacen por RPC (`crear_sala`, `crear_encuentro_*`, `publicar_alerta`). Se instancian 3 creadores (`container.ts:68`) que nunca se invocan. |
| 3 | **Builder** (`PerfilTherianBuilder`) | **Bien aplicado con matices** | Activo | **Activo en cliente** (registro `AuthScreen.tsx:374`, edición `Perfil.tsx:151,250,274,311,314`). Pero la validación se **duplica** en SQL (`handle_new_user`, `edad_de`, `activar_patita`). |
| 4 | **Observer** (`MotorEventosComunidad`) | **Desviado / Parcialmente salteado** | Activo (3 suscriptores) | **Inactivo**. Sustituido por triggers SQL (`trg_notif_*`, migración 0002 líneas 143-237) + Realtime (`suscribir()` de cada `IServicio*`). |
| 5 | **Dependency Injection** (`container.ts`) | **Bien aplicado con matices** | Activo | Activo, pero **construye el grafo local completo igual** (`container.ts:57-71`) aunque no se use; y los `Servicio*Supabase` **no reciben** el cliente por inyección. |
| 6 | **Strategy** (`EstrategiasFiltrado.ts`) | **Bien aplicado con matices** (en rigor es *Specification* / predicados componibles) | Activo | **Activo**: es el único patrón de reglas que sigue ejecutándose en cliente sobre `perfilesRemotos` (`Descubrir.tsx:23`). Duplica parcialmente la vista `perfiles_descubrir`. |
| 7 | **Adapter** | **Desviado / Parcialmente salteado** | `AdaptadorFiltroPersistente` activo (mal etiquetado), `AdaptadorMapaOSM` activo, `LocalCanvasMediaAdapter` activo, `OAuthProviderAdapter` activo (simulado) | `AdaptadorFiltroPersistente` **inactivo** (el filtro vive en `_palabra_ofensiva` SQL); `OAuthProviderAdapter` **eludido** (`AuthScreen.tsx:210`); `SupabaseStorageMediaAdapter` y los `Servicio*Supabase` son los Adapters reales y **no están documentados**. |
| 8 | **Proxy** (`ProxySeguridadComunidad`) | **Desviado / Parcialmente salteado** | Activo: es la barrera real de las 4 reglas de negocio | **Fuera del camino de escritura**. Solo sobrevive `comunidad.permisos(me)` como pista de UX (`Social.tsx:61,76,133,263`, `CrearSalaGrupo.tsx:20`). La autoridad es RPC + RLS (`es_therian`, `es_admin`, `patita_activa`). |

### 1.3 Desvíos detectados (archivo y línea)

> **Estado al 2026-12-01:** resueltos **D-05, D-13, D-18, D-22, D-23, D-24, D-25 y D-26** (marcados con ✅; `tsc`, `oxlint` y `build` en 0 errores). Además se corrigió el comentario del Proxy (rol de capa de aplicación, §3.c). El resto de los desvíos sigue abierto.

**A. Bypasses y dependencias invertidas rotas**

| ID | Ubicación | Desvío |
|---|---|---|
| D-01 | `store.ts:83` (`export const { comunidad, mapa, media, oauth } = servicios`) y consumidores `Social.tsx:6`, `CrearSalaGrupo.tsx:6`, `MapaOSM.tsx:2`, `SubidaImagen.tsx:4`, `AuthScreen.tsx:8` | **Service Locator disfrazado de DI.** La UI importa servicios concretos como globales de módulo en vez de recibirlos por contexto/props. Rompe testabilidad de componentes y contradice "la UI solo despacha acciones". |
| D-02 | `AuthScreen.tsx:210` — `modoRemoto ? loginSocial(id) : oauth.autenticar(id)…` | **La UI decide la estrategia de backend.** La selección Local/Supabase debería estar oculta tras `IOAuthProviderAdapter`/`IServicioAuth`. Además, el OAuth real **no pasa** por el adapter declarado: pasa por `IServicioAuth.iniciarConProveedor` (`contratos.ts:22`). |
| D-03 | `StoreProvider.tsx:99,114,130,145,157,169,185,215,225,229,238,250` — ~12 ramas `if (auth)` / `!auth` | **Falta Null Object.** `auth: IServicioAuth \| null` (`container.ts:48,80`) obliga al provider a bifurcar por modo en cada operación. Un `ServicioAuthLocal` eliminaría las 12 ramas y devolvería al Provider su rol de solo "estado + despacho". |
| D-04 | `StoreProvider.tsx:9` (destructuring de `servicios` a nivel de módulo) y `StoreProvider.tsx:10` (`import.meta.env`) | El Provider no es inyectable: no se puede montar con servicios falsos. Configuración leída fuera del *composition root*. |
| D-05 ✅ | `StoreProvider.tsx:259` — `localStorage.clear()` | **RESUELTO (2026-12-01):** `reiniciar` ahora usa `gateway.borrar(CLAVE_DB)` y `gateway.borrar(CLAVE_SESION)`. *Descripción original:* **Bypass real del Singleton/Gateway.** Único acceso directo a `localStorage` fuera de `LocalStorageGateway` (salvo `AppSplashScreen.tsx:49,55`, `sessionStorage`, de alcance puramente visual). Además borra claves ajenas al proyecto del mismo origen. |
| D-06 | `container.ts:57-71` (se arma siempre `repo`, `filtro`, `motor`, 3 suscriptores, `moderacion`, `chat`, `publicaciones`, `real`, `comunidad`) | En modo Supabase se construye un grafo de ~10 objetos que **no participa** en ninguna escritura. Código muerto en runtime, pero con coste de carga y confusión conceptual. |
| D-07 | `container.ts:82` — `new OAuthProviderAdapter('u-ther')` | Cuenta demo **hardcodeada** en el *composition root*; en producción el adapter ni se usa (D-02). |
| D-08 | `supabase/ServicioAlertasSupabase.ts:2`, `ServicioChatSupabase.ts:2`, `ServicioDescubrirSupabase.ts:2`, `ServicioEncuentrosSupabase.ts:2`, `ServicioSoporteSupabase.ts:2`, `ServicioAuthSupabase.ts:3`, `SupabaseStorageMediaAdapter.ts:1` — todos llaman `obtenerSupabase()` internamente | **Dependencia oculta (anti-DI).** El cliente no se inyecta: imposible testear con un fake y acopla cada adaptador a un singleton de módulo. |
| D-09 | `ServicioPublicaciones.ts:19`, `ServicioChat.ts:17`, `ServicioModeracion.ts:13`, `ServicioComunidad.ts:15` | La doc dice "los servicios reciben **interfaces**"; en realidad reciben **clases concretas** (`ServicioChat`, `ServicioModeracion`, `MotorEventosComunidad`, `CreadorSala`, `CreadorEncuentro`). DIP cumplido a medias: solo `IRepositorioDB` y `IFiltroLenguaje` son abstracciones. |
| D-10 | `ServicioChat.ts:1,91` — `import { PERFILES }` de `data.ts` | Un servicio de dominio depende de **datos mock globales**; `hacerMatch` busca en el mock, no en una abstracción de perfiles. |
| D-11 | `domain/**` importa `../../data` (tipos + semillas + `CIUDADES`, `distanciaKm`) en prácticamente todos los archivos | **Inversión de capas incumplida (Clean Architecture):** las entidades (`User`, `Sala`…) viven en un archivo de datos/mock de la capa externa; el dominio depende de él. |
| D-12 | `services/ServicioAlertasLocal.ts:2`, `ServicioChatLocal.ts:2`, `ServicioEncuentrosLocal.ts:2`, `ServicioDescubrirLocal.ts:2`, `ServicioSoporteLocal.ts:2` importan `../supabase/contratos` | Los **puertos** viven en una carpeta llamada `supabase/`. Un puerto no debería estar en el paquete del adaptador. Debería ser `domain/ports/`. |

**B. Lógica de negocio filtrada en pantallas / duplicada**

| ID | Ubicación | Desvío |
|---|---|---|
| D-13 ✅ | **RESUELTO (2026-12-01):** nueva `src/domain/profiles/modoPatita.ts` (`esPatitaActiva`, `puedeActivarPatita`); reemplazadas las copias en `StoreProvider`, `Cabecera`, `Inicio`, `Descubrir`, `Social` (×2), `Perfil`, `CrearSalaGrupo`, `visibilidad.ts`, `CreadorPublicacion.ts`; el Proxy quedó alineado (`permisos().patita` y `activarPatita`). *Ubicaciones originales:* Regla "Patita efectiva" (`patita && edad >= 18`) reescrita en: `StoreProvider.tsx:32`, `Cabecera.tsx:15`, `Inicio.tsx:25`, `Descubrir.tsx:21`, `Social.tsx:53,122`, `Perfil.tsx:133`, `CrearSalaGrupo.tsx:31-32`, `events/visibilidad.ts:9`; y con otra variante en `ProxySeguridadComunidad.ts:33` (`patita: edad >= 18`) | **≥ 10 copias de una regla de negocio** (REQ-11). No hay una función única `esPatitaActiva(u)`. Si cambia la regla, hay que tocar 10 archivos; ya existe una divergencia (la del Proxy no mira `u.patita`). |
| D-14 | `ServicioChat.ts:29,47` y `ServicioPublicaciones.ts:31,44` — validación `edad < 18` dentro de los servicios | La barrera +18 está **repartida** entre Proxy (`ProxySeguridadComunidad.ts:69`) y servicios reales. El Proxy deja de ser el único guardián y el servicio "real" ya no es "sin barreras" como dice `ServicioComunidad.ts:8`. |
| D-15 | `StoreProvider.tsx:42,108,240` — la lista `perdidos: [], virtuales: [], presenciales: [], salas: [], notificaciones: [], reportes: [], auditoria: []` repetida 3 veces | Conocimiento del esquema de `DB` duplicado en el Provider; debería ser `repo.limpiarRemoto()`. |
| D-16 | `StoreProvider.tsx:184-187` — `tras()` relee **7 recursos** tras *cada* escritura, y además cada recurso tiene su suscripción Realtime (`StoreProvider.tsx:118-123`) | Doble refresco (RPC → refetch manual + evento Realtime → refetch). Deuda de eficiencia, no de corrección. |
| D-17 | `Perfil.tsx:314` — `PerfilTherianBuilder.desde(me).preferencias(gustan).build().gustanEspecies` | Se construye y valida un `User` entero para extraer un único campo. El Builder se usa como "copiar con cambios", no como constructor de objetos complejos. |

**C. Patrones que perdieron sentido con Supabase**

| ID | Ubicación | Desvío |
|---|---|---|
| D-18 ✅ | `persistence/LocalStorageGateway.ts:5` ("mañana puede cambiarse por PostgreSQL/Supabase sin tocar la UI") y `docs/arquitectura-patrones.md:11` ("puente limpio a PostgreSQL/Supabase") | **RESUELTO (2026-12-01):** el comentario del Gateway y la doc (§1 y §3) ya aclaran que NO es el puente a Supabase; los datos remotos entran por los puertos `IServicio*`. *Original:* **Falso.** Supabase no se enchufó detrás de `IGatewayPersistencia` (síncrono, clave/valor); se enchufó detrás de `IServicio*` (asíncrono, por caso de uso). La promesa del Singleton no se cumplió y no se podía cumplir con esa interfaz. |
| D-19 | `StoreProvider.tsx:42` → `RepositorioDB.reemplazar` (`RepositorioDB.ts:35-39`) | En modo Supabase **el estado remoto (usuario, correo, `birthDate`, salas, mensajes, notificaciones) se serializa a `localStorage`** (`therianhub-v2`). Es una decisión implícita de caché con implicancias de privacidad y de datos obsoletos al reabrir. No está documentada ni limitada. |
| D-20 | `ProxySeguridadComunidad.ts:25-29` (`fresco()` relee del repo) | En modo Local el Proxy "no confía en el cliente" pero **su fuente de verdad es `localStorage`, controlado por el cliente**: editando `rol: 'admin'` en DevTools se saltea todo. Es aceptable como demo, no como "seguridad". |
| D-21 | `domain/events/MotorEventosComunidad.ts` (todo) vs. migración 0002 `trg_notif_*` | Existen **dos implementaciones paralelas del mismo comportamiento** (Observer en memoria y triggers SQL). Sin una nota que diga que son equivalentes por diseño, parece duplicación accidental. |

**D. Documentación desactualizada (`docs/arquitectura-patrones.md`)**

| ID | Línea | Dice | Realidad |
|---|---|---|---|
| D-22 ✅ | 12, 41-72 | `PostComun`, `CreadorPostComun`, `CreadorEncuentroPresencial`, `PropuestaEncuentroPresencial`, jerarquía `Publicacion` abstracta | **RESUELTO (2026-12-01):** referencias eliminadas y UML corregido. *Original:* **No existen** (grep: 0 ocurrencias fuera de `container.ts`/doc). Las fábricas reales son `CreadorEncuentro`, `CreadorSala`, `CreadorAlertaPerdido`; no hay supertipo `Publicacion`. El feed genérico además está en la lista negra del `CLAUDE.md`. |
| D-23 ✅ | 19, 133 | **RESUELTO (2026-12-01)** — la doc apunta a `src/store.ts` + `src/StoreProvider.tsx`. *Original:* `store/useHubStore.ts`, `src/store.tsx` | Son `src/store.ts` + `src/StoreProvider.tsx`. |
| D-24 ✅ | (ausente) | — | **RESUELTO (2026-12-01)** — la doc incluye §2 «Ports & Adapters» y §3 «Modo Local vs. Modo Supabase». *Original:* No documenta `IServicioAlertas/Encuentros/Chat/Notificaciones/Soporte/Descubrir/Auth`, ni los 6 `Servicio*Supabase`, ni los 5 `Servicio*Local`, ni `ServicioComunidad` (Facade), ni `SupabaseStorageMediaAdapter`. Es **la mitad del dominio actual**. |
| D-25 ✅ | 17 | OAuth "hoy simulado" | **RESUELTO (2026-12-01)** — la doc aclara que el simulado es solo modo Local y el real va por `IServicioAuth`. *Original:* Solo en modo Local; en producción es real vía Supabase Auth. |
| D-26 ✅ | 16 | Strategy: 5 filtros | **RESUELTO (2026-12-01):** la doc lista los 6 filtros (incluye `FiltroNoVistos`) y aclara que la composición sigue la idea de *Specification*. *Original:* Existe además `FiltroNoVistos`; `FiltroVisibilidadFeed` contiene lógica propia (no solo delega) — esto último es una observación de diseño del código, no de la doc. |

---

## 2. Análisis técnico profundo patrón por patrón

### 2.1 Singleton — `persistence/LocalStorageGateway.ts`

**Dónde vive y cómo opera.** `LocalStorageGateway.ts:7-41`. Constructor privado + `obtenerInstancia()`. Lo consume `container.ts:57` y se inyecta a `RepositorioDB` (`container.ts:58`).

```ts
export class LocalStorageGateway implements IGatewayPersistencia {
  private static instancia: LocalStorageGateway | null = null
  private constructor() {}
  static obtenerInstancia(): LocalStorageGateway {
    if (!LocalStorageGateway.instancia) LocalStorageGateway.instancia = new LocalStorageGateway()
    return LocalStorageGateway.instancia
  }
  leer<T>(clave: string): T | null { /* try { JSON.parse(localStorage.getItem) } catch { return null } */ }
```

**Problema que resuelve / deuda sin él.** Centraliza el acceso a `localStorage` y absorbe errores (cuota llena, modo privado, JSON corrupto — líneas 21-23, 29-31). Sin él, `localStorage` se llamaría desde N lugares con `try/catch` repetidos.

**Evaluación de optimalidad.** Estructura GoF estricta y correcta. Pero:
1. La instancia no tiene estado: es un objeto sin campos. Un **módulo ES con tres funciones** (o un `const gateway = {…}`) da la misma garantía de instancia única, sin el ceremonial `private constructor` + `static`.
2. Es **doble singleton**: `container.ts:86` ya exporta un `servicios` único; el Gateway hereda esa unicidad por construcción.
3. El valor real (aislar el storage) lo da la **interfaz** `IGatewayPersistencia`, no el Singleton. De hecho, `RepositorioDB` lo recibe por DI, así que los tests pueden pasar un fake — es la DI la que hace testeable, no el Singleton (el `static instancia` sin `reset()` es de hecho un estorbo).
4. Promete lo que no cumple (D-18) y tiene un bypass (D-05).

**Acción: Refactorizar (poco).** Mantener la clase por requisito académico, pero (a) corregir el comentario de `LocalStorageGateway.ts:3-6` y la doc; (b) reemplazar `localStorage.clear()` de `StoreProvider.tsx:259` por `gateway.borrar(CLAVE_DB)` + `gateway.borrar(CLAVE_SESION)`; (c) agregar nota explícita "equivalente a un módulo ES; se mantiene para garantizar instancia única y cumplir el patrón".

---

### 2.2 Factory Method — `publications/CreadorPublicacion.ts`

**Dónde vive y cómo opera.** `CreadorPublicacion.ts:13-22` (creador abstracto con *template method*), concretos `CreadorEncuentro` (40), `CreadorSala` (64), `CreadorAlertaPerdido` (81). Invocados desde `ServicioPublicaciones.ts:33,45,83` y `ServicioChat.ts:30`.

```ts
export abstract class CreadorPublicacion<P, D> {
  protected abstract crearPublicacion(datos: D, autor: User): P
  protected abstract textoEvaluable(datos: D): string
  procesarYPublicar(datos: D, autor: User, filtro: IFiltroLenguaje): ResultadoCreacion<P> {
    const r = filtro.evaluar(this.textoEvaluable(datos))
    if (!r.permitido) return { ok: false, filtro: r }
    return { ok: true, publicacion: this.crearPublicacion(datos, autor) }
  }
}
```

**Qué resuelve.** Evita un `switch (tipo)` que sepa armar `Virtual`, `Presencial`, `Sala` y `AlertaTherianPerdido` con sus campos opcionales (`extras()`, línea 32), reglas de privacidad (`esPrivado`, línea 30) y moderación previa. La deuda sin él: un `crearAlgo(tipo, datos)` con if/else creciente que mezcla moderación + construcción + reglas de privado.

**Evaluación de optimalidad.** Es una **variante híbrida: Factory Method + Template Method** (`procesarYPublicar` es el *template*; `crearPublicacion` el *factory method*). Correcta, pero con matices:
1. **No hay jerarquía de producto**: `P` es un genérico libre; el UML del doc (`Publicacion` abstracta con `validar()`) no existe. La "fábrica" no devuelve un supertipo común.
2. `CreadorSala` crea una `Sala`, que no es una "publicación": el nombre de la clase base engaña.
3. **Impureza:** `nuevoId()` con `Math.random` (línea 8) y `Date.now()` (línea 25) dentro de la fábrica → no determinista, difícil de testear. Mismo `nuevoId` duplicado en `ServicioChat.ts:8`, `ServicioPublicaciones.ts:8`, `MotorEventosComunidad.ts:34`, `PerfilTherianBuilder.ts:7` (5 copias).
4. `CreadorEncuentro` usa un `if (d.tipo === 'virtual')` interno (línea 43): **el discriminante vive dentro de la fábrica**, o sea, parte del `switch` que el patrón debía evitar. Lo más limpio serían `CreadorVirtual` y `CreadorPresencial`.
5. **Modo Supabase: inactivo** (RPC `crear_*`).

**Acción: Refactorizar.** (a) Separar `CreadorEncuentro` en `CreadorEncuentroVirtual` / `CreadorEncuentroPresencial` (alinea con el doc y elimina el `if`); (b) inyectar `IdGenerator` y `Reloj` (ver §4, DI); (c) renombrar a `CreadorContenido` o documentar que `Sala` entra por analogía; (d) eliminar del doc `PostComun`.

---

### 2.3 Builder — `profiles/PerfilTherianBuilder.ts`

**Dónde vive y cómo opera.** `PerfilTherianBuilder.ts:10-99`. Constructor privado, `nuevo()` / `desde(usuario)`, métodos fluidos inmutables (`datosBasicos`, `rasgos`, `alcance`, `exclusiones`, `preferencias`, `guardarTherian`, `activar`, `patita`) y `build()` con validación.

```ts
build(): User {
  const u = this.u
  if (!u.nombre) throw new ErrorPerfil('Poné tu nombre.')
  if (!Number.isInteger(u.edad) || u.edad < 13 || u.edad > 99) throw new ErrorPerfil('Ingresá una edad válida (13 a 99).')
  if (u.patita && u.edad < 18) throw new ErrorPerfil('Tenés que ser mayor de 18 años para usar el modo Patita.')
  if (u.esTherian && u.therians.length === 0) throw new ErrorPerfil('Elegí al menos una especie.')
  for (const t of u.therians) { /* nombre, edad 13-99, ≥1 especie */ }
  return u
}
```

**Qué resuelve.** Construcción paso a paso de un agregado con muchas partes opcionales (multi-therian, multi-especie, exclusiones/preferencias mutuamente excluyentes — líneas 52-60) y validación única al final. Sin él, `AuthScreen` y `Perfil` armarían `User` con spreads y validaciones dispersas.

**Evaluación de optimalidad.** Es el patrón **mejor justificado** del proyecto, con tres matices:
1. **Uso mixto:** en `AuthScreen.tsx:374-381` es un Builder auténtico (construcción en pasos). En `Perfil.tsx:151,250,274,311,314` es un "copiar-con-cambios + validar" (D-17): ahí una función `validarUsuario(u): Resultado` bastaría.
2. **Inconsistencia de errores:** `build()` **lanza** `ErrorPerfil`, mientras todo el dominio devuelve `Resultado<T>` (`tipos.ts:4`). Las pantallas necesitan `try/catch` + `instanceof` (`AuthScreen.tsx:388`, `Perfil.tsx:276`).
3. **Credenciales en el dominio:** `datosBasicos` recibe `pass` y lo guarda en `User.pass` (línea 33). En modo Supabase se envía a `auth.signUp` (`ServicioAuthSupabase.ts:55`) y luego se descarta (`pass: ''`, línea 309), pero el modelo de dominio sigue modelando una contraseña en claro; en modo Local se persiste en `localStorage` (`data.ts:247`, `StoreProvider.tsx:147`).
4. **Activo en Supabase pero duplicado:** el servidor revalida edad y Patita (`edad_de`, `activar_patita`), por lo que la validación cliente es UX, no seguridad.

**Acción: Refactorizar.** (a) Agregar `buildResultado(): Resultado<User>` y que `build()` sea un wrapper; (b) extraer las reglas a `validarUsuario(u): string[]` reutilizable (el Builder la llama); (c) sacar `pass` del Builder (pasarla solo a `IServicioAuth.registrar` como parámetro aparte); (d) en `Perfil.tsx:314` usar `validarUsuario`/`updateMe` sin construir.

---

### 2.4 Observer — `events/MotorEventosComunidad.ts`

**Dónde vive y cómo opera.** `MotorEventosComunidad.ts:22-32` (sujeto), `ISuscriptorComunidad` (17-19), suscriptores `SuscriptorNotificaciones` (39), `SuscriptorBadgeTherianfobico` (92), `SuscriptorAuditoriaAdmin` (109). Cableado en `container.ts:61-64`. Emisores: `ServicioModeracion.ts:28,33,40,53`, `ServicioChat.ts:34,73,94,108`, `ServicioPublicaciones.ts:38,51,77,108`.

```ts
export class MotorEventosComunidad {
  private readonly suscriptores: ISuscriptorComunidad[] = []
  suscribir(s: ISuscriptorComunidad): void { this.suscriptores.push(s) }
  emitir(evento: EventoComunidad): void { this.suscriptores.forEach((s) => s.alRecibirEvento(evento)) }
}
```

**Qué resuelve.** Desacopla "ocurrió X" de "qué pasa por X": un insulto detectado produce notificación al autor, notificación a admins, cartel público y auditoría **sin que `ServicioModeracion` conozca a ninguno** (`ServicioModeracion.ts:28`). Sin él, `ServicioModeracion.reportar` llamaría a 3 servicios y cada nuevo efecto lo modificaría (violación de OCP/SRP).

**Evaluación de optimalidad.** Correcto y bien tipado (unión discriminada `EventoComunidad`, líneas 4-15). Matices:
1. **`SuscriptorNotificaciones.alRecibirEvento` es un `switch` de 10 casos** (líneas 52-87): agregar un evento obliga a editar la clase → cumple Observer pero **viola OCP dentro del suscriptor**.
2. **Dos de tres suscriptores reaccionan a un solo evento** (`insulto-detectado`): están sobre-segmentados pero correctamente aislados; razonable.
3. Sin `desuscribir`, sin manejo de excepción por suscriptor (un fallo corta el resto del `forEach`), síncrono. Para este alcance es aceptable.
4. **Modo Supabase: inactivo.** Las mismas reacciones las implementan triggers PostgreSQL (`trg_notif_encuentro/sala/rsvp/comentario/reporte/mensaje`) y `_moderar`. Es decir, **el Observer fue "promovido" a la base de datos**, y el Observer en memoria quedó como emulación para el modo Local.
5. Existe además **otro Observer no documentado y activo**: `suscribir(alCambiar)` de cada `IServicio*` (Realtime) consumido en `StoreProvider.tsx:118-123,132`. Es publish/subscribe real, vigente en producción, y la doc no lo menciona.

**Acción: Mantener con documentación.** Declarar explícitamente: *"el Observer local emula en memoria los triggers de PostgreSQL; en producción la suscripción es Supabase Realtime"*. Opcional: reemplazar el `switch` por un `Record<tipo, (e) => void>` (mapa de manejadores).

---

### 2.5 Dependency Injection — `container.ts`

**Dónde vive y cómo opera.** `container.ts:55-84` (`EnsambladorApp.armarServicios()`), instancia única `container.ts:86`. Todos los servicios reciben dependencias por constructor (`ServicioChat.ts:17`, `ServicioModeracion.ts:13`, `ServicioPublicaciones.ts:19`, `ProxySeguridadComunidad.ts:19`, `RepositorioDB.ts:14`, `AdaptadorFiltroPersistente.ts:13`).

```ts
const moderacion = new ServicioModeracion(repo, filtro, repo, motor)
const chat = new ServicioChat(repo, motor, moderacion, new CreadorSala(), filtro)
const publicaciones = new ServicioPublicaciones(repo, motor, filtro, moderacion, chat, new CreadorEncuentro(), new CreadorAlertaPerdido())
const real = new ServicioComunidad(repo, publicaciones, chat, moderacion)
const comunidad = new ProxySeguridadComunidad(real, repo)
const alertas = modoSupabase ? new ServicioAlertasSupabase() : new ServicioAlertasLocal(comunidad)
```

**Qué resuelve.** Único *composition root* (cumple "solo acá se hace `new`" en el dominio) y permite cambiar Local↔Supabase por una condición en un solo archivo — **el verdadero valor de la migración a Supabase se apoya en este patrón**. Es, de hecho, el patrón que más rinde.

**Evaluación de optimalidad.** Bien aplicado con matices graves:
1. **Se inyectan clases concretas, no interfaces** (D-09), contra lo que dice el doc (línea 15).
2. **Service Locator en la UI** (D-01): `store.ts:83`.
3. **Dependencias ocultas** en los 6 adaptadores Supabase (D-08).
4. **Falta Null Object** (`auth: … | null`, D-03).
5. **Construcción incondicional del grafo local** (D-06).
6. **Impurezas sin inyectar:** `Math.random`, `Date.now`, `new Date()` en dominio (5 `nuevoId`; `CreadorPublicacion.ts:25`, `ServicioModeracion.ts:51`, `ServicioPublicaciones.ts:106`).
7. `ServicioChat.simularRespuesta` (`ServicioChat.ts:72-77`) usa `setTimeout` y `RESPUESTAS` fijas: una dependencia temporal y de "bot" cableada.

**Acción: Refactorizar.** (a) Extraer `crearGrafoLocal()` y `crearGrafoSupabase()` en el ensamblador (un `if` en vez de 7 ternarios y sin construir lo que no se usa); (b) inyectar `obtenerSupabase` como `() => SupabaseClient` en los adaptadores; (c) crear `ServicioAuthLocal` (Null Object); (d) mover los puertos a `domain/ports/`; (e) inyectar `IdGenerator`/`Reloj`; (f) reemplazar el export global `comunidad, mapa, media, oauth` por un `ServiciosContext` de React.

---

### 2.6 Strategy — `discover/EstrategiasFiltrado.ts`

**Dónde vive y cómo opera.** `EstrategiasFiltrado.ts:10-69`. Interfaz `EstrategiaFiltro<T>`, 6 implementaciones, `aplicarFiltros` y fábrica `filtrosDescubrir(me)` (línea 62). Consumido en `Descubrir.tsx:23`, `Inicio.tsx:29`, `Social.tsx:53`.

```ts
export interface EstrategiaFiltro<T> { aplica(item: T, ctx: ContextoFiltro): boolean }
export function aplicarFiltros<T>(items: T[], filtros: EstrategiaFiltro<T>[], ctx: ContextoFiltro): T[] {
  return items.filter((i) => filtros.every((f) => f.aplica(i, ctx)))
}
export function filtrosDescubrir(me: User): EstrategiaFiltro<Perfil>[] {
  return [new FiltroNoVistos(), new FiltroModoPatita(), new FiltroExclusionEspecies(),
    me.alcance === 'zona' ? new FiltroRegionalKm() : new FiltroGlobal()]
}
```

**Qué resuelve.** Composición de reglas de visibilidad sin `if` anidados en pantallas. Sin él, `Descubrir.tsx` tendría `if (alcance === 'zona') … && !excluidas… && privado === …` inline.

**Evaluación de optimalidad.** Lo que el código implementa es, en rigor, el patrón **Specification** (predicados componibles con `every`), no Strategy clásico: solo el par `FiltroRegionalKm`/`FiltroGlobal` es una *selección de algoritmo en runtime* (Strategy auténtico); los otros se aplican siempre. Matices:
1. Son clases de **un método sin estado** (salvo `FiltroVisibilidadFeed`, que encapsula una instancia de otra): en TypeScript, `type Filtro<T> = (item, ctx) => boolean` hace lo mismo con la mitad de código.
2. `FiltroVisibilidadFeed.aplica` (líneas 51-54) mezcla regla de rol (No-Therian no ve encuentros) y delega a Patita: es una regla de negocio no reutilizable por el Proxy ni por SQL, aunque la misma existe en `_notificacion_visible` (SQL) y en `visibilidad.ts`.
3. **Duplicación con el servidor en modo Supabase:** `perfiles_descubrir` ya filtra en la base; el cliente vuelve a filtrar `perfilesRemotos` (`Descubrir.tsx:23`). No es dañino (defensa en profundidad de UX) pero es lógica duplicada.
4. Es el patrón que **sigue vivo en ambos modos**.

**Acción: Mantener, con matiz.** Mantener la interfaz y la composición (es lo que hace coherente `Inicio/Descubrir/Social`); documentarlo como "Strategy + Specification"; centralizar `esPatitaActiva(u)` y pasarla en `ContextoFiltro` (ver §5).

---

### 2.7 Adapter — `adapters/*` y `supabase/Servicio*Supabase.ts`

**Dónde vive y cómo opera.** Cuatro adaptadores documentados + los reales no documentados:

| Pieza | Archivo | ¿Es un Adapter GoF? |
|---|---|---|
| `AdaptadorFiltroPersistente` | `AdaptadorFiltroPersistente.ts:10-25` | **No exactamente.** Implementa el algoritmo de filtrado (normaliza + `find`). Adapta `IRepositorioDiccionario` (interfaz propia, no incompatible) a `IFiltroLenguaje`: es una **implementación** de `IFiltroLenguaje` con un repositorio inyectado. |
| `AdaptadorMapaOSM` | `AdaptadorMapaOSM.ts:5-21` | **Parcial.** Traduce ciudad → URL de OSM. El *adaptee* no es una API con interfaz incompatible, sino un formato de URL: es un *builder de URLs*. |
| `LocalCanvasMediaAdapter` / `SupabaseStorageMediaAdapter` | `adapters/` | **Sí** (adaptan `<canvas>` y Storage de Supabase al contrato `IMediaUploadAdapter`). Elegido por `container.ts:82`. |
| `OAuthProviderAdapter` | `OAuthProviderAdapter.ts:30-41` | **Simulador, no adaptador.** No adapta nada: `setTimeout` + cuenta demo. **Eludido en producción** (D-02). |
| `Servicio*Supabase` (6) | `domain/supabase/` | **Sí, los Adapters más importantes del proyecto** (adaptan `supabase-js` a `IServicio*`). **No están documentados.** |

```ts
export class AdaptadorFiltroPersistente implements IFiltroLenguaje {
  evaluar(texto: string): ResultadoFiltro {
    const t = ` ${normalizar(texto)} `
    const palabra = this.repoPalabras.palabras().map(normalizar).find((p) => p.length > 0 && t.includes(` ${p} `))
    return palabra ? { permitido: false, palabra } : { permitido: true }
  }
}
```

**Qué resuelve.** Aísla el dominio de proveedores externos (Storage, mapas, OAuth, backend). Sin Adapter, el dominio importaría `supabase-js`, `canvas` y formatos de OSM → violación de DIP.

**Evaluación de optimalidad.** **Desviado.** El patrón está presente, pero el inventario documentado no coincide con el real: dos de los cuatro adaptadores declarados no lo son estrictamente, uno está muerto en prod y los reales no figuran. `_palabra_ofensiva` (SQL) reemplaza a `AdaptadorFiltroPersistente` en modo Supabase.

**Acción: Refactorizar (documentación + 1 pieza).**
- Re-documentar el Adapter como `IServicio*` ⇄ `Servicio*Supabase`, `IMediaUploadAdapter` ⇄ {Local, Supabase}.
- Renombrar `AdaptadorFiltroPersistente` → `FiltroLenguajePersistente` (o justificar su rol como Adapter de `IRepositorioDiccionario`).
- Convertir `OAuthProviderAdapter` en `ProveedorOAuthLocal` detrás de `IOAuthProviderAdapter`, y crear `ProveedorOAuthSupabase`; así `AuthScreen.tsx:210` queda sin rama (D-02).

---

### 2.8 Proxy — `security/ProxySeguridadComunidad.ts`

**Dónde vive y cómo opera.** `ProxySeguridadComunidad.ts:15-89`. Implementa `IServicioComunidad` (19 métodos), envuelve a `ServicioComunidad` (`container.ts:69-71`) y antepone reglas.

```ts
crearSala(u: User, d: DatosSala): Resultado<string> {
  const x = this.fresco(u)
  return x.esTherian ? this.real.crearSala(x, d) : fallo(SOLO_THERIANS_SALAS)
}
activarPatita(u: User, activo: boolean): Resultado {
  const x = this.fresco(u)
  if (activo && x.edad < 18) return fallo('Bloqueado: tenés que ser mayor de 18 años para usar el modo Patita.')
  return this.real.activarPatita(x, activo)
}
quitarEtiquetaTherianfobico(admin: User, id: string): Resultado {
  const x = this.fresco(admin)
  return x.rol === 'admin' ? this.real.quitarEtiquetaTherianfobico(x, id) : fallo(SOLO_ADMIN)
}
```

**Qué resuelve.** Un **Protection Proxy** de manual: mismo contrato que el sujeto real, intercepta antes de delegar, y mantiene al `ServicioComunidad` libre de lógica de autorización. Sin él, cada método del servicio llevaría `if (rol…)`, `if (esTherian…)`, `if (edad…)` (SRP roto).

**Evaluación de optimalidad.** Estructuralmente fiel al patrón. Funcionalmente, **desviado**:
1. **Modo Supabase:** `container.ts:72-77` no pasa por él; `store/StoreProvider` llama directo a `IServicio*` remotos. Solo `permisos()` se usa como pista de UI.
2. **Interfaz gorda (ISP):** `IServicioComunidad` mezcla alertas, chat, moderación, Patita y notificaciones (19 métodos); el Proxy delega a mano 11 métodos sin barrera alguna (líneas 52, 82-88).
3. **Reglas repartidas** entre Proxy y servicios (D-14).
4. **Fuente de verdad manipulable** (D-20): en Local, "seguridad" cliente = ilusoria.
5. `ServicioComunidad.permisos()` devuelve todo `true` (línea 22): el sujeto real "miente"; solo el Proxy tiene sentido. Aceptable, pero extraño.
6. Capa excesiva en Local: `Servicio*Local → Proxy → ServicioComunidad (Facade) → ServicioPublicaciones/Chat/Moderacion → Creador → Repo`, 6 saltos para un RSVP.

**Acción: Refactorizar / redefinir rol** (ver §3.c).

---

## 3. Prueba de fuego: justificación de Strategy, Adapter y Proxy frente a los 5 del semestre

### 3.a Strategy

**a) ¿Por qué ninguno de los 5 base lo resuelve limpiamente?**
- **Observer**: notifica *después* de un hecho; no selecciona ni compone algoritmos de decisión, y sus suscriptores no devuelven un veredicto (`alRecibirEvento(): void`). No puede responder "¿este perfil se muestra?".
- **Factory Method**: puede *fabricar* el filtro correcto (de hecho `filtrosDescubrir` actúa como fábrica), pero no define el contrato común intercambiable ni la composición en tiempo de ejecución. Forzarlo produciría `crearFiltro(tipo)` + `switch`.
- **Builder**: arma un objeto complejo; no ejecuta comportamiento intercambiable.
- **Singleton**: ninguna relación; de hecho un filtro Singleton rompería la parametrización por usuario.
- **DI**: *inyecta* una dependencia, pero **necesita** una abstracción que inyectar; esa abstracción es la `EstrategiaFiltro`. DI y Strategy son complementarios, no sustitutos.
- **Sin patrón** se obtendría `Descubrir.tsx` con `if (me.alcance === 'zona') … if (me.excluidas…) … if (privado…)`: violación de **OCP** (agregar un filtro obliga a editar la pantalla) y de **SRP** (la vista decidiría reglas de negocio).

**b) Honestidad crítica.**
- **Sí se justifica el *concepto*** (componer reglas intercambiables) y **sigue activo en producción**, a diferencia de Observer/Factory/Proxy. Es el único de los tres extra que no perdió sentido con Supabase.
- **Pero la implementación con clases es ceremonial**: 6 clases de un método sin estado equivalen a 6 funciones puras `(item, ctx) => boolean`. En TypeScript, la versión funcional es más idiomática y igual de extensible.
- **Etiqueta:** lo implementado es más **Specification** que Strategy; solo `Regional/Global` es Strategy puro.
- **Recomendación: Mantener** (redefinir en la defensa como "Strategy + composición de especificaciones") **o** convertir a funciones puras si querés minimizar código. No sustituir por un patrón del semestre.

### 3.b Adapter

**a) ¿Por qué ninguno de los 5 base lo resuelve limpiamente?**
- **DI** permite *sustituir* implementaciones, pero **no traduce** interfaces incompatibles: `supabase-js` devuelve `{data, error}` y filas SQL; el dominio espera `Resultado<T>` y `Sala[]`. Alguien debe hacer esa traducción (`aSala`, `FilaSala`, `describirError` en `ServicioChatSupabase.ts:32-57`). Ese alguien es el Adapter.
- **Factory Method** construye objetos, no convierte protocolos; **Builder** ensambla, no adapta; **Observer** propaga eventos; **Singleton** solo garantiza unicidad.
- **Sin Adapter** las pantallas (o el Provider) manejarían filas SQL y errores de PostgREST → violación de **DIP**, acoplamiento directo a Supabase, imposibilidad de volver al modo Local. De hecho el proyecto ya demostró que sin esta capa no podría tener los dos modos.

**b) Honestidad crítica.**
- **El patrón es indispensable, pero tu inventario documentado es el equivocado.** De los 4 adaptadores listados: `AdaptadorFiltroPersistente` es una implementación de interfaz (no un adaptador estricto); `AdaptadorMapaOSM` es un constructor de URLs; `OAuthProviderAdapter` es un simulador eludido en producción; solo `IMediaUploadAdapter` es un Adapter limpio.
- **Los Adapters genuinos y críticos son los `Servicio*Supabase`**, hoy invisibles en la documentación. En una defensa, esa es la evidencia fuerte; la actual es débil y atacable.
- **Recomendación: Mantener el patrón, redefinir el inventario** (§2.7). No sustituir.

### 3.c Proxy

**a) ¿Por qué ninguno de los 5 base lo resuelve limpiamente?**
- **Observer**: sus suscriptores se ejecutan *después* y no pueden vetar la operación (retornan `void`; ver `MotorEventosComunidad.ts:18`). Un "Observer que bloquea" es un antipatrón (efectos secundarios ya aplicados).
- **Factory Method**: podría negarse a crear, pero solo controla *altas*; no cubre `alternarSala`, `responderRSVP`, `activarPatita`, `quitarEtiqueta…`, `actualizarDiccionario`.
- **Builder**: su `build()` valida edad/Patita (`PerfilTherianBuilder.ts:90`) pero solo del perfil, no roles ni pertenencia a salas.
- **DI**: inyectaría "un autorizador", pero cada método del servicio tendría que llamarlo → autorización **entrelazada** en la lógica (SRP roto, olvidable). El Proxy centraliza el control **sin modificar** el servicio.
- **Singleton**: irrelevante.
- Sin Proxy, la alternativa real ya aparece en el código como fuga: `ServicioChat.ts:29,47` y `ServicioPublicaciones.ts:31,44` ya tienen `edad < 18` embebido (D-14).

**b) Honestidad crítica (el caso que pedías).**
- **En modo Supabase el Proxy NO es la defensa.** La autoridad es el servidor: RPC con `es_therian`, `es_admin`, `patita_activa`, `edad_de` (migración 0002 líneas 31-55, 306, 352, 412, 450, 509, 557, 811, 826, 845) y RLS (50 políticas). Un Proxy de frontend es, por definición, **evitable** (cualquiera llama la API con su JWT). Presentarlo como "seguridad" ante un jurado técnico es un flanco abierto.
- **En modo Local tampoco es seguridad real** (D-20): el "repositorio fresco" es `localStorage`.
- **Lo que sí aporta hoy:** (1) control de acceso *fail-fast* en cliente (evita un round-trip y da mensajes claros), (2) única barrera del modo demo/offline, (3) demostración didáctica del patrón.
- **Opciones:**
  1. **Mantener + redefinir rol (recomendado):** "Proxy de protección de capa de aplicación; la autoridad es RLS/RPC". Y **moverlo al nivel de los puertos**: `ProxyServicioEncuentros implements IServicioEncuentros` envolviendo tanto `…Local` como `…Supabase` (mismo patrón, activo en ambos modos). Esto lo hace coherente y deja de ser código de un solo modo.
  2. **Sustituir por función pura:** `permisosDe(u): Permisos` + chequeos en las acciones. Más simple, pierde el patrón.
  3. **Sustituir por Observer/DI:** **no recomendado** (ver a).
- **Veredicto:** conviene **mantenerlo y redefinir su rol** (opción 1). La opción 2 es el plan B si se prioriza simplicidad sobre el patrón.

---

## 4. Auditoría crítica de los 5 patrones del semestre

| Patrón | Hallazgo | ¿Subutilizado / mal implementado / absorbe más? |
|---|---|---|
| **Singleton** | Equivalente a un módulo ES (§2.1). El Singleton **no aporta** testabilidad ni unicidad que el módulo no dé; la unicidad ya la garantiza `servicios` (`container.ts:86`). Tiene un bypass (D-05) y un comentario falso (D-18). | **Sobre-ingeniería leve.** No debe absorber nada. Si se quiere minimalismo: `export const gateway: IGatewayPersistencia = {…}`. Para la defensa, conservarlo con la salvedad explícita. |
| **Factory Method** | Híbrido con Template Method. Falta jerarquía de producto; `if (d.tipo…)` dentro de la fábrica (`CreadorPublicacion.ts:43`); impureza (`Math.random`, `Date.now`); inactivo en producción. | **Subutilizado:** podría fabricar también `Notificacion` (hoy `SuscriptorNotificaciones.agregar`, líneas 46-49, construye a mano) y los mensajes iniciales. **Mal implementado:** el discriminante interno. |
| **Builder** | Bueno para registro multi-paso; usado como "copy-with" en Perfil (D-17); lanza excepciones en un dominio que usa `Resultado`; arrastra `pass`. **Builder vs validación funcional:** para cambios de un campo, una función `validarUsuario` es más simple y suficiente. | **Parcialmente sobre-usado** (en Perfil) y **subexplotado en el flujo remoto** (`ServicioAuthSupabase` arma `User` a mano en línea 309-320 sin pasar por el Builder: dos caminos de construcción de `User`). |
| **Observer** | Correcto y limpio en Local; **reemplazado** por triggers+Realtime en producción. El `switch` de 10 casos en `SuscriptorNotificaciones` viola OCP. **Observer en memoria vs. Realtime:** son equivalentes conceptuales en capas distintas. Hay un **segundo Observer vivo** (`suscribir` de los servicios) no documentado. | **Subutilizado como concepto unificador:** podría ser el contrato único (`IBusEventos`) con dos implementaciones (en memoria / Realtime), en vez de dos mecanismos sin relación. **Absorbería** la responsabilidad de `tras()` (D-16): refrescar recursos ante cambios en vez de relee-todo manual. |
| **Dependency Injection** | Es el patrón con **mayor retorno**: habilita los dos modos. Pero inyecta concretos (D-09), usa Service Locator en UI (D-01), oculta el cliente Supabase (D-08), no inyecta reloj/ids (§2.5). | **Subutilizado: es el que más margen tiene.** Puede absorber: selección de modo (sacar los 12 `if (auth)` y D-02), `IdGenerator`/`Reloj`, el cliente Supabase, y el `ServiciosContext` de React. |

---

## 5. Plan de refactorización priorizado

Prioridades: **P0** = defensa del proyecto / afirmaciones falsas; **P1** = coherencia técnica; **P2** = limpieza.

| Prioridad | Archivo / línea | Desvío | Corrección técnica sugerida |
|---|---|---|---|
| ✅ **P0** (hecho) | `docs/arquitectura-patrones.md` 11-19, 41-72, 133; `LocalStorageGateway.ts:3-6` | D-18, D-22, D-23, D-24, D-25, D-26: la documentación afirma cosas inexistentes (`PostComun`, `useHubStore`, "puente a Supabase") y omite los puertos/adaptadores reales. | Reescribir §1-§3 con: matriz *Local vs Supabase*; sección "Ports & Adapters" (`IServicio*` ⇄ `Servicio*Local/Supabase`); declarar `Observer local = emulación de triggers SQL`; corregir nombres de archivos; quitar `PostComun`. |
| **P0** | `ProxySeguridadComunidad.ts` (rol) + `container.ts:72-80` | D-20 / §3.c: Proxy fuera del camino de escritura en producción; presentado como "seguridad". | Redefinir rol en doc ("barrera de aplicación; autoridad = RLS/RPC") y/o crear `ProxyServicio*` sobre los puertos `IServicio*` para que sea activo en ambos modos. |
| **P0** | `AuthScreen.tsx:210`; `OAuthProviderAdapter.ts`; `container.ts:82` | D-02, D-07: la UI elige backend y el adapter OAuth es código muerto en prod. | Crear `ProveedorOAuthSupabase` y `ProveedorOAuthLocal` tras `IOAuthProviderAdapter`; `container` elige; `AuthScreen` llama siempre `oauth.autenticar(id)`. |
| **P1** | `StoreProvider.tsx:99,114,130,145,157,169,185,215,225,229,238,250`; `container.ts:48,80` | D-03: 12 ramas por modo (falta Null Object). | `ServicioAuthLocal implements IServicioAuth`; tipo `auth: IServicioAuth` (no nullable). Mover la lógica local de `login/registrar/cambiarClave` a esa clase. |
| ✅ **P1** (hecho) | `StoreProvider.tsx:32`, `Cabecera.tsx:15`, `Inicio.tsx:25`, `Descubrir.tsx:21`, `Social.tsx:53,122`, `Perfil.tsx:133`, `CrearSalaGrupo.tsx:31-32`, `events/visibilidad.ts:9`, `ProxySeguridadComunidad.ts:33` | D-13: regla REQ-11 duplicada ≥ 10 veces (con una variante divergente en el Proxy). | `domain/profiles/modoPatita.ts`: `export const esPatitaActiva = (u: User) => u.patita && u.edad >= 18`; reemplazar todas las copias; pasar el valor a `ContextoFiltro`. |
| **P1** | `ServicioChat.ts:29,47`; `ServicioPublicaciones.ts:31,44` | D-14: barrera +18 repartida entre servicios y Proxy. | Mover los chequeos `edad < 18` al Proxy; dejar el servicio "sin barreras" como declara `ServicioComunidad.ts:8`. |
| **P1** | `container.ts:57-84` | D-06: grafo local construido siempre; 7 ternarios. | `crearGrafoLocal()` / `crearGrafoSupabase()`; un único `if (modoSupabase)`; el modo Supabase no instancia `motor`, `moderacion`, `chat`, etc. |
| **P1** | `domain/supabase/*.ts:2-3`; `SupabaseStorageMediaAdapter.ts:1` | D-08: `obtenerSupabase()` oculto. | Constructor `(cliente: () => SupabaseClient)`; `container` inyecta. Habilita tests con fake. |
| **P1** | `store.ts:83`; `Social.tsx:6`; `CrearSalaGrupo.tsx:6`; `MapaOSM.tsx:2`; `SubidaImagen.tsx:4`; `AuthScreen.tsx:8` | D-01: Service Locator. | `ServiciosContext` + hook `useServicios()`; eliminar `export const { comunidad, mapa, media, oauth }`. |
| **P1** | `domain/supabase/contratos.ts` (+ imports en `services/*Local.ts:2`) | D-12: puertos dentro de la carpeta del adaptador. | Mover a `domain/ports/` (`IServicioAlertas.ts`, …); `supabase/` queda solo con implementaciones. |
| **P1** | `ServicioPublicaciones.ts:19`, `ServicioChat.ts:17`, `ServicioModeracion.ts:13`, `ServicioComunidad.ts:15` | D-09: se inyectan clases concretas. | Extraer `IModeracion`, `IPublicadorEventos` (en lugar de `MotorEventosComunidad`), `ICreadorPublicacion<P,D>`; tipar constructores contra interfaces. |
| ✅ **P2** (hecho) | `StoreProvider.tsx:259` | D-05: `localStorage.clear()`. | `gateway.borrar(CLAVE_DB); gateway.borrar(CLAVE_SESION)`. |
| **P2** | `StoreProvider.tsx:42,108,240` | D-15: lista de campos duplicada ×3. | `RepositorioDB.limpiarDatosRemotos()`. |
| **P2** | `CreadorPublicacion.ts:40-61` | §2.2: `if (d.tipo…)` dentro de la fábrica. | `CreadorEncuentroVirtual` y `CreadorEncuentroPresencial`. |
| **P2** | `CreadorPublicacion.ts:8,25`; `ServicioChat.ts:8`; `ServicioPublicaciones.ts:8`; `MotorEventosComunidad.ts:34`; `PerfilTherianBuilder.ts:7`; `ServicioModeracion.ts:51` | 5 `nuevoId` duplicados; `Math.random`/`Date.now` impuros. | `IdGenerator` y `Reloj` inyectados desde `container`. |
| **P2** | `PerfilTherianBuilder.ts:31-33,86-98`; `Perfil.tsx:314` | §2.3: lanza excepciones; `pass` en el dominio; uso como copy-with. | `buildResultado(): Resultado<User>`; extraer `validarUsuario`; sacar `pass` del Builder. |
| **P2** | `MotorEventosComunidad.ts:52-87` | `switch` de 10 casos (OCP). | Mapa `Record<EventoComunidad['tipo'], Manejador>`. |
| **P2** | `AdaptadorFiltroPersistente.ts` | Mal etiquetado como Adapter. | Renombrar a `FiltroLenguajePersistente` o justificar en doc como Adapter de `IRepositorioDiccionario`. |
| **P2** | `ServicioChat.ts:1,91` | D-10: `PERFILES` mock dentro del servicio. | Inyectar `IRepositorioPerfiles` (local: mock; remoto: no necesario porque `hacer_match` va por RPC). |
| **P2** | `StoreProvider.tsx:184-187` | D-16: `tras()` relee 7 recursos + Realtime. | Con Realtime activo, refrescar solo el recurso afectado; o dejar solo `tras` en Local. |
| **P2** | `RepositorioDB.ts:35-39` en modo Supabase | D-19: se persiste en `localStorage` el estado remoto. | Decidir y documentar: no persistir `users/salas/notificaciones` remotos (modo "caché en memoria") o limitar a lo necesario. |
| **P2** | `domain/**` → `../../data` | D-11: entidades en `data.ts`. | Mover tipos a `domain/entidades/`; dejar `data.ts` con seeds y mocks (infraestructura). |

### Qué decirle al jurado (resumen defendible)

1. "Los **6 patrones activos** (Singleton, DI, Observer, Factory Method, Decorator y Adapter) están implementados y verificables; **en modo Local se ejecutan todos**."
2. "Con Supabase, **la autoridad se trasladó a la base de datos**: Factory Method y Observer tienen su equivalente en RPC, triggers y Realtime. **Los patrones que siguen activos en cliente son DI, Adapter y Decorator**, y la clave de la migración fue la combinación **DI + Adapter** sobre puertos `IServicio*`."
3. "Proxy, Strategy y Builder se retiraron como patrones: la seguridad la imponen RLS/RPC, el aislamiento de lo privado lo hacen las políticas RLS y la validación vive en `CHECK`, `edad_de()` y `activar_patita`. En el cliente quedan `ControlAccesoLocal` (guardia del modo demo), funciones puras de filtrado de preferencias y `validarUsuario`."
4. "El único extra es Adapter (aislar Supabase/Storage/mapas — los `Servicio*Supabase` son la evidencia); Decorator suma registro de tiempos y errores a la subida de imágenes sin tocar a los adaptadores."

*Nota de límites de la auditoría:* no se ejecutó la app ni `npm run build`/`tsc`, no existen tests en el repo para verificar comportamiento, y las políticas RLS se contaron (50) pero no se auditaron una por una.
