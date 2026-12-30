import { User, REACTIVATION_WINDOW_MS } from '../../src/domain/entities/user.entity';
import { Role } from '../../src/domain/enums/role.enum';
import { UserRepository } from '../../src/domain/repositories/user.repository';
import {
  AuthHookError,
  normalizeAndValidateSignUpBody,
  normalizeIncomingAuthRequest,
  verifySignInEligibility,
  isUserEligibleForPasswordReset,
} from '../../src/infrastructure/services/auth.factory';

function makeUser(overrides: Partial<Parameters<typeof User.reconstitute>[0]> = {}): User {
  return User.reconstitute({
    id: 'user-1',
    name: 'Juan',
    lastName: 'Perez',
    userName: 'JuanPerez',
    email: 'juan@example.com',
    phone: null,
    role: [Role.CUSTOMER],
    emailVerified: false,
    isActive: true,
    deletedAt: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  });
}

function makeRepo(overrides: Partial<UserRepository> = {}): UserRepository {
  return {
    findById: jest.fn().mockResolvedValue(null),
    findAll: jest.fn().mockResolvedValue([]),
    save: jest.fn(async (user: User) => user),
    delete: jest.fn().mockResolvedValue(undefined),
    findActiveById: jest.fn().mockResolvedValue(null),
    findActiveByEmail: jest.fn().mockResolvedValue(null),
    findActiveByUserName: jest.fn().mockResolvedValue(null),
    updateProfile: jest.fn().mockResolvedValue(null),
    reactivateIfWithinWindow: jest.fn().mockResolvedValue(false),
    ...overrides,
  };
}

