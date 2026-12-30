import { LogOut, Menu, Wrench } from 'lucide-react';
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
  showMobileMenuToggle?: boolean;
  onSignOut?: () => void;
  isSigningOut?: boolean;
}

export function Navbar({
  user,
  roleLabels,
  isLoading,
  isMobileMenuOpen,
  mobileMenuId,
  onOpenMobileMenu,
  showMobileMenuToggle = true,
  onSignOut,
  isSigningOut = false,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-[var(--z-sticky)] flex h-16 items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[var(--color-bg)] px-4 lg:px-6">
      <div className="flex shrink-0 items-center gap-3">
        {showMobileMenuToggle ? (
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
        ) : null}

        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2.5 rounded-[10px] text-[0.9375rem] font-bold tracking-[-0.02em] text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--color-primary)] text-white">
            <Wrench className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>Dr. Device</span>
        </Link>
      </div>

      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        {isLoading ? (
          <div className="flex items-center gap-2">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-9 w-28 rounded-[10px]" />
          </div>
        ) : user ? (
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-1.5 sm:flex">
              {roleLabels.map((label) => (
                <Badge key={label} variant="default">
                  {label}
                </Badge>
              ))}
            </div>
            <Link
              href="/profile"
              className="max-w-[120px] truncate rounded-lg px-2.5 py-1.5 text-sm font-medium text-[var(--color-ink)] transition-colors duration-150 hover:bg-[var(--color-surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:max-w-none"
            >
              {`${user.name} ${user.lastName}`}
            </Link>
            {onSignOut ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSigningOut}
                onClick={onSignOut}
                className="shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isSigningOut ? 'Cerrando...' : 'Cerrar sesión'}</span>
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-2">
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
