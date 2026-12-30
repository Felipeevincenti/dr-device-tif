import type { Metadata } from 'next';
import { LoginView } from '@/components/auth/login-view';

export const metadata: Metadata = {
  title: 'Iniciar sesión | Dr. Device',
  description:
    'Accede a tu cuenta de Dr. Device para gestionar órdenes, presupuestos y certificaciones.',
};

export default function LoginPage() {
  return <LoginView />;
}
