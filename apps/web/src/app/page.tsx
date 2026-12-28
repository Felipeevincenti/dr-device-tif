import { ArrowRight, CheckCircle2, ClipboardList, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonStyles } from '@/components/ui/button';

const WORKFLOW_STEPS = [
  {
    step: '1',
    title: 'Publica tu orden',
    description:
      'Describe la falla del dispositivo, elige la categoría y adjunta imágenes claras para recibir diagnósticos precisos.',
    icon: ClipboardList,
  },
  {
    step: '2',
    title: 'Compara técnicos certificados',
    description:
      'Solo los técnicos con certificaciones aprobadas por supervisores y cuenta de cobro activa pueden enviar ofertas.',
    icon: ShieldCheck,
  },
  {
    step: '3',
    title: 'Paga al finalizar y califica',
    description:
      'La reparación avanza con trazabilidad de estados hasta quedar lista para pagar y cerrar con tu calificación.',
    icon: CheckCircle2,
  },
] as const;

export default function HomePage() {
  return (
    <div className="flex flex-col gap-8">
      <section className="border-b border-[var(--color-border)] pb-8">
        <div className="max-w-2xl space-y-4">
          <Badge variant="default">Marketplace técnico verificado</Badge>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)] sm:text-3xl">
            Reparaciones electrónicas con presupuestos claros y técnicos acreditados
          </h1>
          <p className="max-w-[65ch] text-[0.9375rem] text-[var(--color-muted)]">
            Centraliza solicitudes de diagnóstico, compara propuestas reales con
            reputación verificable y sigue cada etapa del servicio hasta el pago
            final.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link href="/register" className={buttonStyles()}>
              Comenzar ahora
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/categories"
              className={buttonStyles({ variant: 'outline' })}
            >
              Explorar categorías
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="workflow-heading" className="space-y-4">
        <h2
          id="workflow-heading"
          className="text-lg font-semibold tracking-tight text-[var(--color-ink)]"
        >
          Cómo funciona el flujo de reparación
        </h2>

        <ol className="grid gap-4 md:grid-cols-3">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.step}
                className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-medium text-[var(--color-muted)]">
                    Paso {item.step}
                  </span>
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-[var(--color-ink)]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--color-muted)]">
                    {item.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
