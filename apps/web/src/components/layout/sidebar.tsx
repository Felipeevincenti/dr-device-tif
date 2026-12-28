import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { NavItem, NavSection } from '@/types/navigation.type';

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
    <nav aria-label={ariaLabel} className="flex flex-1 flex-col gap-5">
      {isLoading ? (
        <div className="flex flex-col gap-2.5" aria-busy="true">
          <Skeleton data-testid="nav-skeleton" className="h-4 w-20" />
          <Skeleton data-testid="nav-skeleton" className="h-9 w-full" />
          <Skeleton data-testid="nav-skeleton" className="h-9 w-full" />
          <Skeleton data-testid="nav-skeleton" className="h-9 w-5/6" />
        </div>
      ) : (
        Array.from(grouped.entries()).map(([section, sectionItems]) => (
          <div key={section} className="flex flex-col gap-1">
            <p className="px-2.5 text-xs font-medium text-[var(--color-muted)]">
              {section}
            </p>
            <ul className="flex flex-col gap-0.5">
              {sectionItems.map((item) => {
                const isActive =
                  item.href === '/'
                    ? activePath === '/'
                    : activePath === item.href ||
                      activePath.startsWith(`${item.href}/`);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={onNavigate}
                      className={cn(
                        'flex min-h-9 items-center rounded-md px-2.5 py-2 text-[0.8125rem] font-medium transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                        isActive
                          ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                          : 'text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]',
                      )}
                    >
                      {item.label}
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
