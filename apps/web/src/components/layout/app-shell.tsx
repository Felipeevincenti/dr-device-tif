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
  hideSidebar?: boolean;
  onSignOut?: () => void;
  isSigningOut?: boolean;
  children: ReactNode;
}

export function AppShell({
  user,
  roleLabels = [],
  navItems,
  activePath,
  isLoading,
  hideSidebar = false,
  onSignOut,
  isSigningOut = false,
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
        showMobileMenuToggle={!hideSidebar}
        onSignOut={onSignOut}
        isSigningOut={isSigningOut}
      />

      <div className="flex min-h-[calc(100vh-4rem)]">
        {!hideSidebar ? (
          <>
            <aside className="hidden w-64 shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] p-4 md:flex md:flex-col">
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
          </>
        ) : null}

        <main
          id="main-content"
          tabIndex={-1}
          className={
            hideSidebar
              ? 'flex flex-1 items-start justify-center bg-[var(--color-bg)] px-4 py-10 focus:outline-none sm:px-6 sm:py-16'
              : 'flex-1 bg-[var(--color-bg)] px-4 py-8 focus:outline-none sm:px-6 lg:px-10 lg:py-10'
          }
        >
          <div className={hideSidebar ? 'w-full' : 'mx-auto w-full max-w-6xl'}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
