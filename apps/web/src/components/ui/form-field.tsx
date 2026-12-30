import { AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function buildFieldDescribedBy(
  hintId: string | undefined,
  errorId: string | undefined,
  hasError: boolean,
): string | undefined {
  const ids: string[] = [];
  if (hintId) {
    ids.push(hintId);
  }
  if (hasError && errorId) {
    ids.push(errorId);
  }
  return ids.length > 0 ? ids.join(' ') : undefined;
}

export interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  hintId?: string;
  error?: string;
  errorId?: string;
  className?: string;
  labelSuffix?: ReactNode;
  children: ReactNode;
}

export function FormField({
  id,
  label,
  hint,
  hintId,
  error,
  errorId,
  className,
  labelSuffix,
  children,
}: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="text-sm font-medium leading-[1.4] text-[var(--color-ink)]"
        >
          {label}
        </label>
        {labelSuffix}
      </div>

      {hint ? (
        <p
          id={hintId}
          className="text-xs leading-relaxed text-[var(--color-muted)]"
        >
          {hint}
        </p>
      ) : null}

      {children}

      {error ? (
        <p
          id={errorId}
          className="flex items-start gap-1.5 pt-0.5 text-xs font-medium leading-relaxed text-[var(--color-danger)]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
