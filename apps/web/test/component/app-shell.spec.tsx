import { useQuery } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from '@/components/layout/app-shell';
import { MobileDrawer } from '@/components/ui/mobile-drawer';
import { Role } from '@/enums/role.enum';
import { useAppForm } from '@/hooks/use-app-form';
import { useNotify } from '@/hooks/use-notify';
import { AppProviders } from '@/providers/app-providers';
import type { AuthenticatedUserDto } from '@/types/authenticated-user.type';
import type { NavItem } from '@/types/navigation.type';

const sampleUser: AuthenticatedUserDto = {
  id: 'user-1',
  name: 'Laura',
  lastName: 'Gómez',
  userName: 'lgomez',
  email: 'laura@example.com',
  phone: null,
  role: [Role.CUSTOMER, Role.TECHNICIAN],
  emailVerified: true,
};

const sampleNavItems: NavItem[] = [
  { href: '/', label: 'Inicio', section: 'General' },
  { href: '/orders', label: 'Mis órdenes', section: 'Cliente' },
  { href: '/certifications', label: 'Certificaciones', section: 'Técnico' },
];

function ProvidersHarness() {
  const notify = useNotify();
  const query = useQuery({
    queryKey: ['smoke-check'],
    queryFn: async () => 'TanStack Query activo',
  });
  const form = useAppForm<{ title: string }>({
    defaultValues: { title: '' },
  });

  const onSubmit = form.handleSubmit((values) => {
    notify.success(`Orden preparada: ${values.title}`);
  });

  return (
    <div>
      <p data-testid="query-state">{query.data ?? 'cargando'}</p>
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="order-title">Título</label>
        <input
          id="order-title"
          {...form.register('title', {
            required: 'El título es obligatorio.',
          })}
        />
        {form.formState.errors.title ? (
          <span role="alert">{form.formState.errors.title.message}</span>
        ) : null}
        <button type="submit">Notificar</button>
      </form>
    </div>
  );
}

describe('AppShell & AppProviders', () => {
  it('renders semantic landmarks, brand, user roles, and navigation items', () => {
    render(
      <AppShell
        user={sampleUser}
        roleLabels={['Cliente', 'Técnico']}
        navItems={sampleNavItems}
        activePath="/orders"
        isLoading={false}
      >
        <h1>Panel de trabajo</h1>
      </AppShell>,
    );

    const banner = screen.getByRole('banner');
    expect(banner).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(within(banner).getByText('Dr. Device')).toBeInTheDocument();
    expect(within(banner).getByText('Laura Gómez')).toBeInTheDocument();
    expect(within(banner).getByText('Cliente')).toBeInTheDocument();
    expect(within(banner).getByText('Técnico')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mis órdenes' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Certificaciones' })).toBeInTheDocument();
  });

  it('renders skeleton placeholders while user session is loading', () => {
    render(
      <AppShell
        user={null}
        navItems={sampleNavItems}
        activePath="/"
        isLoading={true}
      >
        <h1>Cargando</h1>
      </AppShell>,
    );

    expect(screen.getAllByTestId('nav-skeleton').length).toBeGreaterThan(0);
  });

  it('wires QueryClientProvider, ToastContainer, and React Hook Form inside AppProviders', async () => {
    const user = userEvent.setup();

    render(
      <AppProviders>
        <ProvidersHarness />
      </AppProviders>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('query-state')).toHaveTextContent('TanStack Query activo');
    });

    await user.click(screen.getByRole('button', { name: 'Notificar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El título es obligatorio.',
    );

    await user.type(screen.getByLabelText('Título'), 'Cambio de pantalla');
    await user.click(screen.getByRole('button', { name: 'Notificar' }));

    expect(
      await screen.findByText('Orden preparada: Cambio de pantalla'),
    ).toBeInTheDocument();
  });

  it('opens and closes native dialog MobileDrawer with accessible title and close control', async () => {
    const user = userEvent.setup();
    const showModalSpy = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    const closeSpy = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    });

    HTMLDialogElement.prototype.showModal = showModalSpy;
    HTMLDialogElement.prototype.close = closeSpy;

    const onOpenChange = vi.fn();

    const { rerender } = render(
      <MobileDrawer
        id="mobile-nav"
        title="Menú Dr. Device"
        open={false}
        onOpenChange={onOpenChange}
      >
        <nav aria-label="Menú móvil">
          <a href="/orders">Mis órdenes</a>
        </nav>
      </MobileDrawer>,
    );

    expect(showModalSpy).not.toHaveBeenCalled();

    rerender(
      <MobileDrawer
        id="mobile-nav"
        title="Menú Dr. Device"
        open={true}
        onOpenChange={onOpenChange}
      >
        <nav aria-label="Menú móvil">
          <a href="/orders">Mis órdenes</a>
        </nav>
      </MobileDrawer>,
    );

    expect(showModalSpy).toHaveBeenCalledTimes(1);
    const dialog = screen.getByRole('dialog', { name: 'Menú Dr. Device' });
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog).toHaveAttribute('closedby', 'any');

    await user.click(screen.getByRole('button', { name: 'Cerrar menú' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('invokes onSignOut from Navbar when user is authenticated', async () => {
    const user = userEvent.setup();
    const onSignOut = vi.fn();

    render(
      <AppShell
        user={sampleUser}
        roleLabels={['Cliente', 'Técnico']}
        navItems={sampleNavItems}
        activePath="/"
        isLoading={false}
        onSignOut={onSignOut}
      >
        <h1>Inicio</h1>
      </AppShell>,
    );

    const banner = screen.getByRole('banner');
    await user.click(within(banner).getByRole('button', { name: 'Cerrar sesión' }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('hides sidebar navigation and mobile menu button when hideSidebar is true', () => {
    render(
      <AppShell
        user={null}
        navItems={sampleNavItems}
        activePath="/login"
        isLoading={false}
        hideSidebar={true}
      >
        <h1>Iniciar sesión</h1>
      </AppShell>,
    );

    expect(
      screen.queryByRole('navigation', { name: 'Principal' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Abrir menú' }),
    ).not.toBeInTheDocument();
  });
});
