'use client';

import Link from 'next/link';
import { AuthCard } from '@/components/auth/auth-card';
import { extractAuthError } from '@/components/auth/auth-error';
import { RegisterForm } from '@/components/auth/register-form';
import { useSignUp } from '@/hooks/use-auth-actions';
import type { SignUpRequestDto } from '@/types/auth.type';

const TITLE_ID = 'register-heading';

export function RegisterView() {
  const signUpMutation = useSignUp();
  const errorState = extractAuthError(
    signUpMutation.error,
    'No se pudo crear la cuenta. Intenta nuevamente.',
  );

  const handleSubmit = (payload: SignUpRequestDto) => {
    signUpMutation.mutate(payload);
  };

  return (
    <AuthCard
      size="md"
      titleId={TITLE_ID}
      title="Crea tu cuenta"
      description="Regístrate como cliente o técnico. Todos los campos son obligatorios salvo los opcionales."
      footer={
        <>
          ¿Ya tienes una cuenta?{' '}
          <Link
            href="/login"
            className="font-semibold text-[var(--color-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          >
            Iniciar sesión
          </Link>
        </>
      }
    >
      <RegisterForm
        labelledBy={TITLE_ID}
        onSubmit={handleSubmit}
        isSubmitting={signUpMutation.isPending}
        serverError={errorState?.message ?? null}
      />
    </AuthCard>
  );
}
