import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type AlertBannerVariant = 'error' | 'info' | 'success';

const VARIANT_CLASSES: Record<AlertBannerVariant, string> = {
  error:
    'border-[var(--color-danger)] bg-[var(--color-danger-soft)] text-[var(--color-danger)]',
  info:
    'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]',
  success:
    'border-[var(--color-success)] bg-[var(--color-success-soft)] text-[var(--color-success)]',
};

export interface AlertBannerProps {
  variant?: AlertBannerVariant;
  children: ReactNode;
  className?: string;
}

export function AlertBanner({
  variant = 'info',
  children,
  className,
}: AlertBannerProps) {
  const Icon =
    variant === 'error'
      ? AlertCircle
      : variant === 'success'
        ? CheckCircle2
        : Info;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2.5 rounded-[10px] border px-4 py-3 text-sm leading-relaxed',
        VARIANT_CLASSES[variant],
        className,
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 text-[var(--color-ink)]">{children}</div>
    </div>
  );
}
