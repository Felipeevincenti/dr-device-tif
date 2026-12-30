import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginView } from '@/components/auth/login-view';
import { Role } from '@/enums/role.enum';
import { useCurrentUser } from '@/hooks/use-current-user';
import { AppProviders } from '@/providers/app-providers';
import { ApiClientError } from '@/services/api-error';
import { authService } from '@/services/auth.service';
import type { AuthenticatedUserDto } from '@/types/authenticated-user.type';

const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const sampleUser: AuthenticatedUserDto = {
  id: 'user-1',
  name: 'Laura',
  lastName: 'Gómez',
  userName: 'lgomez',
  email: 'laura@example.com',
  phone: null,
  role: [Role.CUSTOMER],
  emailVerified: true,
};

function CurrentUserProbe() {
  const { user } = useCurrentUser();
  return <p data-testid="current-user-email">{user?.email ?? 'visitor'}</p>;
}

describe('LoginView', () => {
  beforeEach(() => {
    pushMock.mockReset();
    vi.restoreAllMocks();
    vi.spyOn(authService, 'getCurrentUser').mockResolvedValue(null);
  });

  it('validates required email and password and invalid email format', async () => {
    const user = userEvent.setup();
    render(
      <AppProviders>
        <LoginView />
      </AppProviders>,
    );

    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(
      await screen.findByText('El correo electrónico es obligatorio.'),
    ).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Correo electrónico/i), 'no-es-email');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(
      await screen.findByText(
        'Ingresa un correo electrónico válido (ejemplo: tu@correo.com).',
      ),
    ).toBeInTheDocument();
  });

  it('displays inline AlertBanner on 401 invalid credentials', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'signIn').mockRejectedValue(
      new ApiClientError({
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Correo electrónico o contraseña inválidos',
        path: '/api/auth/sign-in/email',
        timestamp: '2026-12-30T19:00:00.000Z',
      }),
    );

    render(
      <AppProviders>
        <LoginView />
      </AppProviders>,
    );

    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      'laura@example.com',
    );
    await user.type(screen.getByLabelText(/^Contraseña/i), 'WrongPass1');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    const alerts = await screen.findAllByRole('alert');
    expect(
      alerts.some((el) =>
        el.textContent?.includes('Correo electrónico o contraseña inválidos'),
      ),
    ).toBe(true);
    expect(pushMock).not.toHaveBeenCalled();
  });

  it('updates current user cache, shows success toast, and redirects to / on normal login', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'signIn').mockResolvedValue({
      user: sampleUser,
      reactivated: false,
    });

    render(
      <AppProviders>
        <CurrentUserProbe />
        <LoginView />
      </AppProviders>,
    );

    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      'laura@example.com',
    );
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Password1');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    await waitFor(() => {
      expect(screen.getByTestId('current-user-email')).toHaveTextContent(
        'laura@example.com',
      );
    });
    expect(
      await screen.findByText('Inicio de sesión exitoso.'),
    ).toBeInTheDocument();
    expect(pushMock).toHaveBeenCalledWith('/');
  });

  it('shows RN-34 reactivation Toastify notice when reactivated is true', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'signIn').mockResolvedValue({
      user: sampleUser,
      reactivated: true,
    });

    render(
      <AppProviders>
        <CurrentUserProbe />
        <LoginView />
      </AppProviders>,
    );

    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      'laura@example.com',
    );
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Password1');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(
      await screen.findByText(/reactivada dentro del plazo de 30 días/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/órdenes y ofertas canceladas/i),
    ).toBeInTheDocument();
    expect(pushMock).toHaveBeenCalledWith('/');
  });
});
