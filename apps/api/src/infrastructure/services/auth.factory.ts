import type { DataSource } from 'typeorm';
import {
  GENERIC_INVALID_CREDENTIALS_MESSAGE,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  User,
  UserError,
} from '../../domain/entities/user.entity';
import type { Role } from '../../domain/enums/role.enum';
import type { UserRepository } from '../../domain/repositories/user.repository';
import type { ApiErrorResponse } from '../../presentation/http/contracts/api-error-response.contract';
import type { AuthEnvironment } from '../config/environment';
import { createTypeOrmBetterAuthAdapter } from '../persistence/typeorm/repositories/better-auth.adapter';
import {
  loadBetterAuthModules,
  type BetterAuthInstance,
  type BetterAuthModules,
  type BetterAuthStatus,
} from './better-auth-loader.service';

export const AUTH_INSTANCE = Symbol('AUTH_INSTANCE');
export const AUTH_MODULES = Symbol('AUTH_MODULES');
export const PASSWORD_RESET_CALLBACK = Symbol('PASSWORD_RESET_CALLBACK');

export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
export const RESET_PASSWORD_TTL_SECONDS = 60 * 60;
export const GENERIC_PASSWORD_RESET_MESSAGE =
  'Si el correo existe en nuestro sistema, revisa tu bandeja de entrada para restablecer la contraseña.';
const RESET_IDENTIFIER_PREFIX = 'reset-password:';

export interface PasswordResetPayload {
  email: string;
  url: string;
  token: string;
}

export type OnPasswordResetCallback = (payload: PasswordResetPayload) => Promise<void>;

export class AuthHookError extends Error {
  constructor(
    public readonly status: BetterAuthStatus,
    message: string,
  ) {
    super(message);
    this.name = 'AuthHookError';
  }
}

export interface NormalizedSignUpBody {
  name: string;
  lastName: string;
  userName: string;
  email: string;
  password: string;
  phone: string | null;
  role: Role[];
}

export async function normalizeAndValidateSignUpBody(
  body: Record<string, unknown>,
  userRepository: UserRepository,
): Promise<NormalizedSignUpBody> {
  try {
    const name = User.normalizeRequiredText(body.name, 'nombre', 100);
    const lastName = User.normalizeRequiredText(body.lastName, 'apellido', 100);
    const userName = User.normalizeUserName(body.userName);
    const email = User.normalizeEmail(body.email);
    const password = User.validatePasswordLength(body.password);
    const phone = User.normalizePhone(body.phone);
    const role = User.validateRegistrationRoles(body.role);

    const [existingEmail, existingUserName] = await Promise.all([
      userRepository.findActiveByEmail(email),
      userRepository.findActiveByUserName(userName),
    ]);
    if (existingEmail) {
      throw new AuthHookError('CONFLICT', 'El correo electrónico ya está registrado');
    }
    if (existingUserName) {
      throw new AuthHookError('CONFLICT', 'El nombre de usuario ya está registrado');
    }

    return { name, lastName, userName, email, password, phone, role };
  } catch (error: unknown) {
    if (error instanceof AuthHookError) throw error;
    if (error instanceof UserError) {
      throw new AuthHookError('BAD_REQUEST', error.message);
    }
    throw error;
  }
}

export async function verifySignInEligibility(
  rawEmail: unknown,
  userRepository: UserRepository,
  now: Date = new Date(),
): Promise<{ email: string; shouldReactivate: boolean }> {
  let email: string;
  try {
    email = User.normalizeEmail(rawEmail);
  } catch {
    throw new AuthHookError('UNAUTHORIZED', GENERIC_INVALID_CREDENTIALS_MESSAGE);
  }
  const user = await userRepository.findActiveByEmail(email);
  if (!user || !user.canAuthenticate(now)) {
    throw new AuthHookError('UNAUTHORIZED', GENERIC_INVALID_CREDENTIALS_MESSAGE);
  }
  return { email, shouldReactivate: user.isWithinReactivationWindow(now) };
}

export async function isUserEligibleForPasswordReset(
  rawEmail: unknown,
  userRepository: UserRepository,
  now: Date = new Date(),
): Promise<boolean> {
  let email: string;
  try {
    email = User.normalizeEmail(rawEmail);
  } catch {
    return false;
  }
  const user = await userRepository.findActiveByEmail(email);
  return user !== null && user.canAuthenticate(now);
}

