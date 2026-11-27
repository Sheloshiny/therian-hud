// Landing.tsx importa `Paw`, que no existe en lucide-react (el ícono real es `PawPrint`).
// vite.config.ts redirige "lucide-react" a este módulo para no tener que tocar Landing.
export * from "lucide-react-real"
export { PawPrint as Paw } from "lucide-react-real"
