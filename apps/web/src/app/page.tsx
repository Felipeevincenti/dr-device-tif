import { ArrowRight, CheckCircle2, ClipboardList, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { buttonStyles } from '@/components/ui/button';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Publica tu orden',
    description:
      'Describe la falla del dispositivo, elige la categoría y adjunta imágenes claras para recibir diagnósticos precisos.',
    icon: ClipboardList,
  },
  {
    step: '02',
    title: 'Compara técnicos certificados',
    description:
      'Solo los técnicos con certificaciones aprobadas por supervisores y cuenta de cobro activa pueden enviar ofertas.',
    icon: ShieldCheck,
  },
  {
    step: '03',
    title: 'Paga al finalizar y califica',
    description:
      'La reparación avanza con trazabilidad de estados hasta quedar lista para pagar y cerrar con tu calificación.',
    icon: CheckCircle2,
  },
] as const;

export default function HomePage() {
  return (
    <div className="flex flex-col gap-12">
      <section className="border-b border-[var(--color-border)] pb-10 pt-2">
        <div className="max-w-2xl space-y-5">
          <h1 className="text-3xl font-bold leading-[1.15] tracking-[-0.03em] text-[var(--color-ink)] sm:text-4xl">
            Reparaciones electrónicas con presupuestos claros y técnicos acreditados
          </h1>
          <p className="max-w-[60ch] text-base leading-[1.6] text-[var(--color-muted)]">
            Centraliza solicitudes de diagnóstico, compara propuestas reales con
            reputación verificable y sigue cada etapa del servicio hasta el pago
            final.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link href="/register" className={buttonStyles({ size: 'lg' })}>
              Comenzar ahora
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/categories"
              className={buttonStyles({ variant: 'outline', size: 'lg' })}
            >
              Explorar categorías
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="workflow-heading" className="space-y-5">
        <h2
          id="workflow-heading"
          className="text-lg font-semibold tracking-[-0.015em] text-[var(--color-ink)]"
        >
          Cómo funciona el flujo de reparación
        </h2>

        <ol className="grid gap-5 md:grid-cols-3">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.step}
                className="flex flex-col gap-4 rounded-[14px] border border-[var(--color-border)] bg-[var(--color-bg)] p-6 transition-colors duration-150 hover:border-[var(--color-border-strong)]"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-medium text-[var(--color-muted)]">
                    Paso {item.step}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold tracking-[-0.01em] text-[var(--color-ink)]">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--color-muted)]">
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
