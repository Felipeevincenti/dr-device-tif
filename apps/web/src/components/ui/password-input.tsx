'use client';

import { Eye, EyeOff, Lock } from 'lucide-react';
import { useState, type ReactNode, type Ref } from 'react';
import { Input, type InputProps } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface PasswordInputProps extends Omit<InputProps, 'type'> {
  ref?: Ref<HTMLInputElement>;
  leadingIcon?: ReactNode;
}

export function PasswordInput({
  className,
  leadingIcon = <Lock className="h-[18px] w-[18px]" />,
  ref,
  ...props
}: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        ref={ref}
        type={isVisible ? 'text' : 'password'}
        leadingIcon={leadingIcon}
        className={cn('pr-12', className)}
        {...props}
      />
      <button
        type="button"
        aria-pressed={isVisible}
        aria-label={isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        onClick={() => setIsVisible((current) => !current)}
        className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--color-muted)] transition-colors duration-150 ease-out hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
      >
        {isVisible ? (
          <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
        ) : (
          <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
