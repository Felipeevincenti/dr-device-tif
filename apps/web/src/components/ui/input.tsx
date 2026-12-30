import type { InputHTMLAttributes, ReactNode, Ref } from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  ref?: Ref<HTMLInputElement>;
  leadingIcon?: ReactNode;
  wrapperClassName?: string;
}

export function Input({
  className,
  type = 'text',
  leadingIcon,
  wrapperClassName,
  ref,
  ...props
}: InputProps) {
  const inputElement = (
    <input
      ref={ref}
      type={type}
      className={cn(
        'h-12 w-full rounded-[10px] border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-base text-[var(--color-ink)] placeholder:text-[var(--color-muted)] transition-colors duration-150 ease-out hover:border-[var(--color-border-strong)] focus-visible:border-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:bg-[var(--color-surface)] disabled:opacity-60 aria-[invalid=true]:border-[var(--color-danger)] aria-[invalid=true]:focus-visible:outline-[var(--color-danger)]',
        leadingIcon ? 'pl-11' : null,
        className,
      )}
      {...props}
    />
  );

  if (!leadingIcon) {
    return inputElement;
  }

  return (
    <div className={cn('group relative flex items-center', wrapperClassName)}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 flex items-center text-[var(--color-muted)] transition-colors duration-150 group-focus-within:text-[var(--color-primary)]"
      >
        {leadingIcon}
      </span>
      {inputElement}
    </div>
  );
}
