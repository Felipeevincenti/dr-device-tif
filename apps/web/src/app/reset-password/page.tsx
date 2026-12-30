import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResetPasswordView } from '@/components/auth/reset-password-view';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = {
  title: 'Restablecer contraseña | Dr. Device',
  description:
    'Define una nueva contraseña para recuperar el acceso a tu cuenta en Dr. Device.',
};

function ResetPasswordFallback() {
  return (
    <div
      className="mx-auto flex w-full max-w-[420px] flex-col gap-5 px-1 py-4 sm:py-6"
      aria-busy="true"
    >
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-5 w-full" />
      <Skeleton className="h-12 w-full rounded-[10px]" />
      <Skeleton className="h-12 w-full rounded-[10px]" />
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordFallback />}>
      <ResetPasswordView />
    </Suspense>
  );
}
