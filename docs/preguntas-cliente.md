# Preguntas cerradas — Therian Hub (mockup → prototipo funcional ideal)

> Objetivo: levantar el criterio del cliente con **preguntas cerradas** (una sola opción válida) antes de empezar a construir el prototipo funcional ideal.
> Sin preguntas abiertas: todo lo que necesitamos saber ya está en opciones cerradas.

## Bloque 1 — Prioridad general

1. ¿Con qué urgencia quiere el cliente que sigamos construyendo el prototipo funcional ideal?
   - [ ] Inmediata (esta semana)
   - [ ] Alta (próximos días)
   - [ ] Media (esta o la que viene)
   - [ ] Baja (próximos meses)

2. ¿El cliente quiere que el prototipo ideal mantenga la regla **LITE** (cumple los 12 requisitos y nada más)?
   - [ ] Sí, estrictamente
   - [ ] Sí, con ampliaciones controladas
   - [ ] No, sin límite de alcance

## Bloque 2 — Funcionalidades nuevas a agregar

Marcá con la importancia que le da al cliente a cada una (Urgente / Importante / Deseable / No es prioridad):

1. Chat: agregar más funciones como mensajes de voz, imágenes.
2. Encuentros presenciales con mapa y confirmación de asistencia.
3. Notificaciones de matches y mensajes.
4. Perfiles públicos completos con detalle y privacidad.
5. Reporte y bloqueo de usuarios desde la interfaz.
6. Interacción social (favoritos, seguir, reencuentros previos).
7. Eventos de manada con RSVP.
8. Ajustes avanzados de cuenta (cambio de correo/contraseña, borrar cuenta).
9. Variantes del modo Patita.
10. Experiencia específica para therians menores de 18.
11. La app por ser muy compacta es ideal para móvil, quieren mantenerlo así o crear una versión web más amplia como red social.

**¿Quiere agregar alguna funcionalidad que no esté en la lista?**
- [ ] Sí
- [ ] No
- [ ] No estoy seguro

## Bloque 3 — Navegación

1. ¿El cliente aprueba el patrón de navegación actual (pestañas inferiores + menú `⋮` + modales)?
   - [ ] Sí
   - [ ] No
   - [ ] Parcial

2. ¿Quiere agregar alguna pestaña nueva? (elegir una)
   - [ ] Ninguna
   - [ ] Notificaciones
   - [ ] Mensajes
   - [ ] Favoritos
   - [ ] Eventos
   - [ ] Perfil

3. ¿Quiere quitar alguna pestaña existente? (elegir una)
   - [ ] Ninguna
   - [ ] Explorar
   - [ ] Encuentros
   - [ ] Perdidos

4. ¿Agregar seccionde busqueda para los chats grupales segun la locacion? (elegir una)
   - [ ] Sí
   - [ ] No
   - [ ] Parcial

## Bloque 4 — UX

1. ¿Aprueba el flujo de match actual (**Descartar / Aceptar**)? Si no, ¿qué variante prefiere?
   - [ ] Sí, aprueba el actual
   - [ ] No, quiere otra opción
   - [ ] Opciones para elegir: Deshacer / Swipe / Ambos

2. ¿El filtro de insultos y el cartel público **Therianfóbico** están bien como están?
   - [ ] Sí
   - [ ] No

3. ¿El modo Patita cumple con lo pedido por el cliente?
   - [ ] Sí
   - [ ] No
   - [ ] Sí, con ajustes

4. ¿El feedback al bloquear un mensaje o publicación es suficiente?
   - [ ] Sí
   - [ ] No

5. ¿CImplementar sonido cuando se hace mach y cuando llegan mensajes de la app?
   - [ ] Sí
   - [ ] No

## Bloque 5 — UI / Diseño

1. ¿Aprueba la paleta y la estética neobrutalismo actual (amarillo `#ffe600`, magenta `#da1e7c`, negro, bordes de 2px, sombras duras, Space Grotesk)?
   - [ ] Sí
   - [ ] No
   - [ ] Sí, con ajustes

2. ¿Aprueba los textos en español rioplatense actuales?
   - [ ] Sí
   - [ ] No
   - [ ] Sí, con ajustes

3. ¿Quiere modo oscuro?
   - [ ] Sí
   - [ ] No
   - [ ] Más adelante

## Bloque 6 — Datos

1. ¿Cuántos perfiles mock quiere el cliente en el prototipo ideal? (elegir uno)
   - [ ] 14 (sin cambios)
   - [ ] 25
   - [ ] 50
   - [ ] 100

2. ¿Aprueba los datos mock actuales (nombres, especies, ciudades, historias)?
   - [ ] Sí
   - [ ] No

## Bloque 7 — Priorización del prototipo ideal

1. ¿Cuál es la **funcionalidad #1** del prototipo ideal?
   - [ ] Chat con bots
   - [ ] Encuentros presenciales con mapa y RSVP
   - [ ] Notificaciones
   - [ ] Perfiles detallados
   - [ ] Reportes y bloqueo
   - [ ] Interacción social
   - [ ] Eventos de manada
   - [ ] Ajustes de cuenta
   - [ ] Variantes del modo Patita
   - [ ] Experiencia para menores

2. ¿Cuál es la **funcionalidad #2**?
   - [ ] Los No Therians , solo hablan con No Therian
   - [ ] Creacion de palabras persistente para indetificar lenguaje Therian-Fobicos
   - [ ] Creacion de miro perfiles para tus Therians (Tarjetas personalizadas)
   - [ ] creacion de bloqueos de pefiles y chats grupales

3. ¿Cuál es la **funcionalidad #3**?

---

Con las respuestas del cliente armamos el plan de construcción del **prototipo funcional ideal**.

## Sección final — Del mockup al prototipo funcional real

Una vez recopiladas las respuestas de los bloques anteriores, esta sección define el **criterio de transición** del mockup actual hacia el **prototipo funcional ideal**, con datos reales y usuarios de prueba:

### 1. Definición de prototipo funcional ideal

- **Datos reales:** migración de los datos mock actuales (`src/data.ts`) a una fuente persistente (localStorage como estado inicial, y mock ampliado con las respuestas del Bloco 6: cantidad de perfiles y aprobación de historias).
- **Chat con bots:** mensajes de voz e imágenes como funciones nuevas priorizadas en el Bloco 2.
- **Encuentros presenciales:** mapa y confirmación de asistencia integrados al flujo de propuestas.

### 2. Criterios de aceptación para empezar a construir

- Se cumplen los requisitos priorizados en el **Bloque 7** (funcionalidades #1, #2 y #3 elegidas por el cliente).
- El flujo de navegación aprobado en el **Bloque 3** se mantiene como base.
- El diseño, textos y paleta aprobados en el **Bloque 5** se respetan.
- El modo Patita, el filtro de insultos y el feedback aprobados en el **Bloque 4** se mantienen.

### 3. Próxima fase — Pruebas con usuarios reales

- Levantar un **prototipo funcional en marcha** con al menos un grupo piloto de usuarios reales.
- Validar las preguntas cerradas con respuestas abiertas de los testers.
- Iterar sobre las respuestas para ajustar el prototipo funcional ideal antes de su versión final.
