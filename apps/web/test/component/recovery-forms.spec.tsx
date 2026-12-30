import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForgotPasswordView } from '@/components/auth/forgot-password-view';
import { ResetPasswordView } from '@/components/auth/reset-password-view';
import { AppProviders } from '@/providers/app-providers';
import { ApiClientError } from '@/services/api-error';
import { authService } from '@/services/auth.service';

const pushMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => currentSearchParams,
}));

describe('ForgotPasswordView & ResetPasswordView', () => {
  beforeEach(() => {
    pushMock.mockReset();
    currentSearchParams = new URLSearchParams();
    vi.restoreAllMocks();
  });

  it('validates email and shows generic anti-enumeration confirmation on forgot password', async () => {
    const user = userEvent.setup();
    const requestSpy = vi
      .spyOn(authService, 'requestPasswordReset')
      .mockResolvedValue({
        status: true,
        message:
          'Si el correo existe en nuestro sistema, revisa tu bandeja de entrada para restablecer la contraseña.',
      });

    render(
      <AppProviders>
        <ForgotPasswordView />
      </AppProviders>,
    );

    await user.click(
      screen.getByRole('button', { name: 'Enviar enlace de recuperación' }),
    );
    expect(
      await screen.findByText('El correo electrónico es obligatorio.'),
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      'laura@example.com',
    );
    await user.click(
      screen.getByRole('button', { name: 'Enviar enlace de recuperación' }),
    );

    expect(
      await screen.findByRole('status'),
    ).toHaveTextContent(
      'Si el correo existe en nuestro sistema, revisa tu bandeja de entrada para restablecer la contraseña.',
    );
    expect(requestSpy).toHaveBeenCalledWith({
      email: 'laura@example.com',
      redirect_to: `${window.location.origin}/reset-password`,
    });
  });

  it('shows missing-token guidance with link to /forgot-password when token is absent', () => {
    render(
      <AppProviders>
        <ResetPasswordView />
      </AppProviders>,
    );

    expect(
      screen.getByText(/El enlace de recuperación no es válido o falta el token/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Solicitar un nuevo enlace' }),
    ).toHaveAttribute('href', '/forgot-password');
  });

  it('validates password length, handles INVALID_TOKEN, and redirects to /login on success', async () => {
    const user = userEvent.setup();
    currentSearchParams = new URLSearchParams('token=demo-token');

    const resetSpy = vi
      .spyOn(authService, 'resetPassword')
      .mockRejectedValueOnce(
        new ApiClientError({
          statusCode: 400,
          code: 'INVALID_TOKEN',
          message: 'El enlace de restablecimiento es inválido o ha expirado',
          path: '/api/auth/reset-password',
          timestamp: '2026-12-30T19:00:00.000Z',
        }),
      )
      .mockResolvedValueOnce({ status: true });

    render(
      <AppProviders>
        <ResetPasswordView />
      </AppProviders>,
    );

    const passwordInput = screen.getByLabelText('Nueva contraseña');
    await user.type(passwordInput, '1234567');
    await user.click(
      screen.getByRole('button', { name: 'Guardar nueva contraseña' }),
    );

    expect(
      await screen.findByText(
        'La contraseña debe tener entre 8 y 16 caracteres.',
      ),
    ).toBeInTheDocument();
    expect(resetSpy).not.toHaveBeenCalled();

    await user.clear(passwordInput);
    await user.type(passwordInput, 'NewPassword1');
    await user.click(
      screen.getByRole('button', { name: 'Guardar nueva contraseña' }),
    );

    const alerts = await screen.findAllByRole('alert');
    expect(
      alerts.some((el) =>
        el.textContent?.includes(
          'El enlace de restablecimiento es inválido o ha expirado',
        ),
      ),
    ).toBe(true);
    expect(
      screen.getByRole('link', { name: 'Solicitar un nuevo enlace' }),
    ).toHaveAttribute('href', '/forgot-password');

    await user.click(
      screen.getByRole('button', { name: 'Guardar nueva contraseña' }),
    );

    expect(
      await screen.findByText(
        'Contraseña actualizada correctamente. Ya puedes iniciar sesión.',
      ),
    ).toBeInTheDocument();
    expect(resetSpy).toHaveBeenLastCalledWith({
      token: 'demo-token',
      new_password: 'NewPassword1',
    });
    expect(pushMock).toHaveBeenCalledWith('/login');
  });
});
