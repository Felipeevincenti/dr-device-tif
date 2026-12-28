import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant =
  | 'default'
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger';

const BASE_BADGE_CLASSES =
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium tracking-normal';

const BADGE_VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]',
  neutral:
    'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-muted)]',
  success: 'bg-[var(--color-success-soft)] text-[var(--color-success)]',
  warning: 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]',
  danger: 'bg-[var(--color-danger-soft)] text-[var(--color-danger)]',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  className,
  variant = 'neutral',
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(BASE_BADGE_CLASSES, BADGE_VARIANT_CLASSES[variant], className)}
      {...props}
    />
  );
}
