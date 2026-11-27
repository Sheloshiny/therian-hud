import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import path from "path"

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: "@", replacement: path.resolve(__dirname, "./src") },
      // "lucide-react" + alias `Paw` (ver src/lib/lucide-compat.ts)
      { find: /^lucide-react$/, replacement: path.resolve(__dirname, "./src/lib/lucide-compat.ts") },
      { find: "lucide-react-real", replacement: path.resolve(__dirname, "./node_modules/lucide-react/dist/esm/lucide-react.js") },
    ],
  },
  server: {
    port: 5173,
    open: true,
  },
})
