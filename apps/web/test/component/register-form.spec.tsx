import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RegisterForm } from '@/components/auth/register-form';
import { RegisterView } from '@/components/auth/register-view';
import { Role } from '@/enums/role.enum';
import { AppProviders } from '@/providers/app-providers';
import { ApiClientError } from '@/services/api-error';
import { authService } from '@/services/auth.service';
import type { SignUpRequestDto } from '@/types/auth.type';

const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

describe('RegisterForm & RegisterView', () => {
  beforeEach(() => {
    pushMock.mockReset();
    vi.restoreAllMocks();
  });

  it('never renders SUPERVISOR or ADMINISTRATOR options in the role selector', () => {
    render(<RegisterForm onSubmit={vi.fn()} />);

    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(2);
    expect(screen.getByRole('radio', { name: /^Cliente/i })).toHaveAttribute(
      'value',
      Role.CUSTOMER,
    );
    expect(screen.getByRole('radio', { name: /^Técnico/i })).toHaveAttribute(
      'value',
      Role.TECHNICIAN,
    );
    expect(screen.queryByText(/SUPERVISOR/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/ADMINISTRATOR|Administrador/i)).not.toBeInTheDocument();
  });

  it('validates required fields, email, password length, and optional phone', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<RegisterForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El apellido es obligatorio.')).toBeInTheDocument();
    expect(
      screen.getByText('El nombre de usuario es obligatorio.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('El correo electrónico es obligatorio.'),
    ).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/Nombre$/i), 'Laura');
    await user.type(screen.getByLabelText(/Apellido/i), 'Gómez');
    await user.type(screen.getByLabelText(/Nombre de usuario/i), 'LauraG');
    await user.type(screen.getByLabelText(/Correo electrónico/i), 'invalido');
    await user.type(screen.getByLabelText(/Teléfono/i), '1155550000');
    await user.type(screen.getByLabelText(/^Contraseña/i), '1234567');
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      await screen.findByText(
        'Ingresa un correo electrónico válido (ejemplo: tu@correo.com).',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Ingresa un teléfono en formato internacional E.164 (ejemplo: +5491155550000).',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText('La contraseña debe tener entre 8 y 16 caracteres.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('toggles password visibility with accessible aria-pressed state', async () => {
    const user = userEvent.setup();
    render(<RegisterForm onSubmit={vi.fn()} />);

    const passwordInput = screen.getByLabelText(/^Contraseña/i);
    const toggleButton = screen.getByRole('button', { name: 'Mostrar contraseña' });

    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(toggleButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggleButton);

    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(
      screen.getByRole('button', { name: 'Ocultar contraseña' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('submits normalized snake_case payload with single-string role and omits blank phone', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<(payload: SignUpRequestDto) => void>();

    render(<RegisterForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole('radio', { name: /Técnico/i }));
    await user.type(screen.getByLabelText(/Nombre$/i), '  Laura  ');
    await user.type(screen.getByLabelText(/Apellido/i), '  Gómez  ');
    await user.type(screen.getByLabelText(/Nombre de usuario/i), '  LauraDev  ');
    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      '  Laura@Example.com  ',
    );
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Password1');
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    const firstCall = onSubmit.mock.calls[0];
    if (!firstCall) {
      throw new Error('Expected onSubmit to have been called.');
    }
    const [payload] = firstCall;
    expect(payload).toEqual({
      name: 'Laura',
      last_name: 'Gómez',
      user_name: 'LauraDev',
      email: 'laura@example.com',
      password: 'Password1',
      role: Role.TECHNICIAN,
    });
    expect('phone' in payload).toBe(false);
  });

  it('shows success toast and redirects to / on successful registration', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'signUp').mockResolvedValue({
      user: {
        id: 'user-1',
        name: 'Laura',
        lastName: 'Gómez',
        userName: 'LauraDev',
        email: 'laura@example.com',
        phone: '+5491155550000',
        role: [Role.CUSTOMER],
        emailVerified: false,
      },
    });

    render(
      <AppProviders>
        <RegisterView />
      </AppProviders>,
    );

    await user.type(screen.getByLabelText(/Nombre$/i), 'Laura');
    await user.type(screen.getByLabelText(/Apellido/i), 'Gómez');
    await user.type(screen.getByLabelText(/Nombre de usuario/i), 'LauraDev');
    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      'laura@example.com',
    );
    await user.type(screen.getByLabelText(/Teléfono/i), '+54 911 5555-0000');
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Password1');
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      await screen.findByText('Cuenta creada correctamente. Ya iniciaste sesión.'),
    ).toBeInTheDocument();
    expect(pushMock).toHaveBeenCalledWith('/');
  });

  it('renders inline AlertBanner when registration returns 409 conflict', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'signUp').mockRejectedValue(
      new ApiClientError({
        statusCode: 409,
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'El correo electrónico ya se encuentra registrado',
        path: '/api/auth/sign-up/email',
        timestamp: '2026-12-30T19:00:00.000Z',
      }),
    );

    render(
      <AppProviders>
        <RegisterView />
      </AppProviders>,
    );

    await user.type(screen.getByLabelText(/Nombre$/i), 'Laura');
    await user.type(screen.getByLabelText(/Apellido/i), 'Gómez');
    await user.type(screen.getByLabelText(/Nombre de usuario/i), 'LauraDev');
    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      'laura@example.com',
    );
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Password1');
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    const alerts = await screen.findAllByRole('alert');
    expect(
      alerts.some((el) =>
        el.textContent?.includes('El correo electrónico ya se encuentra registrado'),
      ),
    ).toBe(true);
    expect(pushMock).not.toHaveBeenCalled();
  });
});
