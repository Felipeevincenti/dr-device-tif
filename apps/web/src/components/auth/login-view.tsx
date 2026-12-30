'use client';

import Link from 'next/link';
import { AuthCard } from '@/components/auth/auth-card';
import { extractAuthError } from '@/components/auth/auth-error';
import { LoginForm } from '@/components/auth/login-form';
import { useSignIn } from '@/hooks/use-auth-actions';
import type { SignInRequestDto } from '@/types/auth.type';

const TITLE_ID = 'login-heading';

export function LoginView() {
  const signInMutation = useSignIn();
  const errorState = extractAuthError(
    signInMutation.error,
    'No se pudo iniciar sesión. Intenta nuevamente.',
  );

  const handleSubmit = (payload: SignInRequestDto) => {
    signInMutation.mutate(payload);
  };

  return (
    <AuthCard
      size="sm"
      titleId={TITLE_ID}
      title="Bienvenido de nuevo"
      description="Ingresa para gestionar tus reparaciones, presupuestos y órdenes."
      footer={
        <>
          ¿Aún no tienes una cuenta?{' '}
          <Link
            href="/register"
            className="font-semibold text-[var(--color-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          >
            Crear cuenta
          </Link>
        </>
      }
    >
      <LoginForm
        labelledBy={TITLE_ID}
        onSubmit={handleSubmit}
        isSubmitting={signInMutation.isPending}
        serverError={errorState?.message ?? null}
      />
    </AuthCard>
  );
}
