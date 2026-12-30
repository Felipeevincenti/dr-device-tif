import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type AuthCardSize = 'sm' | 'md';

export interface AuthCardProps {
  title: string;
  titleId: string;
  description: string;
  size?: AuthCardSize;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCard({
  title,
  titleId,
  description,
  size = 'sm',
  children,
  footer,
}: AuthCardProps) {
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'mx-auto w-full px-1 py-4 sm:py-6',
        size === 'md' ? 'max-w-[480px]' : 'max-w-[420px]',
      )}
    >
      <header className="mb-8 flex flex-col gap-2">
        <h1
          id={titleId}
          className="text-2xl font-bold leading-[1.2] tracking-[-0.025em] text-[var(--color-ink)] sm:text-[1.875rem]"
        >
          {title}
        </h1>
        <p className="text-[0.9375rem] leading-[1.55] text-[var(--color-muted)]">
          {description}
        </p>
      </header>

      {children}

      {footer ? (
        <div className="mt-8 text-center text-sm text-[var(--color-muted)]">
          {footer}
        </div>
      ) : null}
    </section>
  );
}
