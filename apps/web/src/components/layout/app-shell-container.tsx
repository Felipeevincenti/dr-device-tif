'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { useSignOut } from '@/hooks/use-auth-actions';
import { useCurrentUser } from '@/hooks/use-current-user';
import { useRoleNavigation } from '@/hooks/use-role-navigation';

const AUTH_ROUTES: ReadonlySet<string> = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
]);

export interface AppShellContainerProps {
  children: ReactNode;
}

export function AppShellContainer({ children }: AppShellContainerProps) {
  const pathname = usePathname() ?? '/';
  const { user, roles, isLoading } = useCurrentUser();
  const { items, roleLabels } = useRoleNavigation(roles);
  const signOutMutation = useSignOut();

  const hideSidebar = AUTH_ROUTES.has(pathname);

  return (
    <AppShell
      user={user}
      roleLabels={roleLabels}
      navItems={items}
      activePath={pathname}
      isLoading={isLoading}
      hideSidebar={hideSidebar}
      onSignOut={() => signOutMutation.mutate()}
      isSigningOut={signOutMutation.isPending}
    >
      {children}
    </AppShell>
  );
}
