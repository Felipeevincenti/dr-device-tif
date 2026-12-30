'use client';

import { Mail } from 'lucide-react';
import Link from 'next/link';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Button } from '@/components/ui/button';
import {
  FormField,
  buildFieldDescribedBy,
} from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { useAppForm } from '@/hooks/use-app-form';
import { validateEmail } from '@/lib/auth-validation';
import type { SignInRequestDto } from '@/types/auth.type';

export interface LoginFormProps {
  onSubmit: (payload: SignInRequestDto) => Promise<void> | void;
  isSubmitting?: boolean;
  serverError?: string | null;
  labelledBy?: string;
}

export function LoginForm({
  onSubmit,
  isSubmitting = false,
  serverError = null,
  labelledBy,
}: LoginFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useAppForm<SignInRequestDto>({
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const handleValidSubmit = handleSubmit(async (values) => {
    await onSubmit({
      email: values.email.trim().toLowerCase(),
      password: values.password,
    });
  });

  return (
    <form
      method="post"
      noValidate
      aria-labelledby={labelledBy}
      onSubmit={handleValidSubmit}
      className="flex flex-col gap-5"
    >
      {serverError ? <AlertBanner variant="error">{serverError}</AlertBanner> : null}

      <FormField
        id="login-email"
        label="Correo electrónico"
        error={errors.email?.message}
        errorId="login-email-error"
      >
        <Input
          id="login-email"
          type="email"
          required
          placeholder="nombre@ejemplo.com"
          leadingIcon={<Mail className="h-[18px] w-[18px]" />}
          autoComplete="username"
          spellCheck={false}
          enterKeyHint="next"
          aria-invalid={errors.email ? true : false}
          aria-describedby={buildFieldDescribedBy(
            undefined,
            'login-email-error',
            Boolean(errors.email),
          )}
          {...register('email', {
            validate: validateEmail,
          })}
        />
      </FormField>

      <div className="flex flex-col gap-2.5">
        <FormField
          id="login-password"
          label="Contraseña"
          error={errors.password?.message}
          errorId="login-password-error"
        >
          <PasswordInput
            id="login-password"
            required
            placeholder="••••••••"
            autoComplete="current-password"
            enterKeyHint="done"
            aria-invalid={errors.password ? true : false}
            aria-describedby={buildFieldDescribedBy(
              undefined,
              'login-password-error',
              Boolean(errors.password),
            )}
            {...register('password', {
              required: 'La contraseña es obligatoria.',
            })}
          />
        </FormField>

        <div className="flex justify-end">
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-[var(--color-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        className="mt-1 w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? 'Iniciando sesión...' : 'Iniciar sesión'}
      </Button>
    </form>
  );
}
