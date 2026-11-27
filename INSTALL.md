# Guía de instalación — Therian Hub

Esta guía te lleva paso a paso desde cero hasta tener el proyecto corriendo en tu computadora (Windows, macOS o Linux). No necesitás experiencia previa.

> **Resumen rápido** (si ya tenés Node.js y Git):
> ```bash
> git clone https://github.com/Sheloshiny/therian-hud.git
> cd therian-hud
> npm install
> npm run dev
> ```
> Se abre solo en <http://localhost:5173>.

---

## 1. Requisitos previos

| Herramienta | Versión mínima | Para qué sirve | Descarga |
|---|---|---|---|
| **Node.js** | 18 o superior (recomendado: la versión **LTS**) | Ejecuta el proyecto. Incluye `npm`. | <https://nodejs.org> |
| **Git** | cualquiera reciente | Descarga el código desde GitHub. | <https://git-scm.com/downloads> |

Un editor como [Visual Studio Code](https://code.visualstudio.com) es opcional pero recomendado.

### Verificar que están instalados

Abrí una terminal (PowerShell o CMD en Windows, Terminal en macOS/Linux) y ejecutá:

```bash
node -v
npm -v
git --version
```

Cada comando debe mostrar un número de versión. Si alguno dice "no se reconoce el comando" o "command not found", instalalo desde los enlaces de arriba y **cerrá y volvé a abrir la terminal**.

---

## 2. Descargar el proyecto

Elegí **una** de estas dos opciones.

### Opción A — Con Git (recomendada)

```bash
git clone https://github.com/Sheloshiny/therian-hud.git
cd therian-hud
```

### Opción B — Sin Git (descarga ZIP)

1. Entrá a <https://github.com/Sheloshiny/therian-hud>.
2. Botón verde **Code** → **Download ZIP**.
3. Descomprimí el archivo.
4. Abrí una terminal **dentro de la carpeta descomprimida** (en Windows: clic derecho dentro de la carpeta → *Abrir en Terminal*).

---

## 3. Instalar dependencias

Desde la carpeta del proyecto:

```bash
npm install
```

Tarda uno o dos minutos y crea la carpeta `node_modules/`. Es normal ver avisos (`warn`); solo importa si termina con un error (`ERR!`).

---

## 4. Ejecutar en modo desarrollo

```bash
npm run dev
```

Vite levanta el servidor y abre el navegador automáticamente en:

**<http://localhost:5173>**

Si no se abre solo, copiá esa dirección en tu navegador. Los cambios que hagas en el código se reflejan al instante. Para detener el servidor, presioná `Ctrl + C` en la terminal.

## 5. Verlo en el celular (misma red Wi-Fi)

El servidor ya está configurado para aceptar conexiones de la red local (`host: true` en `vite.config.ts`).

1. Conectá la computadora y el celular **al mismo Wi-Fi**.
2. Ejecutá `npm run dev`. La terminal muestra algo como:
   ```
   ➜  Local:   http://localhost:5173/
   ➜  Network: http://192.168.1.34:5173/
   ```
3. En el navegador del celular abrí la dirección **Network** (la IP de tu computadora, no `localhost`).

Si no carga:
- **Firewall de Windows:** cuando Node.js pregunte, permití el acceso en **redes privadas**. Si ya lo bloqueaste: *Seguridad de Windows → Firewall → Permitir una aplicación* → marcá Node.js.
- Si aparecen varias direcciones *Network*, probá cada una; la correcta suele empezar con `192.168.` o `10.`.
- Algunas redes (universidades, hoteles, Wi-Fi de invitados) aíslan los dispositivos entre sí. Usá una red doméstica o el hotspot del celular.

## 6. Instalarlo como app (PWA)

El sitio es una PWA: se puede instalar en el celular y abrir a pantalla completa.

> Los navegadores solo permiten instalar y usar el modo sin conexión en **HTTPS o `localhost`**. Por eso, para probar la instalación hay que servir la versión de producción en HTTPS (por ejemplo, desplegándola en Netlify, Vercel o GitHub Pages). Con `http://192.168.x.x` el sitio se ve y funciona, pero el navegador no ofrece "Instalar".

Para probar la versión de producción en tu red:
```bash
npm run build
npm run preview      # http://TU-IP:4173
```

Una vez desplegado en HTTPS:
- **Android (Chrome):** menú ⋮ → *Instalar aplicación*.
- **iPhone (Safari):** botón Compartir → *Agregar a pantalla de inicio*.

---

## 7. Otros comandos útiles

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en vivo. |
| `npm run build` | Genera la versión optimizada en la carpeta `dist/`. |
| `npm run preview` | Sirve la versión generada con `build` (también accesible desde la red, puerto 4173). |
| `npm run lint` | Revisa el código con ESLint. |

---

## 8. Solución de problemas

**`npm` o `node` no se reconoce como comando**
Node.js no está instalado o la terminal se abrió antes de instalarlo. Instalá Node.js y reabrí la terminal.

**Error de versión de Node / `Unsupported engine`**
Tu Node es demasiado viejo. Actualizá a la versión LTS desde <https://nodejs.org>. Con `nvm` podés usar `nvm install --lts && nvm use --lts`.

**El puerto 5173 está ocupado**
Cerrá la otra instancia de Vite, o ejecutá en otro puerto:
```bash
npm run dev -- --port 3000
```

**Falló `npm install` o hay errores raros de módulos**
Borrá lo instalado y reintentá:
```bash
# macOS / Linux / Git Bash
rm -rf node_modules
npm install
```
```powershell
# Windows PowerShell
Remove-Item -Recurse -Force node_modules
npm install
```

**En Windows: "la ejecución de scripts está deshabilitada" (PowerShell)**
Usá **CMD** o **Git Bash** en lugar de PowerShell, o ejecutá una vez, como usuario normal:
```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

**Pantalla en blanco al abrir el sitio**
Abrí la consola del navegador (`F12` → *Console*) y revisá el error. Verificá también que `npm install` terminó sin errores.

---

## 9. Tecnologías usadas

React 18 · TypeScript · Vite · Tailwind CSS · shadcn/ui · Framer Motion · React Router · vite-plugin-pwa · Zustand · React Hook Form + Zod.

No requiere base de datos, variables de entorno ni claves de API: con instalar y ejecutar alcanza.

---

## 10. Más documentación

- [`docs/requerimientos.md`](docs/requerimientos.md) — requerimientos del proyecto.
- [`docs/especificacion_sprint1.md`](docs/especificacion_sprint1.md) — especificación del Sprint 1.
- [`docs/design-system/`](docs/design-system) — sistema de diseño.