function toApiError(modules: BetterAuthModules, error: unknown): unknown {
  if (error instanceof AuthHookError) {
    return new modules.APIError(error.status, { message: error.message });
  }
  return error;
}

const AUTH_BODY_NORMALIZATION_PATHS: ReadonlySet<string> = new Set([
  '/api/auth/sign-up/email',
  '/api/auth/sign-in/email',
  '/api/auth/request-password-reset',
  '/api/auth/reset-password',
  '/api/auth/change-password',
]);

function rejectUnexpectedCamelCase(
  body: Record<string, unknown>,
  forbiddenKeys: readonly string[],
): string | null {
  for (const key of forbiddenKeys) {
    if (Object.hasOwn(body, key)) {
      return `Usa nombres de campo en snake_case en lugar de "${key}"`;
    }
  }
  return null;
}

function mapSnakeCaseKey(
  source: Record<string, unknown>,
  target: Record<string, unknown>,
  snakeKey: string,
  internalKey: string,
): boolean {
  if (!Object.hasOwn(source, snakeKey)) return false;
  target[internalKey] = source[snakeKey];
  delete target[snakeKey];
  return true;
}

export async function normalizeIncomingAuthRequest(
  request: Request,
): Promise<{ request: Request } | { errorResponse: Response }> {
  if (request.method !== 'POST') return { request };
  let pathname: string;
  try {
    pathname = new URL(request.url).pathname;
  } catch {
    return { request };
  }
  if (!AUTH_BODY_NORMALIZATION_PATHS.has(pathname)) return { request };
  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return { request };

  let parsed: unknown;
  try {
    parsed = await request.clone().json();
  } catch {
    return { request };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { request };
  const body = parsed as Record<string, unknown>;
  const nextBody: Record<string, unknown> = { ...body };
  let changed = false;

  const badRequest = (message: string, code = 'BAD_REQUEST') => {
    const payload: ApiErrorResponse = {
      statusCode: 400,
      code,
      message,
      path: pathname,
      timestamp: new Date().toISOString(),
    };
    return {
      errorResponse: new Response(JSON.stringify(payload), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      }),
    };
  };

  if (pathname === '/api/auth/sign-up/email') {
    const camelError = rejectUnexpectedCamelCase(body, ['lastName', 'userName']);
    if (camelError) return badRequest(camelError);
    changed = mapSnakeCaseKey(body, nextBody, 'last_name', 'lastName') || changed;
    changed = mapSnakeCaseKey(body, nextBody, 'user_name', 'userName') || changed;
    try {
      const selectedRole = User.validateSelfAssignableRole(nextBody.role);
      nextBody.role = [selectedRole];
      changed = true;
    } catch (error: unknown) {
      if (error instanceof UserError) {
        return badRequest(error.message, error.code);
      }
      throw error;
    }
  }

  if (pathname === '/api/auth/request-password-reset') {
    const camelError = rejectUnexpectedCamelCase(body, ['redirectTo']);
    if (camelError) return badRequest(camelError);
    changed = mapSnakeCaseKey(body, nextBody, 'redirect_to', 'redirectTo') || changed;
    try {
      const normalizedEmail = User.normalizeEmail(nextBody.email);
      if (normalizedEmail !== nextBody.email) {
        nextBody.email = normalizedEmail;
        changed = true;
      }
    } catch (error: unknown) {
      if (error instanceof UserError) {
        return badRequest(error.message, error.code);
      }
      throw error;
    }
  }

  if (pathname === '/api/auth/reset-password') {
    const camelError = rejectUnexpectedCamelCase(body, ['newPassword']);
    if (camelError) return badRequest(camelError);
    changed = mapSnakeCaseKey(body, nextBody, 'new_password', 'newPassword') || changed;
  }

  if (pathname === '/api/auth/change-password') {
    const camelError = rejectUnexpectedCamelCase(body, [
      'currentPassword',
      'newPassword',
      'revokeOtherSessions',
    ]);
    if (camelError) return badRequest(camelError);
    changed = mapSnakeCaseKey(body, nextBody, 'current_password', 'currentPassword') || changed;
    changed = mapSnakeCaseKey(body, nextBody, 'new_password', 'newPassword') || changed;
  }

  if (typeof nextBody.email === 'string') {
    const trimmedEmail = nextBody.email.trim().toLowerCase();
    if (trimmedEmail !== nextBody.email) {
      nextBody.email = trimmedEmail;
      changed = true;
    }
  }

  if (pathname === '/api/auth/sign-up/email') {
    for (const field of ['name', 'lastName', 'userName'] as const) {
      if (typeof nextBody[field] === 'string') {
        const trimmed = (nextBody[field] as string).trim();
        if (trimmed !== nextBody[field]) {
          nextBody[field] = trimmed;
          changed = true;
        }
      }
    }
    if (Object.hasOwn(nextBody, 'phone')) {
      try {
        const normalizedPhone = User.normalizePhone(nextBody.phone);
        if (normalizedPhone !== nextBody.phone) {
          nextBody.phone = normalizedPhone;
          changed = true;
        }
      } catch (error: unknown) {
        if (error instanceof UserError) {
          return badRequest(error.message, error.code);
        }
        throw error;
      }
    }
  }

  if (!changed) return { request };

  const headers = new Headers(request.headers);
  headers.delete('content-length');
  return {
    request: new Request(request.url, {
      method: request.method,
      headers,
      body: JSON.stringify(nextBody),
    }),
  };
}

