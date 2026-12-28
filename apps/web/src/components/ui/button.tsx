import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant =
  | 'default'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'destructive';

export type ButtonSize = 'default' | 'sm' | 'lg' | 'icon';

const BASE_BUTTON_CLASSES =
  'inline-flex min-h-9 items-center justify-center gap-2 whitespace-nowrap rounded-md text-[0.8125rem] font-medium transition-colors duration-150 ease-out disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

const BUTTON_VARIANT_CLASSES: Record<ButtonVariant, string> = {
  default:
    'bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]',
  secondary:
    'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]',
  outline:
    'border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-ink)] hover:bg-[var(--color-surface)]',
  ghost:
    'bg-transparent text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]',
  destructive: 'bg-[var(--color-danger)] text-white hover:opacity-90',
};

const BUTTON_SIZE_CLASSES: Record<ButtonSize, string> = {
  default: 'h-9 px-4 py-2',
  sm: 'h-8 px-3 text-xs',
  lg: 'h-10 px-5',
  icon: 'h-9 w-9 p-0',
};

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function buttonStyles({
  variant = 'default',
  size = 'default',
  className,
}: ButtonStyleOptions = {}): string {
  return cn(
    BASE_BUTTON_CLASSES,
    BUTTON_VARIANT_CLASSES[variant],
    BUTTON_SIZE_CLASSES[size],
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  className,
  variant = 'default',
  size = 'default',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      {...props}
    />
  );
}
