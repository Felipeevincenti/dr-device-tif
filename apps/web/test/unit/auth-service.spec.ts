import { afterEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@/enums/role.enum';
import { ApiClientError } from '@/services/api-error';
import { createAuthService } from '@/services/auth.service';
import { createHttpClient } from '@/services/http-client';
import type {
  RequestPasswordResetResponseDto,
  SignInResponseDto,
  SignUpResponseDto,
} from '@/types/auth.type';
import type { AuthenticatedUserDto } from '@/types/authenticated-user.type';

const sampleUser: AuthenticatedUserDto = {
  id: 'user-1',
  name: 'Laura',
  lastName: 'Gómez',
  userName: 'lgomez',
  email: 'laura@example.com',
  phone: '+5491155550000',
  role: [Role.CUSTOMER],
  emailVerified: false,
};

function createJsonResponse(body: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function getFirstCall(
  fetchMock: ReturnType<typeof vi.fn<typeof fetch>>,
): [input: string | URL | Request, init?: RequestInit] {
  const firstCall = fetchMock.mock.calls[0];
  if (!firstCall) {
    throw new Error('Expected fetchMock to have been called at least once.');
  }
  return firstCall;
}

describe('authService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('posts strict snake_case payload with single-string role on signUp and omits blank phone', async () => {
    const responseBody: SignUpResponseDto = { user: sampleUser };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => createJsonResponse(responseBody, 200));

    const service = createAuthService(
      createHttpClient({
        baseUrl: 'http://localhost:3000',
        fetchImpl: fetchMock,
      }),
    );

    const result = await service.signUp({
      name: 'Laura',
      last_name: 'Gómez',
      user_name: 'lgomez',
      email: 'laura@example.com',
      password: 'Password1',
      role: Role.CUSTOMER,
    });

    expect(result).toEqual(responseBody);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = getFirstCall(fetchMock);
    expect(url).toBe('http://localhost:3000/api/auth/sign-up/email');
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('include');

    const sentBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(sentBody).toEqual({
      name: 'Laura',
      last_name: 'Gómez',
      user_name: 'lgomez',
      email: 'laura@example.com',
      password: 'Password1',
      role: 'CUSTOMER',
    });
    expect('phone' in sentBody).toBe(false);
    expect('lastName' in sentBody).toBe(false);
    expect('userName' in sentBody).toBe(false);
    expect(Array.isArray(sentBody.role)).toBe(false);
  });

  it('sends phone on signUp when provided and supports TECHNICIAN role', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => createJsonResponse({ user: sampleUser }, 200));

    const service = createAuthService(
      createHttpClient({
        baseUrl: 'http://localhost:3000',
        fetchImpl: fetchMock,
      }),
    );

    await service.signUp({
      name: 'Laura',
      last_name: 'Gómez',
      user_name: 'lgomez',
      email: 'laura@example.com',
      password: 'Password1',
      phone: '+5491155550000',
      role: Role.TECHNICIAN,
    });

    const [, init] = getFirstCall(fetchMock);
    const sentBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(sentBody.phone).toBe('+5491155550000');
    expect(sentBody.role).toBe('TECHNICIAN');
  });

  it('calls signIn and returns user with reactivated flag', async () => {
    const responseBody: SignInResponseDto = {
      user: sampleUser,
      reactivated: true,
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => createJsonResponse(responseBody, 200));

    const service = createAuthService(
      createHttpClient({
        baseUrl: 'http://localhost:3000',
        fetchImpl: fetchMock,
      }),
    );

    const result = await service.signIn({
      email: 'laura@example.com',
      password: 'Password1',
    });

    expect(result).toEqual(responseBody);
    const [url, init] = getFirstCall(fetchMock);
    expect(url).toBe('http://localhost:3000/api/auth/sign-in/email');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({
      email: 'laura@example.com',
      password: 'Password1',
    });
  });

  it('posts empty object to signOut', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => createJsonResponse({ success: true }, 200));

    const service = createAuthService(
      createHttpClient({
        baseUrl: 'http://localhost:3000',
        fetchImpl: fetchMock,
      }),
    );

    await service.signOut();

    const [url, init] = getFirstCall(fetchMock);
    expect(url).toBe('http://localhost:3000/api/auth/sign-out');
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('include');
    expect(JSON.parse(String(init?.body))).toEqual({});
  });

  it('posts strict snake_case redirect_to on requestPasswordReset', async () => {
    const responseBody: RequestPasswordResetResponseDto = {
      status: true,
      message:
        'Si el correo existe en nuestro sistema, revisa tu bandeja de entrada para restablecer la contraseña.',
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => createJsonResponse(responseBody, 200));

    const service = createAuthService(
      createHttpClient({
        baseUrl: 'http://localhost:3000',
        fetchImpl: fetchMock,
      }),
    );

    const result = await service.requestPasswordReset({
      email: 'laura@example.com',
      redirect_to: 'http://localhost:3001/reset-password',
    });

    expect(result).toEqual(responseBody);
    const [url, init] = getFirstCall(fetchMock);
    expect(url).toBe('http://localhost:3000/api/auth/request-password-reset');
    const sentBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(sentBody).toEqual({
      email: 'laura@example.com',
      redirect_to: 'http://localhost:3001/reset-password',
    });
    expect('redirectTo' in sentBody).toBe(false);
  });

  it('posts strict snake_case new_password on resetPassword', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => createJsonResponse({ status: true }, 200));

    const service = createAuthService(
      createHttpClient({
        baseUrl: 'http://localhost:3000',
        fetchImpl: fetchMock,
      }),
    );

    const result = await service.resetPassword({
      token: 'tok-123',
      new_password: 'NewPassword1',
    });

    expect(result).toEqual({ status: true });
    const [url, init] = getFirstCall(fetchMock);
    expect(url).toBe('http://localhost:3000/api/auth/reset-password');
    const sentBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(sentBody).toEqual({
      token: 'tok-123',
      new_password: 'NewPassword1',
    });
    expect('newPassword' in sentBody).toBe(false);
  });

  it.each([
    {
      status: 400,
      code: 'INVALID_TOKEN',
      message: 'El enlace de restablecimiento es inválido o ha expirado',
      path: '/api/auth/reset-password',
    },
    {
      status: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'Correo electrónico o contraseña inválidos',
      path: '/api/auth/sign-in/email',
    },
    {
      status: 409,
      code: 'EMAIL_ALREADY_EXISTS',
      message: 'El correo electrónico ya se encuentra registrado',
      path: '/api/auth/sign-up/email',
    },
  ])('propagates ApiClientError for HTTP $status responses', async (errorPayload) => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () =>
      createJsonResponse(
        {
          statusCode: errorPayload.status,
          code: errorPayload.code,
          message: errorPayload.message,
          path: errorPayload.path,
          timestamp: '2026-12-30T19:00:00.000Z',
        },
        errorPayload.status,
      ),
    );

    const service = createAuthService(
      createHttpClient({
        baseUrl: 'http://localhost:3000',
        fetchImpl: fetchMock,
      }),
    );

    const promise =
      errorPayload.status === 400
        ? service.resetPassword({ token: 'bad', new_password: 'Password1' })
        : errorPayload.status === 401
          ? service.signIn({ email: 'a@b.com', password: 'Password1' })
          : service.signUp({
              name: 'Laura',
              last_name: 'Gómez',
              user_name: 'lgomez',
              email: 'a@b.com',
              password: 'Password1',
              role: Role.CUSTOMER,
            });

    await expect(promise).rejects.toBeInstanceOf(ApiClientError);
    await expect(promise).rejects.toMatchObject({
      statusCode: errorPayload.status,
      code: errorPayload.code,
      message: errorPayload.message,
    });
  });
});
