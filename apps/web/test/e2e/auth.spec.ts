import { expect, test } from '@playwright/test';

interface MockUser {
  id: string;
  name: string;
  lastName: string;
  userName: string;
  email: string;
  phone: string | null;
  role: string[];
  emailVerified: boolean;
}

const sampleCustomer: MockUser = {
  id: 'user-e2e-1',
  name: 'Laura',
  lastName: 'Gómez',
  userName: 'LauraDev',
  email: 'laura@example.com',
  phone: '+5491155550000',
  role: ['CUSTOMER'],
  emailVerified: false,
};

test.describe('Authentication flows', () => {
  test('registers a technician with strict snake_case payload and single-string role', async ({
    page,
  }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    let sessionUser: MockUser | null = null;
    let capturedSignUpBody: Record<string, unknown> | null = null;

    await page.route('**/api/auth/get-session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user: sessionUser }),
      });
    });

    await page.route('**/api/auth/sign-up/email', async (route) => {
      capturedSignUpBody = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      sessionUser = {
        ...sampleCustomer,
        role: ['TECHNICIAN'],
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user: sessionUser }),
      });
    });

    await page.goto('/register');

    await expect(
      page.getByRole('navigation', { name: 'Principal' }),
    ).toBeHidden();
    await expect(page.getByRole('radio')).toHaveCount(2);
    await expect(page.getByText(/SUPERVISOR/i)).toHaveCount(0);
    await expect(page.getByText(/ADMINISTRATOR|Administrador/i)).toHaveCount(0);

    await page.getByRole('radio', { name: /Técnico/i }).check();
    await page.getByLabel('Nombre', { exact: true }).fill('Laura');
    await page.getByLabel('Apellido', { exact: true }).fill('Gómez');
    await page.getByLabel('Nombre de usuario', { exact: true }).fill('LauraDev');
    await page
      .getByLabel('Correo electrónico', { exact: true })
      .fill('Laura@Example.com');
    await page
      .getByLabel('Teléfono (opcional)', { exact: true })
      .fill('+54 911 5555-0000');
    await page.getByLabel('Contraseña', { exact: true }).fill('Password1');

    await page.getByRole('button', { name: 'Crear cuenta' }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByText('Cuenta creada correctamente. Ya iniciaste sesión.'),
    ).toBeVisible();
    expect(capturedSignUpBody).toEqual({
      name: 'Laura',
      last_name: 'Gómez',
      user_name: 'LauraDev',
      email: 'laura@example.com',
      password: 'Password1',
      phone: '+5491155550000',
      role: 'TECHNICIAN',
    });
    expect(pageErrors).toEqual([]);
  });

  test('handles 401 login error, reactivates account within 30 days, and logs out from Navbar', async ({
    page,
  }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    let sessionUser: MockUser | null = null;
    let signInAttempt = 0;
    let signOutCalled = false;

    await page.route('**/api/auth/get-session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user: sessionUser }),
      });
    });

    await page.route('**/api/auth/sign-in/email', async (route) => {
      signInAttempt += 1;
      if (signInAttempt === 1) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({
            statusCode: 401,
            code: 'INVALID_CREDENTIALS',
            message: 'Correo electrónico o contraseña inválidos',
            path: '/api/auth/sign-in/email',
            timestamp: '2026-12-30T19:00:00.000Z',
          }),
        });
        return;
      }

      sessionUser = sampleCustomer;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user: sessionUser, reactivated: true }),
      });
    });

    await page.route('**/api/auth/sign-out', async (route) => {
      signOutCalled = true;
      sessionUser = null;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto('/login');
    await page
      .getByLabel('Correo electrónico', { exact: true })
      .fill('laura@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('WrongPass1');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(
      page.getByRole('alert').filter({
        hasText: 'Correo electrónico o contraseña inválidos',
      }),
    ).toBeVisible();

    await page.getByLabel('Contraseña', { exact: true }).fill('Password1');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByText(/reactivada dentro del plazo de 30 días/i),
    ).toBeVisible();

    const banner = page.getByRole('banner');
    await expect(banner.getByText('Laura Gómez')).toBeVisible();
    await banner.getByRole('button', { name: 'Cerrar sesión' }).click();

    await expect(page).toHaveURL(/\/login$/);
    expect(signOutCalled).toBe(true);
    await expect(
      page.getByText('Sesión cerrada correctamente.'),
    ).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('requests password reset link and resets password with token', async ({
    page,
  }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    let capturedForgotBody: Record<string, unknown> | null = null;
    let capturedResetBody: Record<string, unknown> | null = null;

    await page.route('**/api/auth/get-session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user: null }),
      });
    });

    await page.route('**/api/auth/request-password-reset', async (route) => {
      capturedForgotBody = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: true,
          message:
            'Si el correo existe en nuestro sistema, revisa tu bandeja de entrada para restablecer la contraseña.',
        }),
      });
    });

    await page.route('**/api/auth/reset-password', async (route) => {
      capturedResetBody = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: true }),
      });
    });

    await page.goto('/forgot-password');
    await page
      .getByLabel('Correo electrónico', { exact: true })
      .fill('laura@example.com');
    await page
      .getByRole('button', { name: 'Enviar enlace de recuperación' })
      .click();

    await expect(page.getByRole('status')).toContainText(
      'Si el correo existe en nuestro sistema, revisa tu bandeja de entrada para restablecer la contraseña.',
    );
    expect(capturedForgotBody).toEqual({
      email: 'laura@example.com',
      redirect_to: 'http://localhost:3001/reset-password',
    });

    await page.goto('/reset-password?token=demo-token');
    await page
      .getByLabel('Nueva contraseña', { exact: true })
      .fill('NewPassword1');
    await page
      .getByRole('button', { name: 'Guardar nueva contraseña' })
      .click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByText(
        'Contraseña actualizada correctamente. Ya puedes iniciar sesión.',
      ),
    ).toBeVisible();
    expect(capturedResetBody).toEqual({
      token: 'demo-token',
      new_password: 'NewPassword1',
    });
    expect(pageErrors).toEqual([]);
  });
});
