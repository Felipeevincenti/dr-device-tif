import { Role } from '@/enums/role.enum';
import {
  registerMockHandler,
  type MockResponse,
} from '@/services/mocks/mock-registry';
import type { AuthenticatedUserDto } from '@/types/authenticated-user.type';

let mockCurrentUser: AuthenticatedUserDto | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function buildError(
  statusCode: number,
  code: string,
  message: string,
  path: string,
): MockResponse {
  return {
    status: statusCode,
    body: {
      statusCode,
      code,
      message,
      path,
      timestamp: new Date().toISOString(),
    },
  };
}

export function registerDefaultAuthMocks(): void {
  registerMockHandler('GET', '/api/auth/get-session', () => ({
    status: 200,
    body: { user: mockCurrentUser },
  }));

  registerMockHandler<unknown>('POST', '/api/auth/sign-up/email', ({ body }) => {
    const data = isRecord(body) ? body : {};
    const role = data.role;

    if (role !== Role.CUSTOMER && role !== Role.TECHNICIAN) {
      return buildError(
        400,
        'INVALID_ROLE',
        'El rol seleccionado no es válido para el registro.',
        '/api/auth/sign-up/email',
      );
    }

    const user: AuthenticatedUserDto = {
      id: 'mock-user-1',
      name: typeof data.name === 'string' ? data.name : 'Usuario',
      lastName: typeof data.last_name === 'string' ? data.last_name : 'Demo',
      userName: typeof data.user_name === 'string' ? data.user_name : 'demo',
      email:
        typeof data.email === 'string'
          ? data.email.trim().toLowerCase()
          : 'demo@drdevice.test',
      phone: typeof data.phone === 'string' ? data.phone : null,
      role: [role],
      emailVerified: false,
    };

    mockCurrentUser = user;
    return { status: 200, body: { user } };
  });

  registerMockHandler<unknown>('POST', '/api/auth/sign-in/email', ({ body }) => {
    const data = isRecord(body) ? body : {};
    const email =
      typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';

    if (!email || typeof data.password !== 'string') {
      return buildError(
        401,
        'INVALID_CREDENTIALS',
        'Correo electrónico o contraseña inválidos',
        '/api/auth/sign-in/email',
      );
    }

    const user: AuthenticatedUserDto = {
      id: 'mock-user-1',
      name: 'Laura',
      lastName: 'Gómez',
      userName: 'lgomez',
      email,
      phone: null,
      role: [Role.CUSTOMER],
      emailVerified: true,
    };

    mockCurrentUser = user;
    return {
      status: 200,
      body: {
        user,
        reactivated: email.includes('reactivar'),
      },
    };
  });

  registerMockHandler('POST', '/api/auth/sign-out', () => {
    mockCurrentUser = null;
    return { status: 200, body: { success: true } };
  });

  registerMockHandler('POST', '/api/auth/request-password-reset', () => ({
    status: 200,
    body: {
      status: true,
      message:
        'Si el correo existe en nuestro sistema, revisa tu bandeja de entrada para restablecer la contraseña.',
    },
  }));

  registerMockHandler<unknown>('POST', '/api/auth/reset-password', ({ body }) => {
    const data = isRecord(body) ? body : {};
    if (data.token === 'invalid' || typeof data.token !== 'string') {
      return buildError(
        400,
        'INVALID_TOKEN',
        'El enlace de restablecimiento es inválido o ha expirado',
        '/api/auth/reset-password',
      );
    }

    return { status: 200, body: { status: true } };
  });
}
