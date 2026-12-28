import { useMemo } from 'react';
import { Role } from '@/enums/role.enum';
import type { NavItem } from '@/types/navigation.type';

const ROLE_LABELS: Record<Role, string> = {
  [Role.CUSTOMER]: 'Cliente',
  [Role.TECHNICIAN]: 'Técnico',
  [Role.SUPERVISOR]: 'Supervisor',
  [Role.ADMINISTRATOR]: 'Administrador',
};

const PUBLIC_NAV_ITEMS: readonly NavItem[] = [
  { href: '/', label: 'Inicio', section: 'General' },
  { href: '/categories', label: 'Categorías', section: 'General' },
];

const ROLE_NAV_ITEMS: Record<Role, readonly NavItem[]> = {
  [Role.CUSTOMER]: [
    { href: '/orders', label: 'Mis órdenes', section: 'Cliente' },
    { href: '/payments', label: 'Mis pagos', section: 'Cliente' },
  ],
  [Role.TECHNICIAN]: [
    { href: '/technician/orders', label: 'Órdenes disponibles', section: 'Técnico' },
    { href: '/offers', label: 'Mis ofertas', section: 'Técnico' },
    { href: '/certifications', label: 'Certificaciones', section: 'Técnico' },
    { href: '/provider-account', label: 'Cuenta de cobro', section: 'Técnico' },
    { href: '/reputation', label: 'Reputación', section: 'Técnico' },
  ],
  [Role.SUPERVISOR]: [
    {
      href: '/supervisor/certifications',
      label: 'Revisión de certificaciones',
      section: 'Supervisión',
    },
  ],
  [Role.ADMINISTRATOR]: [
    { href: '/admin/users', label: 'Usuarios y roles', section: 'Administración' },
    { href: '/admin/categories', label: 'Gestión de categorías', section: 'Administración' },
    { href: '/admin/provider-accounts', label: 'Cuentas de cobro', section: 'Administración' },
    { href: '/admin/payments', label: 'Pagos del sistema', section: 'Administración' },
    { href: '/admin/audit', label: 'Auditoría', section: 'Administración' },
  ],
};

export interface RoleNavigationState {
  items: NavItem[];
  roleLabels: string[];
}

export function getRoleLabel(role: Role): string {
  return ROLE_LABELS[role];
}

export function useRoleNavigation(roles: readonly Role[]): RoleNavigationState {
  return useMemo(() => {
    const seen = new Set<string>();
    const items: NavItem[] = [];

    const appendUnique = (candidates: readonly NavItem[]): void => {
      for (const item of candidates) {
        if (!seen.has(item.href)) {
          seen.add(item.href);
          items.push(item);
        }
      }
    };

    appendUnique(PUBLIC_NAV_ITEMS);

    for (const role of roles) {
      appendUnique(ROLE_NAV_ITEMS[role]);
    }

    const roleLabels = roles.map((role) => ROLE_LABELS[role]);

    return { items, roleLabels };
  }, [roles]);
}
