import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/useAuthStore";

export default function Terms() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const back = user ? (profile ? "/app/feed" : "/onboarding/step/1") : "/";
  return (
    <div className="min-h-[100dvh] bg-background text-foreground py-12 px-4 sm:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <Link to={back}>
            <Button className="gap-2" variant="ghost">
              <ArrowLeft className="h-4 w-4"/>
              {user ? "Volver" : "Volver al inicio"}
            </Button>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
            <ShieldCheck className="h-4 w-4"/>
            Normas de la Comunidad
          </span>
        </div>

        <header className="space-y-2 border-b pb-6">
          <h1 className="text-3xl font-extrabold tracking-tight">
            Términos, Condiciones y Seguridad Comunitaria
          </h1>
          <p className="text-muted-foreground">
            Prototipo Sprint 1 — Reglas de convivencia, privacidad y moderación.
          </p>
        </header>

        <section className="space-y-4 leading-relaxed">
          <h2 className="text-xl font-bold">1. Respeto y Política Anti-Acoso</h2>
          <p>
            La plataforma está diseñada para preservar y unificar a las comunidades Therian y Furry.
            Cualquier conducta de odio, acoso o discriminación activa nuestro filtro de moderación
            automatizado y la asignación de etiquetas de advertencia visibles en el perfil infractor.
          </p>

          <h2 className="text-xl font-bold">2. Verificación de Edad y Modo Privado (&quot;Patita&quot;)</h2>
          <p>
            El acceso a funciones y espacios sensibles mediante el interruptor de privacidad está
            estrictamente restringido a usuarios mayores de 18 años. La condición activa permanece
            oculta para quienes navegan en modo estándar.
          </p>

          <h2 className="text-xl font-bold">3. Encuentros Presenciales y Alertas</h2>
          <p>
            Los encuentros presenciales coordinados por chat son responsabilidad de los participantes.
            La sección de &quot;Therian Perdido&quot; debe utilizarse únicamente para alertas comunitarias reales.
          </p>
        </section>
      </div>
    </div>
  );
}