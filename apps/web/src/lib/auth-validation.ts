import { Role } from '@/enums/role.enum';

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 16;
export const MAX_NAME_LENGTH = 100;
export const MAX_USER_NAME_LENGTH = 50;
export const MAX_EMAIL_LENGTH = 255;

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const E164_PHONE_PATTERN = /^\+[1-9]\d{6,14}$/;

/**
 * Temporary runtime post-auth target while role dashboards (#10, #11, #18, #26)
 * are still in progress, preventing 404 redirects after login or registration.
 */
export const POST_AUTH_FALLBACK_PATH = '/';

const ROLE_REDIRECT_PRIORITY: readonly { role: Role; path: string }[] = [
  { role: Role.ADMINISTRATOR, path: '/admin/users' },
  { role: Role.SUPERVISOR, path: '/supervisor/certifications' },
  { role: Role.TECHNICIAN, path: '/technician/orders' },
  { role: Role.CUSTOMER, path: '/orders' },
];

export function validateRequiredText(
  value: string,
  label: string,
  maxLength: number = MAX_NAME_LENGTH,
): true | string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return `${label} es obligatorio.`;
  }
  if (trimmed.length > maxLength) {
    return `${label} no puede superar los ${maxLength} caracteres.`;
  }
  return true;
}

export function validateUserName(value: string): true | string {
  return validateRequiredText(value, 'El nombre de usuario', MAX_USER_NAME_LENGTH);
}

export function validateEmail(value: string): true | string {
  const trimmed = value.trim().toLowerCase();
  if (trimmed.length === 0) {
    return 'El correo electrónico es obligatorio.';
  }
  if (trimmed.length > MAX_EMAIL_LENGTH) {
    return `El correo electrónico no puede superar los ${MAX_EMAIL_LENGTH} caracteres.`;
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return 'Ingresa un correo electrónico válido (ejemplo: tu@correo.com).';
  }
  return true;
}

export function validatePassword(value: string): true | string {
  if (value.length === 0) {
    return 'La contraseña es obligatoria.';
  }
  if (value.length < MIN_PASSWORD_LENGTH || value.length > MAX_PASSWORD_LENGTH) {
    return `La contraseña debe tener entre ${MIN_PASSWORD_LENGTH} y ${MAX_PASSWORD_LENGTH} caracteres.`;
  }
  return true;
}

export function normalizeOptionalPhone(value: string): string | undefined {
  if (value.trim().length === 0) {
    return undefined;
  }
  const stripped = value.replace(/[\s()-]+/g, '');
  return stripped.length > 0 ? stripped : undefined;
}

export function validateOptionalPhone(value: string): true | string {
  if (value.trim().length === 0) {
    return true;
  }
  const normalized = normalizeOptionalPhone(value);
  if (normalized === undefined || !E164_PHONE_PATTERN.test(normalized)) {
    return 'Ingresa un teléfono en formato internacional E.164 (ejemplo: +5491155550000).';
  }
  return true;
}

export function resolvePostAuthRedirect(roles: readonly Role[]): string {
  for (const entry of ROLE_REDIRECT_PRIORITY) {
    if (roles.includes(entry.role)) {
      return entry.path;
    }
  }
  return POST_AUTH_FALLBACK_PATH;
}