describe('auth factory business rules', () => {
  it('normalizes only email, trims userName, and validates single registration role and password (RN-13, RN-42)', async () => {
    const repo = makeRepo();
    const result = await normalizeAndValidateSignUpBody(
      {
        name: '  Juan  ',
        lastName: '  Perez ',
        userName: '  JuanPerez ',
        email: '  JUAN@Example.COM ',
        password: 'Password1',
        phone: '  +54 9 11 1234 ',
        role: [Role.TECHNICIAN],
      },
      repo,
    );

    expect(result).toEqual({
      name: 'Juan',
      lastName: 'Perez',
      userName: 'JuanPerez',
      email: 'juan@example.com',
      password: 'Password1',
      phone: '+549111234',
      role: [Role.TECHNICIAN],
    });
    expect(repo.findActiveByEmail).toHaveBeenCalledWith('juan@example.com');
    expect(repo.findActiveByUserName).toHaveBeenCalledWith('JuanPerez');
  });

  it('rejects duplicate active email or userName including soft-deleted accounts (RN-42)', async () => {
    const softDeleted = makeUser({ deletedAt: new Date() });
    await expect(
      normalizeAndValidateSignUpBody(
        {
          name: 'Ana',
          lastName: 'Test',
          userName: 'UniqueName',
          email: 'JUAN@example.com',
          password: 'Password1',
          role: [Role.CUSTOMER],
        },
        makeRepo({ findActiveByEmail: jest.fn().mockResolvedValue(softDeleted) }),
      ),
    ).rejects.toMatchObject({ status: 'CONFLICT' });

    await expect(
      normalizeAndValidateSignUpBody(
        {
          name: 'Ana',
          lastName: 'Test',
          userName: 'JuanPerez',
          email: 'other@example.com',
          password: 'Password1',
          role: [Role.CUSTOMER],
        },
        makeRepo({ findActiveByUserName: jest.fn().mockResolvedValue(softDeleted) }),
      ),
    ).rejects.toMatchObject({ status: 'CONFLICT' });
  });

  it('rejects privileged, empty, or multiple roles and invalid password lengths (RN-13)', async () => {
    const repo = makeRepo();
    for (const badRole of [
      [],
      [Role.SUPERVISOR],
      [Role.ADMINISTRATOR],
      [Role.CUSTOMER, Role.TECHNICIAN],
      [Role.CUSTOMER, Role.SUPERVISOR],
    ]) {
      await expect(
        normalizeAndValidateSignUpBody(
          {
            name: 'Ana',
            lastName: 'Test',
            userName: 'AnaTest',
            email: 'ana@example.com',
            password: 'Password1',
            role: badRole,
          },
          repo,
        ),
      ).rejects.toThrow(AuthHookError);
    }

    for (const badPassword of ['1234567', '12345678901234567']) {
      await expect(
        normalizeAndValidateSignUpBody(
          {
            name: 'Ana',
            lastName: 'Test',
            userName: 'AnaTest',
            email: 'ana@example.com',
            password: badPassword,
            role: [Role.CUSTOMER],
          },
          repo,
        ),
      ).rejects.toMatchObject({ status: 'BAD_REQUEST' });
    }
  });

  it('enforces generic 401 on login for missing, inactive, or >30d deleted users (RN-34, RN-35)', async () => {
    const now = new Date('2026-02-01T00:00:00.000Z');
    await expect(verifySignInEligibility('missing@example.com', makeRepo(), now)).rejects.toMatchObject({
      status: 'UNAUTHORIZED',
    });

    await expect(
      verifySignInEligibility(
        'inactive@example.com',
        makeRepo({ findActiveByEmail: jest.fn().mockResolvedValue(makeUser({ isActive: false })) }),
        now,
      ),
    ).rejects.toMatchObject({ status: 'UNAUTHORIZED' });

    const expired = makeUser({ deletedAt: new Date(now.getTime() - REACTIVATION_WINDOW_MS - 1) });
    await expect(
      verifySignInEligibility(
        'expired@example.com',
        makeRepo({ findActiveByEmail: jest.fn().mockResolvedValue(expired) }),
        now,
      ),
    ).rejects.toMatchObject({ status: 'UNAUTHORIZED' });

    const activeUnverified = makeUser({ emailVerified: false, deletedAt: null });
    await expect(
      verifySignInEligibility(
        'juan@example.com',
        makeRepo({ findActiveByEmail: jest.fn().mockResolvedValue(activeUnverified) }),
        now,
      ),
    ).resolves.toMatchObject({ shouldReactivate: false });

    const withinWindow = makeUser({ deletedAt: new Date(now.getTime() - REACTIVATION_WINDOW_MS) });
    await expect(
      verifySignInEligibility(
        'juan@example.com',
        makeRepo({ findActiveByEmail: jest.fn().mockResolvedValue(withinWindow) }),
        now,
      ),
    ).resolves.toMatchObject({ shouldReactivate: true });
  });

  it('blocks password reset token creation for missing, inactive, or >30d deleted users (CU-04)', async () => {
    const now = new Date('2026-02-01T00:00:00.000Z');
    expect(await isUserEligibleForPasswordReset('none@example.com', makeRepo(), now)).toBe(false);
    expect(
      await isUserEligibleForPasswordReset(
        'expired@example.com',
        makeRepo({
          findActiveByEmail: jest.fn().mockResolvedValue(
            makeUser({ deletedAt: new Date(now.getTime() - REACTIVATION_WINDOW_MS - 1) }),
          ),
        }),
        now,
      ),
    ).toBe(false);
    expect(
      await isUserEligibleForPasswordReset(
        'active@example.com',
        makeRepo({ findActiveByEmail: jest.fn().mockResolvedValue(makeUser()) }),
        now,
      ),
    ).toBe(true);
  });

  it('maps snake_case auth request fields, wraps single role string into array, and rejects arrays or camelCase', async () => {
    const signUpReq = new Request('http://localhost:3000/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: ' Ana ',
        last_name: ' Gomez ',
        user_name: ' AnaGomez ',
        email: ' ANA@Example.com ',
        password: 'Password1',
        role: Role.CUSTOMER,
      }),
    });
    const mapped = await normalizeIncomingAuthRequest(signUpReq);
    expect('request' in mapped).toBe(true);
    if ('request' in mapped) {
      expect(await mapped.request.json()).toEqual({
        name: 'Ana',
        lastName: 'Gomez',
        userName: 'AnaGomez',
        email: 'ana@example.com',
        password: 'Password1',
        role: [Role.CUSTOMER],
      });
    }

    const arrayRoleReq = new Request('http://localhost:3000/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Ana',
        last_name: 'Gomez',
        user_name: 'AnaGomez',
        email: 'ana@example.com',
        password: 'Password1',
        role: [Role.CUSTOMER],
      }),
    });
    const arrayRejected = await normalizeIncomingAuthRequest(arrayRoleReq);
    expect('errorResponse' in arrayRejected).toBe(true);
    if ('errorResponse' in arrayRejected) {
      expect(arrayRejected.errorResponse.status).toBe(400);
    }

    const camelReq = new Request('http://localhost:3000/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ lastName: 'Gomez', userName: 'AnaGomez' }),
    });
    const rejected = await normalizeIncomingAuthRequest(camelReq);
    expect('errorResponse' in rejected).toBe(true);
    if ('errorResponse' in rejected) {
      expect(rejected.errorResponse.status).toBe(400);
    }

    const resetReq = new Request('http://localhost:3000/api/auth/reset-password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: 'abc', new_password: 'NewPassword1' }),
    });
    const mappedReset = await normalizeIncomingAuthRequest(resetReq);
    expect('request' in mappedReset).toBe(true);
    if ('request' in mappedReset) {
      expect(await mappedReset.request.json()).toEqual({
        token: 'abc',
        newPassword: 'NewPassword1',
      });
    }
  });

  it('requires a valid email on request-password-reset and normalizes it', async () => {
    for (const payload of [{}, { email: '' }, { email: 'not-an-email' }]) {
      const req = new Request('http://localhost:3000/api/auth/request-password-reset', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await normalizeIncomingAuthRequest(req);
      expect('errorResponse' in result).toBe(true);
      if ('errorResponse' in result) {
        expect(result.errorResponse.status).toBe(400);
        const body = (await result.errorResponse.json()) as { code: string };
        expect(body.code).toBe('INVALID_EMAIL');
      }
    }

    const validReq = new Request('http://localhost:3000/api/auth/request-password-reset', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: ' MIA@Example.com ' }),
    });
    const validResult = await normalizeIncomingAuthRequest(validReq);
    expect('request' in validResult).toBe(true);
    if ('request' in validResult) {
      expect(await validResult.request.json()).toEqual({ email: 'mia@example.com' });
    }
  });
});
