# Therian Hub — versión LITE

Prototipo navegable **LITE, compacto y mobile-first**. Cumple los 12 requisitos del cliente y **nada más**.
Estado local + `localStorage` (clave `therianhub-lite-v1`), datos mock en español rioplatense.

## Estilo (REQ-07)
- Tokens tomados de `docs/_referencias/_referencia_figma` (neobrutalismo): fondo amarillo `#ffe600`, magenta `#da1e7c`, negro, bordes de 2px, sombras duras, **Space Grotesk**.
- Inicio/login en dos columnas basado en `docs/_referencias/_referencia_inicio`.
- Tailwind CSS v4 (`@tailwindcss/vite`). Íconos solo `lucide-react` (cero emojis). Avatares SVG locales (nada de URLs externas).
- Sin glassmorphism ni animaciones pesadas. Alto táctil mínimo 44–48 px.
- Las carpetas de referencia viven fuera de `src/` para que `tsc`/`vite build` no las compilen.

## Estructura
- Pantalla 1: Inicio + Login unificado (`src/screens/Login.tsx`), modal único "Crear cuenta nueva" (sin onboarding), 4 accesos rápidos de demo.
- App: encabezado compacto con menú `⋮` + barra de **solo 3 pestañas**: `Explorar`, `Encuentros`, `Perdidos`.

## Los 12 requisitos
1. **REQ-01** Publicar por zona (ciudad/km) o global; el filtro cambia las tarjetas de Explorar en tiempo real.
2. **REQ-02** Rasgos del perfil therian: edad, especies, vestuario, qué le gusta (editables).
3. **REQ-03** `Encuentros → Virtuales`: listar y crear (modalidad Amoroso / Manada-Amigos; actividades Ladridos, Caminatas, Dormir, Comer).
4. **REQ-04** `Encuentros → Chat`: salas 1-a-1 y de manada; botón "Proponer encuentro presencial" (lugar, fecha, hora) inserta tarjeta con confirmar asistencia.
5. **REQ-05** `Perdidos`: alerta de therian perdido (nombre, descripción, última zona, **recompensa**, estado Perdido/Encontrado), por dueño o amigos.
6. **REQ-06** Usuario con `esTherian = false` queda bloqueado en `Encuentros` con pantalla explicativa; Explorar muestra therians y no-therians diferenciados.
7. **REQ-07** Paleta de colores vivos de la referencia Figma, buen contraste.
8. **REQ-08** `⋮ → Mis Therians`: varios therians por cuenta (2 precargados en el demo), varias especies por therian, alternar activo.
9. **REQ-09** Filtro local de insultos en chat y publicaciones; bloquea el mensaje y pone el cartel rojo público `Therianfóbico` (perfil, tarjetas, chat). Solo el rol `Administrador` ve "Quitar etiqueta Therianfóbico" (`⋮ → Moderación`).
10. **REQ-10** `⋮ → Preferencias`: especies que gustan y especies excluidas (desaparecen de Explorar al instante).
11. **REQ-11** Interruptor Patita (`PawPrint`) con el texto exacto del cliente; bloqueado para menores de 18; en +18 cambia el acento y aísla el contenido privado.
12. **REQ-12** Explorar: una tarjeta por vez, botones grandes ✕ / ✓ (✓ genera match + botón al chat) y menú `⋮` arriba a la derecha (Mis Therians, Alcance, Preferencias, Patita, Cambiar rol de prueba, Cerrar sesión).

## LISTA NEGRA (prohibido agregar)
- Landing de marketing, "Quiénes somos", equipo, `/about`.
- Feed tipo Instagram, carruseles de fotos, galería `/gallery`, Super Like, notas de audio.
- Onboarding de múltiples pasos.
- Archivos o menciones de otros proyectos.

## Verificación
`npx tsc -p tsconfig.app.json --noEmit` y `npm run build` deben dar 0 errores.
