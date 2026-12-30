'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AuthCard } from '@/components/auth/auth-card';
import { extractAuthError } from '@/components/auth/auth-error';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';
import { useResetPassword } from '@/hooks/use-auth-actions';
import type { ResetPasswordRequestDto } from '@/types/auth.type';

const TITLE_ID = 'reset-password-heading';

export function ResetPasswordView() {
  const searchParams = useSearchParams();
  const rawToken = searchParams.get('token');
  const token = rawToken && rawToken.trim().length > 0 ? rawToken.trim() : null;

  const resetMutation = useResetPassword();
  const errorState = extractAuthError(
    resetMutation.error,
    'No se pudo actualizar la contraseña. Intenta nuevamente.',
  );

  const handleSubmit = (payload: ResetPasswordRequestDto) => {
    resetMutation.mutate(payload);
  };

  return (
    <AuthCard
      size="sm"
      titleId={TITLE_ID}
      title="Elige una nueva contraseña"
      description="Define una nueva contraseña de entre 8 y 16 caracteres para recuperar el acceso a tu cuenta."
      footer={
        <Link
          href="/login"
          className="font-semibold text-[var(--color-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        >
          Volver a iniciar sesión
        </Link>
      }
    >
      <ResetPasswordForm
        labelledBy={TITLE_ID}
        token={token}
        onSubmit={handleSubmit}
        isSubmitting={resetMutation.isPending}
        serverError={errorState?.message ?? null}
        serverErrorCode={errorState?.code ?? null}
      />
    </AuthCard>
  );
}
