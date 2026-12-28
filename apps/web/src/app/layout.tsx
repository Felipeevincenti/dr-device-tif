import type { Metadata } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { AppShellContainer } from '@/components/layout/app-shell-container';
import { AppProviders } from '@/providers/app-providers';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Dr. Device | Gestión de reparaciones electrónicas',
  description:
    'Plataforma marketplace para solicitar reparaciones, comparar presupuestos de técnicos certificados y gestionar pagos de forma transparente.',
};

export interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="es"
      className={`${plusJakartaSans.variable} ${jetBrainsMono.variable}`}
    >
      <body>
        <AppProviders>
          <AppShellContainer>{children}</AppShellContainer>
        </AppProviders>
      </body>
    </html>
  );
}
