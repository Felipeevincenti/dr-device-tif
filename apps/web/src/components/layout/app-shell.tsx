'use client';

import { useId, useState, type ReactNode } from 'react';
import { Navbar } from '@/components/layout/navbar';
import { Sidebar } from '@/components/layout/sidebar';
import { MobileDrawer } from '@/components/ui/mobile-drawer';
import type { AuthenticatedUserDto } from '@/types/authenticated-user.type';
import type { NavItem } from '@/types/navigation.type';

export interface AppShellProps {
  user: AuthenticatedUserDto | null;
  roleLabels?: readonly string[];
  navItems: readonly NavItem[];
  activePath: string;
  isLoading: boolean;
  children: ReactNode;
}

export function AppShell({
  user,
  roleLabels = [],
  navItems,
  activePath,
  isLoading,
  children,
}: AppShellProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const mobileMenuId = useId();

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-ink)]">
      <a href="#main-content" className="skip-link">
        Saltar al contenido principal
      </a>

      <Navbar
        user={user}
        roleLabels={roleLabels}
        isLoading={isLoading}
        isMobileMenuOpen={isMobileMenuOpen}
        mobileMenuId={mobileMenuId}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
      />

      <div className="flex min-h-[calc(100vh-3.5rem)]">
        <aside className="hidden w-60 shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] p-4 md:flex md:flex-col">
          <Sidebar
            items={navItems}
            activePath={activePath}
            isLoading={isLoading}
          />
        </aside>

        <MobileDrawer
          id={mobileMenuId}
          title="Dr. Device"
          open={isMobileMenuOpen}
          onOpenChange={setIsMobileMenuOpen}
        >
          <Sidebar
            items={navItems}
            activePath={activePath}
            isLoading={isLoading}
            ariaLabel="Menú móvil"
            onNavigate={() => setIsMobileMenuOpen(false)}
          />
        </MobileDrawer>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8"
        >
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
