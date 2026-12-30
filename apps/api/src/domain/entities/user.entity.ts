import { Role } from '../enums/role.enum';
import { UserError, type UserErrorCode } from '../errors/user.error';

export const REACTIVATION_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 16;
export const GENERIC_INVALID_CREDENTIALS_MESSAGE = 'Correo electrónico o contraseña inválidos';

export { UserError };
export type { UserErrorCode };

export interface ProfileInput {
  name?: unknown;
  lastName?: unknown;
  userName?: unknown;
  email?: unknown;
  phone?: unknown;
}

export interface ProfileChanges {
  name?: string;
  lastName?: string;
  userName?: string;
  email?: string;
  phone?: string | null;
  emailVerified?: false;
}

export interface UserProps {
  id: string;
  name: string;
  lastName: string;
  userName: string;
  email: string;
  phone: string | null;
  role: Role[];
  emailVerified: boolean;
  isActive: boolean;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const SELF_ASSIGNABLE_ROLES: ReadonlySet<Role> = new Set([Role.CUSTOMER, Role.TECHNICIAN]);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const E164_PHONE_PATTERN = /^\+[1-9]\d{6,14}$/;

export class User {
  public readonly id: string;
  public readonly name: string;
  public readonly lastName: string;
  public readonly userName: string;
  public readonly email: string;
  public readonly phone: string | null;
  public readonly role: Role[];
  public readonly emailVerified: boolean;
  public readonly isActive: boolean;
  public readonly deletedAt: Date | null;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  private constructor(props: UserProps) {
    this.id = props.id;
    this.name = props.name;
    this.lastName = props.lastName;
    this.userName = props.userName;
    this.email = props.email;
    this.phone = props.phone;
    this.role = [...props.role];
    this.emailVerified = props.emailVerified;
    this.isActive = props.isActive;
    this.deletedAt = props.deletedAt;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static reconstitute(props: UserProps): User {
    return new User(props);
  }

  static normalizeEmail(raw: unknown): string {
    if (typeof raw !== 'string') {
      throw new UserError('INVALID_EMAIL', 'El correo electrónico debe ser válido');
    }
    const normalized = raw.trim().toLowerCase();
    if (!normalized || normalized.length > 255 || !EMAIL_PATTERN.test(normalized)) {
      throw new UserError('INVALID_EMAIL', 'El correo electrónico debe ser válido');
    }
    return normalized;
  }

  static normalizeUserName(raw: unknown): string {
    if (typeof raw !== 'string') {
      throw new UserError('INVALID_USER_NAME', 'El nombre de usuario es obligatorio');
    }
    const normalized = raw.trim();
    if (!normalized || normalized.length > 50) {
      throw new UserError(
        'INVALID_USER_NAME',
        'El nombre de usuario debe tener entre 1 y 50 caracteres',
      );
    }
    return normalized;
  }

  static normalizeRequiredText(raw: unknown, field: string, maxLength: number): string {
    if (typeof raw !== 'string') {
      throw new UserError('INVALID_NAME', `El campo ${field} es obligatorio`);
    }
    const normalized = raw.trim();
    if (!normalized || normalized.length > maxLength) {
      throw new UserError(
        'INVALID_NAME',
        `El campo ${field} debe tener entre 1 y ${maxLength} caracteres`,
      );
    }
    return normalized;
  }

  static normalizePhone(raw: unknown): string | null {
    if (raw === undefined || raw === null) return null;
    if (typeof raw !== 'string') {
      throw new UserError('INVALID_PHONE', 'El teléfono debe ser un texto válido');
    }
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const normalized = trimmed.replace(/[\s()-]+/g, '');
    if (!E164_PHONE_PATTERN.test(normalized)) {
      throw new UserError(
        'INVALID_PHONE',
        'El teléfono debe estar en formato internacional E.164 (ej. +5491155550000)',
      );
    }
    return normalized;
  }

  static validateSelfAssignableRole(raw: unknown): Role {
    if (typeof raw !== 'string' || !SELF_ASSIGNABLE_ROLES.has(raw as Role)) {
      throw new UserError(
        'INVALID_ROLE',
        'Debes seleccionar un único rol válido (CUSTOMER o TECHNICIAN) durante el registro',
      );
    }
    return raw as Role;
  }

  static validateRegistrationRoles(raw: unknown): Role[] {
    if (!Array.isArray(raw) || raw.length !== 1) {
      throw new UserError(
        'INVALID_ROLE',
        'Debes seleccionar un único rol válido (CUSTOMER o TECHNICIAN) durante el registro',
      );
    }
    return [User.validateSelfAssignableRole(raw[0])];
  }

  static validatePasswordLength(raw: unknown): string {
    if (typeof raw !== 'string') {
      throw new UserError(
        'INVALID_PASSWORD_LENGTH',
        `La contraseña debe tener entre ${MIN_PASSWORD_LENGTH} y ${MAX_PASSWORD_LENGTH} caracteres`,
      );
    }
    if (raw.length < MIN_PASSWORD_LENGTH || raw.length > MAX_PASSWORD_LENGTH) {
      throw new UserError(
        'INVALID_PASSWORD_LENGTH',
        `La contraseña debe tener entre ${MIN_PASSWORD_LENGTH} y ${MAX_PASSWORD_LENGTH} caracteres`,
      );
    }
    return raw;
  }

  /** Validates a partial profile update and returns only the fields to persist. */
  buildProfileChanges(input: ProfileInput): ProfileChanges {
    const changes: ProfileChanges = {};
    if (input.name !== undefined) {
      changes.name = User.normalizeRequiredText(input.name, 'nombre', 100);
    }
    if (input.lastName !== undefined) {
      changes.lastName = User.normalizeRequiredText(input.lastName, 'apellido', 100);
    }
    if (input.userName !== undefined) {
      changes.userName = User.normalizeUserName(input.userName);
    }
    if (input.email !== undefined) {
      changes.email = User.normalizeEmail(input.email);
      // A new address has not been verified yet.
      if (changes.email !== this.email) changes.emailVerified = false;
    }
    if (input.phone !== undefined) {
      changes.phone = User.normalizePhone(input.phone);
    }
    if (Object.keys(changes).length === 0) {
      throw new UserError('EMPTY_PROFILE_UPDATE');
    }
    return changes;
  }

  isWithinReactivationWindow(now: Date = new Date()): boolean {
    if (!this.isActive || this.deletedAt === null) {
      return false;
    }
    return now.getTime() - this.deletedAt.getTime() <= REACTIVATION_WINDOW_MS;
  }

  canAuthenticate(now: Date = new Date()): boolean {
    if (!this.isActive) {
      return false;
    }
    if (this.deletedAt === null) {
      return true;
    }
    return this.isWithinReactivationWindow(now);
  }

  hasAnyRole(requiredRoles: readonly Role[]): boolean {
    if (requiredRoles.length === 0) {
      return true;
    }
    return requiredRoles.some((required) => this.role.includes(required));
  }
}
