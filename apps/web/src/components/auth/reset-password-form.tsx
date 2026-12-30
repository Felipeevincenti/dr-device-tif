'use client';

import Link from 'next/link';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Button, buttonStyles } from '@/components/ui/button';
import {
  FormField,
  buildFieldDescribedBy,
} from '@/components/ui/form-field';
import { PasswordInput } from '@/components/ui/password-input';
import { useAppForm } from '@/hooks/use-app-form';
import { validatePassword } from '@/lib/auth-validation';
import type { ResetPasswordRequestDto } from '@/types/auth.type';

interface ResetPasswordFormValues {
  new_password: string;
}

export interface ResetPasswordFormProps {
  token: string | null;
  onSubmit: (payload: ResetPasswordRequestDto) => Promise<void> | void;
  isSubmitting?: boolean;
  serverError?: string | null;
  serverErrorCode?: string | null;
  labelledBy?: string;
}

export function ResetPasswordForm({
  token,
  onSubmit,
  isSubmitting = false,
  serverError = null,
  serverErrorCode = null,
  labelledBy,
}: ResetPasswordFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useAppForm<ResetPasswordFormValues>({
    defaultValues: {
      new_password: '',
    },
  });

  if (!token) {
    return (
      <div className="flex flex-col gap-5">
        <AlertBanner variant="error">
          El enlace de recuperación no es válido o falta el token. Solicita un
          nuevo enlace para restablecer tu contraseña.
        </AlertBanner>
        <Link
          href="/forgot-password"
          className={buttonStyles({
            variant: 'default',
            size: 'lg',
            className: 'w-full',
          })}
        >
          Solicitar un nuevo enlace
        </Link>
      </div>
    );
  }

  const handleValidSubmit = handleSubmit(async (values) => {
    await onSubmit({
      token,
      new_password: values.new_password,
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
      {serverError ? (
        <AlertBanner variant="error">
          <div className="flex flex-col gap-2">
            <span>{serverError}</span>
            {serverErrorCode === 'INVALID_TOKEN' ? (
              <Link
                href="/forgot-password"
                className="w-fit text-sm font-semibold text-[var(--color-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              >
                Solicitar un nuevo enlace
              </Link>
            ) : null}
          </div>
        </AlertBanner>
      ) : null}

      <FormField
        id="reset-new-password"
        label="Nueva contraseña"
        hint="Entre 8 y 16 caracteres."
        hintId="reset-new-password-hint"
        error={errors.new_password?.message}
        errorId="reset-new-password-error"
      >
        <PasswordInput
          id="reset-new-password"
          required
          placeholder="••••••••"
          autoComplete="new-password"
          enterKeyHint="done"
          aria-invalid={errors.new_password ? true : false}
          aria-describedby={buildFieldDescribedBy(
            'reset-new-password-hint',
            'reset-new-password-error',
            Boolean(errors.new_password),
          )}
          {...register('new_password', {
            validate: validatePassword,
          })}
        />
      </FormField>

      <Button
        type="submit"
        size="lg"
        className="mt-1 w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? 'Guardando contraseña...' : 'Guardar nueva contraseña'}
      </Button>
    </form>
  );
}
