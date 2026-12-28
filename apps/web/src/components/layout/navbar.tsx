import { Menu, Wrench } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonStyles } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { AuthenticatedUserDto } from '@/types/authenticated-user.type';

export interface NavbarProps {
  user: AuthenticatedUserDto | null;
  roleLabels: readonly string[];
  isLoading: boolean;
  isMobileMenuOpen: boolean;
  mobileMenuId: string;
  onOpenMobileMenu: () => void;
}

export function Navbar({
  user,
  roleLabels,
  isLoading,
  isMobileMenuOpen,
  mobileMenuId,
  onOpenMobileMenu,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-[var(--z-sticky)] flex h-14 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-bg)] px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Abrir menú"
          aria-expanded={isMobileMenuOpen}
          aria-controls={mobileMenuId}
          onClick={onOpenMobileMenu}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>

        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-md text-sm font-semibold tracking-tight text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[var(--color-primary)] text-white">
            <Wrench className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>Dr. Device</span>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        {isLoading ? (
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-8 w-28" />
          </div>
        ) : user ? (
          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-1.5 sm:flex">
              {roleLabels.map((label) => (
                <Badge key={label} variant="default">
                  {label}
                </Badge>
              ))}
            </div>
            <Link
              href="/profile"
              className="rounded-md px-2 py-1 text-sm font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
            >
              {`${user.name} ${user.lastName}`}
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className={buttonStyles({ variant: 'ghost', size: 'sm' })}
            >
              Iniciar sesión
            </Link>
            <Link
              href="/register"
              className={buttonStyles({ variant: 'default', size: 'sm' })}
            >
              Crear cuenta
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
