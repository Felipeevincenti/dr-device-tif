import type { Metadata } from 'next';
import { ForgotPasswordView } from '@/components/auth/forgot-password-view';

export const metadata: Metadata = {
  title: 'Recuperar contraseña | Dr. Device',
  description:
    'Solicita un enlace temporal para restablecer la contraseña de tu cuenta en Dr. Device.',
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordView />;
}
