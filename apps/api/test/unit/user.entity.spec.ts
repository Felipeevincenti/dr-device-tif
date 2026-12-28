import { User, UserError, REACTIVATION_WINDOW_MS } from '../../src/domain/entities/user.entity';
import { Role } from '../../src/domain/enums/role.enum';

describe('User domain entity', () => {
  const baseProps = () => ({
    id: 'user-1',
    name: 'Ana',
    lastName: 'Gomez',
    userName: 'AnaGomez',
    email: 'ana@example.com',
    phone: null as string | null,
    role: [Role.CUSTOMER],
    emailVerified: false,
    isActive: true,
    deletedAt: null as Date | null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  });

  describe('normalizeEmail and normalizeUserName (RN-42)', () => {
    it('trims and lowercases only email while preserving userName casing', () => {
      expect(User.normalizeEmail('  Ana.Gomez@Example.COM  ')).toBe('ana.gomez@example.com');
      expect(User.normalizeUserName('  AnaGomez  ')).toBe('AnaGomez');
    });

    it('rejects empty normalized email or userName', () => {
      expect(() => User.normalizeEmail('   ')).toThrow(UserError);
      expect(() => User.normalizeUserName('   ')).toThrow(UserError);
    });
  });

  describe('validateSelfAssignableRole and validateRegistrationRoles (RN-13, RN-39)', () => {
    it('accepts a single CUSTOMER or TECHNICIAN string during registration', () => {
      expect(User.validateSelfAssignableRole(Role.CUSTOMER)).toBe(Role.CUSTOMER);
      expect(User.validateSelfAssignableRole(Role.TECHNICIAN)).toBe(Role.TECHNICIAN);
      expect(User.validateRegistrationRoles([Role.CUSTOMER])).toEqual([Role.CUSTOMER]);
      expect(User.validateRegistrationRoles([Role.TECHNICIAN])).toEqual([Role.TECHNICIAN]);
    });

    it('rejects arrays, SUPERVISOR, ADMINISTRATOR, empty, and unknown roles during registration', () => {
      expect(() => User.validateSelfAssignableRole([Role.CUSTOMER])).toThrow(UserError);
      expect(() => User.validateSelfAssignableRole([Role.CUSTOMER, Role.TECHNICIAN])).toThrow(
        UserError,
      );
      expect(() => User.validateSelfAssignableRole('')).toThrow(UserError);
      expect(() => User.validateSelfAssignableRole(Role.SUPERVISOR)).toThrow(UserError);
      expect(() => User.validateSelfAssignableRole(Role.ADMINISTRATOR)).toThrow(UserError);
      expect(() => User.validateSelfAssignableRole('UNKNOWN')).toThrow(UserError);
      expect(() => User.validateRegistrationRoles([])).toThrow(UserError);
      expect(() => User.validateRegistrationRoles([Role.CUSTOMER, Role.TECHNICIAN])).toThrow(
        UserError,
      );
      expect(() => User.validateRegistrationRoles([Role.SUPERVISOR])).toThrow(UserError);
    });
  });

  describe('validatePasswordLength (CU-01)', () => {
    it('accepts passwords between 8 and 16 characters inclusive', () => {
      expect(() => User.validatePasswordLength('12345678')).not.toThrow();
      expect(() => User.validatePasswordLength('1234567890123456')).not.toThrow();
    });

    it('rejects passwords shorter than 8 or longer than 16 characters', () => {
      expect(() => User.validatePasswordLength('1234567')).toThrow(UserError);
      expect(() => User.validatePasswordLength('12345678901234567')).toThrow(UserError);
    });
  });

  describe('reactivation window and authentication (RN-34, RN-35)', () => {
    const now = new Date('2026-02-01T12:00:00.000Z');

    it('allows active non-deleted users to authenticate without reactivation', () => {
      const user = User.reconstitute(baseProps());
      expect(user.isWithinReactivationWindow(now)).toBe(false);
      expect(user.canAuthenticate(now)).toBe(true);
    });

    it('allows soft-deleted active users at or within exactly 30 days to reactivate and authenticate', () => {
      const atExactLimit = new Date(now.getTime() - REACTIVATION_WINDOW_MS);
      const user = User.reconstitute({ ...baseProps(), deletedAt: atExactLimit });
      expect(user.isWithinReactivationWindow(now)).toBe(true);
      expect(user.canAuthenticate(now)).toBe(true);
    });

    it('denies soft-deleted users strictly past 30 days even if isActive is still true', () => {
      const expired = new Date(now.getTime() - REACTIVATION_WINDOW_MS - 1);
      const user = User.reconstitute({ ...baseProps(), deletedAt: expired });
      expect(user.isWithinReactivationWindow(now)).toBe(false);
      expect(user.canAuthenticate(now)).toBe(false);
    });

    it('denies inactive users regardless of deletedAt', () => {
      const user = User.reconstitute({ ...baseProps(), isActive: false, deletedAt: null });
      expect(user.canAuthenticate(now)).toBe(false);
      const softDeletedInactive = User.reconstitute({
        ...baseProps(),
        isActive: false,
        deletedAt: new Date(now.getTime() - 1000),
      });
      expect(softDeletedInactive.isWithinReactivationWindow(now)).toBe(false);
      expect(softDeletedInactive.canAuthenticate(now)).toBe(false);
    });
  });

  describe('normalizePhone (E.164)', () => {
    it('returns null when phone is omitted, null, or blank', () => {
      expect(User.normalizePhone(undefined)).toBeNull();
      expect(User.normalizePhone(null)).toBeNull();
      expect(User.normalizePhone('   ')).toBeNull();
    });

    it('strips spaces, hyphens, and parentheses and returns E.164', () => {
      expect(User.normalizePhone('+5491155550000')).toBe('+5491155550000');
      expect(User.normalizePhone('  +54 (9) 11 5555-0000  ')).toBe('+5491155550000');
      expect(User.normalizePhone('+1-202-555-0199')).toBe('+12025550199');
    });

    it('rejects non-E.164 phone numbers', () => {
      expect(() => User.normalizePhone('1155550000')).toThrow(UserError);
      expect(() => User.normalizePhone('+05491155550000')).toThrow(UserError);
      expect(() => User.normalizePhone('+123456')).toThrow(UserError);
      expect(() => User.normalizePhone('+1234567890123456')).toThrow(UserError);
      expect(() => User.normalizePhone('+54 9 11 abc-0000')).toThrow(UserError);
    });
  });

  describe('hasAnyRole (RN-39)', () => {
    it('uses OR semantics and returns true when requiredRoles is empty', () => {
      const user = User.reconstitute({ ...baseProps(), role: [Role.TECHNICIAN] });
      expect(user.hasAnyRole([])).toBe(true);
      expect(user.hasAnyRole([Role.CUSTOMER, Role.TECHNICIAN])).toBe(true);
      expect(user.hasAnyRole([Role.SUPERVISOR, Role.ADMINISTRATOR])).toBe(false);
    });
  });
});
