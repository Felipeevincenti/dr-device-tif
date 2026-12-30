'use client';

import Link from 'next/link';
import { AuthCard } from '@/components/auth/auth-card';
import { extractAuthError } from '@/components/auth/auth-error';
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';
import { useRequestPasswordReset } from '@/hooks/use-auth-actions';

const TITLE_ID = 'forgot-password-heading';

export function ForgotPasswordView() {
  const resetRequestMutation = useRequestPasswordReset();
  const errorState = extractAuthError(
    resetRequestMutation.error,
    'No se pudo solicitar el enlace de recuperación. Intenta nuevamente.',
  );

  const handleSubmit = (email: string) => {
    const redirectTo = `${window.location.origin}/reset-password`;
    resetRequestMutation.mutate({
      email,
      redirect_to: redirectTo,
    });
  };

  return (
    <AuthCard
      size="sm"
      titleId={TITLE_ID}
      title="Recupera tu contraseña"
      description="Ingresa el correo asociado a tu cuenta para recibir un enlace temporal de restablecimiento."
      footer={
        <Link
          href="/login"
          className="font-semibold text-[var(--color-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        >
          Volver a iniciar sesión
        </Link>
      }
    >
      <ForgotPasswordForm
        labelledBy={TITLE_ID}
        onSubmit={handleSubmit}
        isSubmitting={resetRequestMutation.isPending}
        serverError={errorState?.message ?? null}
        successMessage={
          resetRequestMutation.isSuccess
            ? resetRequestMutation.data.message
            : null
        }
      />
    </AuthCard>
  );
}
