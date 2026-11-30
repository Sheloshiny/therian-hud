import { PawPrint } from 'lucide-react'

/**
 * Logotipo de la marca (fiel a la v1): badge circular cristalino con la patita + «Therian» en el acento
 * del tema y «Hub» en tinta principal. Los colores salen de tokens (AA en Claro, Oscuro y Patita +18).
 */
export function BrandLogo({ tamano = 'md', className = '' }: { tamano?: 'sm' | 'md' | 'lg'; className?: string }) {
  const t = { sm: { badge: 'size-9', icono: 18, texto: 'text-lg' }, md: { badge: 'size-10', icono: 20, texto: 'text-xl' }, lg: { badge: 'size-12', icono: 24, texto: 'text-2xl' } }[tamano]
  return (
    <span className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap ${className}`}>
      <span className={`${t.badge} surface-glass glass-specular grid shrink-0 place-items-center !rounded-full text-brand`} aria-hidden>
        <PawPrint size={t.icono} />
      </span>
      <span className={`font-brand ${t.texto} font-bold tracking-tight text-ink`}>
        <span className="text-brand">Therian</span>Hub
      </span>
    </span>
  )
}
