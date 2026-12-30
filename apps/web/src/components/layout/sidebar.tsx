import {
  Award,
  ClipboardList,
  CreditCard,
  FileText,
  History,
  Home,
  Layers,
  ShieldCheck,
  Star,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { NavItem, NavSection } from '@/types/navigation.type';

const NAV_ICON_BY_HREF: Record<string, LucideIcon> = {
  '/': Home,
  '/categories': Layers,
  '/orders': ClipboardList,
  '/payments': CreditCard,
  '/technician/orders': Wrench,
  '/offers': FileText,
  '/certifications': Award,
  '/provider-account': Wallet,
  '/reputation': Star,
  '/supervisor/certifications': ShieldCheck,
  '/admin/users': Users,
  '/admin/categories': Layers,
  '/admin/provider-accounts': Wallet,
  '/admin/payments': CreditCard,
  '/admin/audit': History,
};

export interface SidebarProps {
  items: readonly NavItem[];
  activePath: string;
  isLoading: boolean;
  ariaLabel?: string;
  onNavigate?: () => void;
}

function groupBySection(items: readonly NavItem[]): Map<NavSection, NavItem[]> {
  const groups = new Map<NavSection, NavItem[]>();
  for (const item of items) {
    const list = groups.get(item.section);
    if (list) {
      list.push(item);
    } else {
      groups.set(item.section, [item]);
    }
  }
  return groups;
}

export function Sidebar({
  items,
  activePath,
  isLoading,
  ariaLabel = 'Principal',
  onNavigate,
}: SidebarProps) {
  const grouped = groupBySection(items);

  return (
    <nav aria-label={ariaLabel} className="flex flex-1 flex-col gap-6">
      {isLoading ? (
        <div className="flex flex-col gap-2.5" aria-busy="true">
          <Skeleton data-testid="nav-skeleton" className="h-4 w-20" />
          <Skeleton data-testid="nav-skeleton" className="h-10 w-full rounded-[10px]" />
          <Skeleton data-testid="nav-skeleton" className="h-10 w-full rounded-[10px]" />
          <Skeleton data-testid="nav-skeleton" className="h-10 w-5/6 rounded-[10px]" />
        </div>
      ) : (
        Array.from(grouped.entries()).map(([section, sectionItems]) => (
          <div key={section} className="flex flex-col gap-1.5">
            <p className="px-3 text-xs font-medium tracking-[0.01em] text-[var(--color-muted)]">
              {section}
            </p>
            <ul className="flex flex-col gap-1">
              {sectionItems.map((item) => {
                const isActive =
                  item.href === '/'
                    ? activePath === '/'
                    : activePath === item.href ||
                      activePath.startsWith(`${item.href}/`);
                const Icon = NAV_ICON_BY_HREF[item.href] ?? Layers;

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={onNavigate}
                      className={cn(
                        'flex min-h-10 items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                        isActive
                          ? 'bg-[var(--color-primary-soft)] font-semibold text-[var(--color-primary)]'
                          : 'font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]',
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          isActive
                            ? 'text-[var(--color-primary)]'
                            : 'text-[var(--color-muted)]',
                        )}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
    </nav>
  );
}
