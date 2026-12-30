import { describe, expect, it } from 'vitest';
import { Role } from '@/enums/role.enum';
import {
  normalizeOptionalPhone,
  resolvePostAuthRedirect,
  validateEmail,
  validateOptionalPhone,
  validatePassword,
  validateRequiredText,
  validateUserName,
} from '@/lib/auth-validation';

describe('auth-validation', () => {
  it('validates required text respecting trim and max length', () => {
    expect(validateRequiredText('   ', 'El nombre')).toBe(
      'El nombre es obligatorio.',
    );
    expect(validateRequiredText('Laura', 'El nombre')).toBe(true);
    expect(validateRequiredText('a'.repeat(101), 'El nombre', 100)).toBe(
      'El nombre no puede superar los 100 caracteres.',
    );
  });

  it('validates user_name between 1 and 50 trimmed characters', () => {
    expect(validateUserName('  ')).toBe(
      'El nombre de usuario es obligatorio.',
    );
    expect(validateUserName('LauraDev')).toBe(true);
    expect(validateUserName('u'.repeat(51))).toBe(
      'El nombre de usuario no puede superar los 50 caracteres.',
    );
  });

  it('validates email format and max length', () => {
    expect(validateEmail('')).toBe('El correo electrónico es obligatorio.');
    expect(validateEmail('correo-invalido')).toBe(
      'Ingresa un correo electrónico válido (ejemplo: tu@correo.com).',
    );
    expect(validateEmail(`${'a'.repeat(250)}@example.com`)).toBe(
      'El correo electrónico no puede superar los 255 caracteres.',
    );
    expect(validateEmail('  Laura@Example.com  ')).toBe(true);
  });

  it('validates password length between 8 and 16 characters', () => {
    expect(validatePassword('')).toBe('La contraseña es obligatoria.');
    expect(validatePassword('1234567')).toBe(
      'La contraseña debe tener entre 8 y 16 caracteres.',
    );
    expect(validatePassword('12345678901234567')).toBe(
      'La contraseña debe tener entre 8 y 16 caracteres.',
    );
    expect(validatePassword('12345678')).toBe(true);
    expect(validatePassword('1234567890123456')).toBe(true);
  });

  it('normalizes and validates optional E.164 phone numbers', () => {
    expect(normalizeOptionalPhone('')).toBeUndefined();
    expect(normalizeOptionalPhone('   ')).toBeUndefined();
    expect(normalizeOptionalPhone('+54 (911) 5555-0000')).toBe('+5491155550000');

    expect(validateOptionalPhone('')).toBe(true);
    expect(validateOptionalPhone('   ')).toBe(true);
    expect(validateOptionalPhone('+54 (911) 5555-0000')).toBe(true);
    expect(validateOptionalPhone('1155550000')).toBe(
      'Ingresa un teléfono en formato internacional E.164 (ejemplo: +5491155550000).',
    );
    expect(validateOptionalPhone('+0123456789')).toBe(
      'Ingresa un teléfono en formato internacional E.164 (ejemplo: +5491155550000).',
    );
    expect(validateOptionalPhone('---')).toBe(
      'Ingresa un teléfono en formato internacional E.164 (ejemplo: +5491155550000).',
    );
  });

  it('resolves post-auth redirect target by role priority', () => {
    expect(resolvePostAuthRedirect([])).toBe('/');
    expect(resolvePostAuthRedirect([Role.CUSTOMER])).toBe('/orders');
    expect(resolvePostAuthRedirect([Role.TECHNICIAN])).toBe('/technician/orders');
    expect(resolvePostAuthRedirect([Role.SUPERVISOR])).toBe(
      '/supervisor/certifications',
    );
    expect(resolvePostAuthRedirect([Role.ADMINISTRATOR])).toBe('/admin/users');
    expect(resolvePostAuthRedirect([Role.CUSTOMER, Role.TECHNICIAN])).toBe(
      '/technician/orders',
    );
    expect(resolvePostAuthRedirect([Role.TECHNICIAN, Role.SUPERVISOR])).toBe(
      '/supervisor/certifications',
    );
    expect(
      resolvePostAuthRedirect([
        Role.CUSTOMER,
        Role.SUPERVISOR,
        Role.ADMINISTRATOR,
      ]),
    ).toBe('/admin/users');
  });
});
