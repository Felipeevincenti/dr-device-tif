import { DomainError, type DomainErrorCategory } from './domain.error';

export type UserErrorCode =
  | 'INVALID_EMAIL'
  | 'INVALID_USER_NAME'
  | 'INVALID_NAME'
  | 'INVALID_PHONE'
  | 'INVALID_ROLE'
  | 'INVALID_PASSWORD_LENGTH'
  | 'CURRENT_PASSWORD_REQUIRED'
  | 'INVALID_PASSWORD'
  | 'INVALID_PROFILE_BODY'
  | 'NON_EDITABLE_PROFILE_FIELD'
  | 'EMPTY_PROFILE_UPDATE'
  | 'USER_NOT_FOUND'
  | 'USER_HAS_ACTIVE_JOBS'
  | 'EMAIL_ALREADY_EXISTS'
  | 'USER_NAME_ALREADY_EXISTS';

const USER_ERROR_META: Readonly<
  Record<UserErrorCode, { category: DomainErrorCategory; message: string }>
> = {
  INVALID_EMAIL: { category: 'VALIDATION', message: 'El correo electrónico debe ser válido' },
  INVALID_USER_NAME: { category: 'VALIDATION', message: 'El nombre de usuario es obligatorio' },
  INVALID_NAME: { category: 'VALIDATION', message: 'El nombre y el apellido son obligatorios' },
  INVALID_PHONE: { category: 'VALIDATION', message: 'El teléfono no es válido' },
  INVALID_ROLE: { category: 'VALIDATION', message: 'El rol no es válido' },
  INVALID_PASSWORD_LENGTH: {
    category: 'VALIDATION',
    message: 'La longitud de la contraseña no es válida',
  },
  CURRENT_PASSWORD_REQUIRED: {
    category: 'VALIDATION',
    message: 'Debes ingresar tu contraseña actual para cambiar el correo electrónico',
  },
  INVALID_PASSWORD: { category: 'VALIDATION', message: 'La contraseña actual es incorrecta' },
  INVALID_PROFILE_BODY: {
    category: 'VALIDATION',
    message: 'El cuerpo de la solicitud debe ser un objeto JSON válido',
  },
  NON_EDITABLE_PROFILE_FIELD: {
    category: 'VALIDATION',
    message: 'La solicitud incluye campos que no se pueden editar',
  },
  EMPTY_PROFILE_UPDATE: {
    category: 'VALIDATION',
    message: 'Se debe proporcionar al menos un campo para actualizar el perfil',
  },
  USER_NOT_FOUND: { category: 'NOT_FOUND', message: 'No se encontró el usuario' },
  USER_HAS_ACTIVE_JOBS: {
    category: 'CONFLICT',
    message: 'No puedes darte de baja mientras tengas trabajos en curso',
  },
  EMAIL_ALREADY_EXISTS: {
    category: 'CONFLICT',
    message: 'El correo electrónico ya está registrado',
  },
  USER_NAME_ALREADY_EXISTS: {
    category: 'CONFLICT',
    message: 'El nombre de usuario ya está registrado',
  },
};

export class UserError extends DomainError {
  constructor(code: UserErrorCode, message?: string) {
    const meta = USER_ERROR_META[code];
    super(code, message ?? meta.message, meta.category);
  }
}
