import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import { VitePWA } from "vite-plugin-pwa"
import path from "path"

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/apple-touch-icon.png", "icons/icon.svg"],
      manifest: {
        name: "Therian & Furry Community Hub",
        short_name: "Therian Hub",
        description: "Tu manada te espera. Plataforma social inclusiva para comunidades therian y furry.",
        lang: "es",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        theme_color: "#0f766e",
        background_color: "#ccfbf1",
        icons: [
          { src: "icons/pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/pwa-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/pwa-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
        navigateFallback: "/index.html",
        runtimeCaching: [
          {
            // Google Fonts: hoja de estilos y archivos de fuente
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "google-fonts", expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
      // Permite probar la PWA también con `npm run dev`
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: [
      { find: "@", replacement: path.resolve(__dirname, "./src") },
      // "lucide-react" + alias `Paw` (ver src/lib/lucide-compat.ts)
      { find: /^lucide-react$/, replacement: path.resolve(__dirname, "./src/lib/lucide-compat.ts") },
      { find: "lucide-react-real", replacement: path.resolve(__dirname, "./node_modules/lucide-react/dist/esm/lucide-react.js") },
    ],
  },
  server: {
    host: true, // expone el servidor en la red local (celulares en el mismo Wi-Fi)
    port: 5173,
    strictPort: true, // falla en vez de cambiar de puerto: la URL del celular no cambia
  },
  preview: {
    port: 4173,
    host: true,
  },
})
