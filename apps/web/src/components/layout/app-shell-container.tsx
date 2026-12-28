'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { useCurrentUser } from '@/hooks/use-current-user';
import { useRoleNavigation } from '@/hooks/use-role-navigation';

export interface AppShellContainerProps {
  children: ReactNode;
}

export function AppShellContainer({ children }: AppShellContainerProps) {
  const pathname = usePathname() ?? '/';
  const { user, roles, isLoading } = useCurrentUser();
  const { items, roleLabels } = useRoleNavigation(roles);

  return (
    <AppShell
      user={user}
      roleLabels={roleLabels}
      navItems={items}
      activePath={pathname}
      isLoading={isLoading}
    >
      {children}
    </AppShell>
  );
}