function sanitizeUserPayload(user: Record<string, unknown>): Record<string, unknown> {
  return {
    id: user.id,
    name: user.name,
    lastName: user.lastName,
    userName: user.userName,
    email: user.email,
    phone: user.phone ?? null,
    role: user.role,
    emailVerified: Boolean(user.emailVerified),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export interface CreateAuthInstanceInput {
  authEnv: AuthEnvironment;
  dataSource: DataSource;
  userRepository: UserRepository;
  onPasswordReset?: OnPasswordResetCallback;
  modules?: BetterAuthModules;
}

export async function createAuthInstance(
  input: CreateAuthInstanceInput,
): Promise<{ auth: BetterAuthInstance; modules: BetterAuthModules }> {
  const modules = input.modules ?? (await loadBetterAuthModules());
  const onPasswordReset: OnPasswordResetCallback = input.onPasswordReset ?? (async () => {});
  const database = createTypeOrmBetterAuthAdapter(input.dataSource, modules);

  const auth = modules.betterAuth({
    appName: 'Dr. Device',
    basePath: '/api/auth',
    baseURL: input.authEnv.baseUrl,
    secret: input.authEnv.secret,
    trustedOrigins: [input.authEnv.frontendUrl],
    database,
    // The native endpoint accepts `role`, which would let any user grant themselves
    // privileges. Profile updates go through PATCH /api/users/me instead.
    disabledPaths: ['/update-user'],
    user: {
      modelName: 'user',
      additionalFields: {
        lastName: { type: 'string', required: true, input: true },
        userName: { type: 'string', required: true, input: true },
        phone: { type: 'string', required: false, input: true },
        role: { type: 'string[]', required: true, input: true },
        isActive: { type: 'boolean', required: false, defaultValue: true, input: false },
        deletedAt: { type: 'date', required: false, input: false },
      },
    },
    session: {
      modelName: 'session',
      expiresIn: SESSION_TTL_SECONDS,
    },
    account: {
      modelName: 'account',
    },
    verification: {
      modelName: 'verification',
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      maxPasswordLength: MAX_PASSWORD_LENGTH,
      resetPasswordTokenExpiresIn: RESET_PASSWORD_TTL_SECONDS,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async (data: {
        user: { email: string };
        url: string;
        token: string;
      }) => {
        await onPasswordReset({
          email: data.user.email,
          url: data.url,
          token: data.token,
        });
      },
    },
    advanced: {
      cookiePrefix: 'dr-device',
      useSecureCookies: input.authEnv.isProduction,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: 'lax',
        secure: input.authEnv.isProduction,
      },
      database: {
        generateId: false,
      },
    },
    databaseHooks: {
      verification: {
        create: {
          before: async (verification: Record<string, unknown>) => {
            const identifier = typeof verification.identifier === 'string'
              ? verification.identifier
              : '';
            if (!identifier.startsWith(RESET_IDENTIFIER_PREFIX)) {
              return { data: verification };
            }
            const userId = typeof verification.value === 'string' ? verification.value : '';
            if (!userId) return false;
            const user = await input.userRepository.findActiveById(userId);
            if (!user || !user.canAuthenticate(new Date())) {
              return false;
            }
            return { data: verification };
          },
        },
      },
      user: {
        create: {
          before: async (user: Record<string, unknown>) => {
            try {
              const name = User.normalizeRequiredText(user.name, 'nombre', 100);
              const lastName = User.normalizeRequiredText(user.lastName, 'apellido', 100);
              const userName = User.normalizeUserName(user.userName);
              const email = User.normalizeEmail(user.email);
              const phone = User.normalizePhone(user.phone);
              const role = User.validateRegistrationRoles(user.role);
              return {
                data: {
                  ...user,
                  name,
                  lastName,
                  userName,
                  email,
                  phone,
                  role,
                },
              };
            } catch (error: unknown) {
              if (error instanceof UserError) {
                throw new modules.APIError('BAD_REQUEST', { message: error.message });
              }
              throw error;
            }
          },
        },
      },
    },
    hooks: {
      before: modules.createAuthMiddleware(async (ctx) => {
        if (ctx.path === '/sign-up/email') {
          try {
            const normalized = await normalizeAndValidateSignUpBody(
              ctx.body ?? {},
              input.userRepository,
            );
            ctx.body = {
              ...ctx.body,
              ...normalized,
            };
          } catch (error: unknown) {
            throw toApiError(modules, error);
          }
          return;
        }

        if (ctx.path === '/sign-in/email') {
          try {
            const { email } = await verifySignInEligibility(
              ctx.body?.email,
              input.userRepository,
              new Date(),
            );
            ctx.body = {
              ...ctx.body,
              email,
            };
          } catch (error: unknown) {
            throw toApiError(modules, error);
          }
          return;
        }

        if (ctx.path === '/request-password-reset') {
          try {
            const email = User.normalizeEmail(ctx.body?.email);
            ctx.body = {
              ...ctx.body,
              email,
            };
          } catch (error: unknown) {
            if (error instanceof UserError) {
              throw new modules.APIError('BAD_REQUEST', {
                code: error.code,
                message: error.message,
              });
            }
            throw error;
          }
          return;
        }

        if (ctx.path === '/change-password') {
          if (typeof ctx.body?.currentPassword !== 'string') {
            throw new modules.APIError('BAD_REQUEST', {
              message: 'La contraseña actual es obligatoria',
            });
          }
          try {
            User.validatePasswordLength(ctx.body.newPassword);
          } catch (error: unknown) {
            if (error instanceof UserError) {
              throw new modules.APIError('BAD_REQUEST', {
                code: error.code,
                message: error.message,
              });
            }
            throw error;
          }
          // CU-06: a password change always closes every other session.
          return { context: { body: { ...ctx.body, revokeOtherSessions: true } } };
        }

        if (ctx.path === '/reset-password') {
          try {
            User.validatePasswordLength(ctx.body?.newPassword);
          } catch (error: unknown) {
            if (error instanceof UserError) {
              throw new modules.APIError('BAD_REQUEST', { message: error.message });
            }
            throw error;
          }
        }
      }),

      after: modules.createAuthMiddleware(async (ctx) => {
        if (ctx.path === '/sign-in/email') {
          const newSession = ctx.context.newSession;
          const returned = ctx.context.returned;
          if (!newSession) {
            if (returned instanceof Error) {
              throw new modules.APIError('UNAUTHORIZED', {
                code: 'INVALID_CREDENTIALS',
                message: GENERIC_INVALID_CREDENTIALS_MESSAGE,
              });
            }
            return;
          }
          const userId = String(newSession.user.id);
          const reactivated = await input.userRepository.reactivateIfWithinWindow(
            userId,
            new Date(),
          );
          if (returned && typeof returned === 'object' && 'user' in returned) {
            const body = returned as Record<string, unknown>;
            const rawUser = body.user as Record<string, unknown>;
            return ctx.json({
              ...body,
              reactivated,
              user: sanitizeUserPayload(rawUser),
            });
          }
          return;
        }

        if (ctx.path === '/sign-up/email') {
          const returned = ctx.context.returned;
          if (returned && typeof returned === 'object' && 'user' in returned) {
            const body = returned as Record<string, unknown>;
            const rawUser = body.user as Record<string, unknown>;
            return ctx.json({
              ...body,
              user: sanitizeUserPayload(rawUser),
            });
          }
          return;
        }

        if (ctx.path === '/change-password') {
          const returned = ctx.context.returned;
          // The native response exposes the new session token; the cookie is enough.
          if (returned && typeof returned === 'object' && 'token' in returned) {
            // An account deletion can commit while the new session is waiting on its row lock.
            const userId = ctx.context.newSession?.user.id;
            if (typeof userId === 'string') {
              const user = await input.userRepository.findActiveById(userId);
              if (!user || user.deletedAt !== null) {
                await ctx.context.internalAdapter.deleteUserSessions(userId);
                throw new modules.APIError('UNAUTHORIZED', { message: 'Unauthorized' });
              }
            }
            return ctx.json({ status: true });
          }
          return;
        }

        if (ctx.path === '/request-password-reset') {
          const returned = ctx.context.returned;
          if (returned && typeof returned === 'object' && 'status' in returned) {
            return ctx.json({
              status: true,
              message: GENERIC_PASSWORD_RESET_MESSAGE,
            });
          }
        }
      }),
    },
  });

  const rawHandler = auth.handler.bind(auth);
  const wrappedAuth: BetterAuthInstance = {
    ...auth,
    handler: async (request: Request): Promise<Response> => {
      const result = await normalizeIncomingAuthRequest(request);
      if ('errorResponse' in result) {
        return result.errorResponse;
      }
      const response = await rawHandler(result.request);
      return normalizeAuthErrorResponse(result.request, response);
    },
  };

  return { auth: wrappedAuth, modules };
}

function defaultAuthErrorCode(statusCode: number): string {
  switch (statusCode) {
    case 400:
      return 'BAD_REQUEST';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    default:
      return statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'HTTP_ERROR';
  }
}

async function normalizeAuthErrorResponse(
  request: Request,
  response: Response,
): Promise<Response> {
  if (response.status < 400) return response;

  let pathname = request.url;
  try {
    pathname = new URL(request.url).pathname;
  } catch {
    // Keep raw url fallback.
  }

  const contentType = response.headers.get('content-type') ?? '';
  // The disabled path answers with a plain-text 404; keep the API error contract.
  const isNotFound = response.status === 404 && pathname === '/api/auth/update-user';
  if (!isNotFound && !contentType.includes('application/json')) return response;

  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  const rawCode = typeof body.code === 'string' && body.code.trim() ? body.code : '';
  let statusCode = response.status;
  let code = rawCode || defaultAuthErrorCode(statusCode);
  let message = typeof body.message === 'string' && body.message.trim()
    ? body.message
    : isNotFound
      ? 'Recurso no encontrado'
      : 'Error en la solicitud';

  const isInvalidLoginError =
    pathname === '/api/auth/sign-in/email' &&
    (statusCode === 401 ||
      rawCode === 'INVALID_EMAIL_OR_PASSWORD' ||
      rawCode === 'PASSWORD_TOO_LONG' ||
      rawCode === 'USER_NOT_FOUND');

  if (isInvalidLoginError) {
    statusCode = 401;
    code = 'INVALID_CREDENTIALS';
    message = GENERIC_INVALID_CREDENTIALS_MESSAGE;
  } else if (pathname === '/api/auth/reset-password' && statusCode === 400 && rawCode === 'INVALID_TOKEN') {
    message = 'El enlace de restablecimiento es inválido o ha expirado';
  } else if (pathname === '/api/auth/change-password' && rawCode === 'INVALID_PASSWORD') {
    message = 'La contraseña actual es incorrecta';
  } else if (pathname === '/api/auth/change-password' && statusCode === 401) {
    code = 'UNAUTHORIZED';
    message = 'Debes iniciar sesión para acceder a este recurso';
  } else if (statusCode >= 500) {
    code = 'INTERNAL_SERVER_ERROR';
    message = 'Error interno del servidor';
  }

  const payload: ApiErrorResponse = {
    statusCode,
    code,
    message,
    path: pathname,
    timestamp: new Date().toISOString(),
  };

  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.set('content-type', 'application/json');
  return new Response(JSON.stringify(payload), {
    status: statusCode,
    headers,
  });
}
