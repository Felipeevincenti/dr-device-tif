import type { Metadata } from 'next';
import { RegisterView } from '@/components/auth/register-view';

export const metadata: Metadata = {
  title: 'Crear cuenta | Dr. Device',
  description:
    'Regístrate como cliente o técnico en Dr. Device para gestionar reparaciones electrónicas.',
};

export default function RegisterPage() {
  return <RegisterView />;
}
