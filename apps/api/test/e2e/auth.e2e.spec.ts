import { Body, Controller, Get, type INestApplication, Post, UseGuards } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import request from 'supertest';
import type { DataSource } from 'typeorm';
import type { AuthenticatedUserDto } from '../../src/application/dtos/auth/authenticated-user.dto';
import {
  GENERIC_INVALID_CREDENTIALS_MESSAGE,
  REACTIVATION_WINDOW_MS,
} from '../../src/domain/entities/user.entity';
import { Role } from '../../src/domain/enums/role.enum';
import { createDataSource } from '../../src/infrastructure/database/data-source';
import { TYPEORM_DATA_SOURCE } from '../../src/infrastructure/persistence/typeorm/repositories/user.repository';
import {
  AUTH_INSTANCE,
  AUTH_MODULES,
  GENERIC_PASSWORD_RESET_MESSAGE,
  PASSWORD_RESET_CALLBACK,
  type PasswordResetPayload,
} from '../../src/infrastructure/services/auth.factory';
import type {
  BetterAuthInstance,
  BetterAuthModules,
} from '../../src/infrastructure/services/better-auth-loader.service';
import { configureHttpApp } from '../../src/main';
import { CurrentUser } from '../../src/presentation/http/decorators/current-user.decorator';
import { Roles } from '../../src/presentation/http/decorators/roles.decorator';
import { AuthGuard } from '../../src/presentation/http/guards/auth.guard';
import { RolesGuard } from '../../src/presentation/http/guards/roles.guard';
import { AuthModule } from '../../src/presentation/http/modules/auth.module';

jest.setTimeout(180_000);

const FRONTEND_URL = 'http://localhost:3001';
const AUTH_ORIGIN = 'http://localhost:3000';

@Controller('test-protected')
class TestProtectedController {
  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: AuthenticatedUserDto): AuthenticatedUserDto {
    return user;
  }

  @Get('admin')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.ADMINISTRATOR)
  adminOnly(): { ok: boolean } {
    return { ok: true };
  }

  @Get('customer-or-supervisor')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER, Role.SUPERVISOR)
  customerOrSupervisor(): { ok: boolean } {
    return { ok: true };
  }

  @Post('echo')
  echo(@Body() body: Record<string, unknown>): Record<string, unknown> {
    return body;
  }
}

function extractCookies(header: string | string[] | undefined): string[] {
  if (!header) return [];
  return Array.isArray(header) ? header : [header];
}

function cookieHeader(setCookies: string[]): string {
  return setCookies.map((c) => c.split(';')[0]).join('; ');
}

function assertNoSecrets(payload: unknown): void {
  const serialized = JSON.stringify(payload);
  expect(serialized).not.toContain('"password"');
  expect(serialized).not.toContain('"accessToken"');
  expect(serialized).not.toContain('"refreshToken"');
  expect(serialized).not.toContain('"idToken"');
}

describe('Auth E2E API (CU-01..CU-04, RN-13, RN-34, RN-35, RN-42)', () => {
  let container: StartedPostgreSqlContainer;
  let dataSource: DataSource;
  let app: INestApplication;
  const capturedResets: PasswordResetPayload[] = [];
  const savedEnv = {
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    FRONTEND_URL: process.env.FRONTEND_URL,
    NODE_ENV: process.env.NODE_ENV,
  };

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:17-alpine')
      .withDatabase('dr_device_auth_e2e')
      .start();
    dataSource = createDataSource({
      host: container.getHost(),
      port: container.getPort(),
      user: container.getUsername(),
      password: container.getPassword(),
      name: container.getDatabase(),
    });
    await dataSource.initialize();
    await dataSource.runMigrations();

    process.env.BETTER_AUTH_SECRET = 'test-secret-key-with-more-than-thirty-two-characters';
    process.env.BETTER_AUTH_URL = AUTH_ORIGIN;
    process.env.FRONTEND_URL = FRONTEND_URL;
    process.env.NODE_ENV = 'test';

    const moduleRef = await Test.createTestingModule({
      imports: [AuthModule],
      controllers: [TestProtectedController],
    })
      .overrideProvider(TYPEORM_DATA_SOURCE)
      .useValue(dataSource)
      .overrideProvider(PASSWORD_RESET_CALLBACK)
      .useValue(async (payload: PasswordResetPayload) => {
        capturedResets.push(payload);
      })
      .compile();

    app = moduleRef.createNestApplication({ bodyParser: false });
    const auth = app.get<BetterAuthInstance>(AUTH_INSTANCE);
    const modules = app.get<BetterAuthModules>(AUTH_MODULES);
    configureHttpApp(app, auth, modules, FRONTEND_URL);
    await app.init();
  });

  afterAll(async () => {
    if (app) await app.close();
    if (dataSource?.isInitialized) await dataSource.destroy();
    if (container) await container.stop();
    process.env.BETTER_AUTH_SECRET = savedEnv.BETTER_AUTH_SECRET;
    process.env.BETTER_AUTH_URL = savedEnv.BETTER_AUTH_URL;
    process.env.FRONTEND_URL = savedEnv.FRONTEND_URL;
    process.env.NODE_ENV = savedEnv.NODE_ENV;
  });

  beforeEach(() => {
    capturedResets.length = 0;
  });

  const server = () => app.getHttpServer();

  it('registers a user with single role string, normalized email, trimmed user_name, HttpOnly cookie, and no leaked secrets (CU-01)', async () => {
    const res = await request(server())
      .post('/api/auth/sign-up/email')
      .set('Origin', FRONTEND_URL)
      .send({
        name: '  Ana  ',
        last_name: '  Gomez  ',
        user_name: '  AnaGomez  ',
        email: '  Ana.Gomez@Example.COM  ',
        password: 'Password1',
        phone: '  +54 9 11 5555-0000 ',
        role: Role.CUSTOMER,
      });

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(FRONTEND_URL);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    assertNoSecrets(res.body);
    expect(res.body.user).toMatchObject({
      name: 'Ana',
      lastName: 'Gomez',
      userName: 'AnaGomez',
      email: 'ana.gomez@example.com',
      phone: '+5491155550000',
      role: [Role.CUSTOMER],
      emailVerified: false,
    });
    const cookies = extractCookies(res.headers['set-cookie']);
    expect(cookies.length).toBeGreaterThan(0);
    expect(
      cookies.some(
        (c) =>
          c.startsWith('dr-device.session_token=') &&
          /HttpOnly/i.test(c) &&
          /SameSite=Lax/i.test(c),
      ),
    ).toBe(true);

    // Ensure non-auth JSON routes still parse request bodies with bodyParser: false.
    const echo = await request(server()).post('/api/test-protected/echo').send({ ping: 'pong' });
    expect(echo.status).toBe(201);
    expect(echo.body).toEqual({ ping: 'pong' });
  });

  it('rejects duplicate email/user_name, camelCase fields, forbidden roles, and out-of-range passwords (RN-13, RN-42)', async () => {
    const camelRejected = await request(server())
      .post('/api/auth/sign-up/email')
      .set('Origin', FRONTEND_URL)
      .send({
        name: 'Camel',
        lastName: 'Case',
        userName: 'CamelCase',
        email: 'camel@example.com',
        password: 'Password1',
        role: [Role.CUSTOMER],
      });
    expect(camelRejected.status).toBe(400);
    expect(camelRejected.body).toMatchObject({
      statusCode: 400,
      code: 'BAD_REQUEST',
      path: '/api/auth/sign-up/email',
      timestamp: expect.any(String),
    });

    const dupEmail = await request(server())
      .post('/api/auth/sign-up/email')
      .set('Origin', FRONTEND_URL)
      .send({
        name: 'Other',
        last_name: 'Person',
        user_name: 'OtherName',
        email: 'ANA.GOMEZ@example.com',
        password: 'Password1',
        role: Role.CUSTOMER,
      });
    expect(dupEmail.status).toBe(409);

    const dupUserName = await request(server())
      .post('/api/auth/sign-up/email')
      .set('Origin', FRONTEND_URL)
      .send({
        name: 'Other',
        last_name: 'Person',
        user_name: 'AnaGomez',
        email: 'other@example.com',
        password: 'Password1',
        role: Role.CUSTOMER,
      });
    expect(dupUserName.status).toBe(409);

    for (const forbiddenRole of [
      Role.SUPERVISOR,
      Role.ADMINISTRATOR,
      [Role.CUSTOMER],
      [Role.CUSTOMER, Role.TECHNICIAN],
      '',
    ]) {
      const badRole = await request(server())
        .post('/api/auth/sign-up/email')
        .set('Origin', FRONTEND_URL)
        .send({
          name: 'Role',
          last_name: 'Test',
          user_name: 'RoleTestUser',
          email: 'roletest@example.com',
          password: 'Password1',
          role: forbiddenRole,
        });
      expect(badRole.status).toBe(400);
    }

    const badPhone = await request(server())
      .post('/api/auth/sign-up/email')
      .set('Origin', FRONTEND_URL)
      .send({
        name: 'Phone',
        last_name: 'Test',
        user_name: 'PhoneTestUser',
        email: 'phonetest@example.com',
        password: 'Password1',
        phone: '1155550000',
        role: Role.CUSTOMER,
      });
    expect(badPhone.status).toBe(400);
    expect(badPhone.body).toMatchObject({
      statusCode: 400,
      code: 'INVALID_PHONE',
      path: '/api/auth/sign-up/email',
    });

    for (const badPassword of ['1234567', '12345678901234567']) {
      const badPass = await request(server())
        .post('/api/auth/sign-up/email')
        .set('Origin', FRONTEND_URL)
        .send({
          name: 'Pass',
          last_name: 'Test',
          user_name: 'PassTestUser',
          email: 'passtest@example.com',
          password: badPassword,
          role: Role.CUSTOMER,
        });
      expect(badPass.status).toBe(400);
    }
  });

  it('allows login with unverified email, returns reactivated=false, and enforces AuthGuard/RolesGuard (CU-02, CU-03)', async () => {
    const wrong = await request(server())
      .post('/api/auth/sign-in/email')
      .set('Origin', FRONTEND_URL)
      .send({ email: 'ana.gomez@example.com', password: 'WrongPassword' });
    expect(wrong.status).toBe(401);
    expect(wrong.body).toMatchObject({
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
      message: GENERIC_INVALID_CREDENTIALS_MESSAGE,
      path: '/api/auth/sign-in/email',
      timestamp: expect.any(String),
    });

    const wrongTooLong = await request(server())
      .post('/api/auth/sign-in/email')
      .set('Origin', FRONTEND_URL)
      .send({ email: 'ana.gomez@example.com', password: 'ThisWrongPasswordIsMuchTooLong123' });
    expect(wrongTooLong.status).toBe(401);
    expect(wrongTooLong.body).toMatchObject({
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
      message: GENERIC_INVALID_CREDENTIALS_MESSAGE,
      path: '/api/auth/sign-in/email',
    });

    const unknown = await request(server())
      .post('/api/auth/sign-in/email')
      .set('Origin', FRONTEND_URL)
      .send({ email: 'nobody@example.com', password: 'Password1' });
    expect(unknown.status).toBe(401);
    expect(unknown.body).toMatchObject({
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
      message: GENERIC_INVALID_CREDENTIALS_MESSAGE,
      path: '/api/auth/sign-in/email',
    });

    const login = await request(server())
      .post('/api/auth/sign-in/email')
      .set('Origin', FRONTEND_URL)
      .send({ email: '  ANA.GOMEZ@example.com  ', password: 'Password1' });
    expect(login.status).toBe(200);
    expect(login.body.reactivated).toBe(false);
    expect(login.body.user.emailVerified).toBe(false);
    assertNoSecrets(login.body);

    const cookies = cookieHeader(extractCookies(login.headers['set-cookie']));

    const noAuth = await request(server()).get('/api/test-protected/me');
    expect(noAuth.status).toBe(401);
    expect(noAuth.body).toMatchObject({
      statusCode: 401,
      code: 'UNAUTHORIZED',
      path: '/api/test-protected/me',
      timestamp: expect.any(String),
    });

    const me = await request(server()).get('/api/test-protected/me').set('Cookie', cookies);
    expect(me.status).toBe(200);
    expect(me.body.email).toBe('ana.gomez@example.com');
    expect(me.body.role).toEqual([Role.CUSTOMER]);
    expect(me.body.emailVerified).toBe(false);
    assertNoSecrets(me.body);

    const adminForbidden = await request(server())
      .get('/api/test-protected/admin')
      .set('Cookie', cookies);
    expect(adminForbidden.status).toBe(403);
    expect(adminForbidden.body).toMatchObject({
      statusCode: 403,
      code: 'FORBIDDEN',
      path: '/api/test-protected/admin',
      timestamp: expect.any(String),
    });

    const customerAllowed = await request(server())
      .get('/api/test-protected/customer-or-supervisor')
      .set('Cookie', cookies);
    expect(customerAllowed.status).toBe(200);

    // Promote user in DB to verify ADMINISTRATOR access.
    await dataSource.query(
      "UPDATE users SET role = ARRAY['CUSTOMER', 'ADMINISTRATOR']::role[] WHERE email = 'ana.gomez@example.com'",
    );
    const adminAllowed = await request(server())
      .get('/api/test-protected/admin')
      .set('Cookie', cookies);
    expect(adminAllowed.status).toBe(200);

    // Logout invalidates session and clears access.
    const logout = await request(server())
      .post('/api/auth/sign-out')
      .set('Origin', FRONTEND_URL)
      .set('Cookie', cookies)
      .send({});
    expect(logout.status).toBe(200);

    const afterLogout = await request(server()).get('/api/test-protected/me').set('Cookie', cookies);
    expect(afterLogout.status).toBe(401);
  });

  it('handles 30-day soft-delete reactivation without restoring canceled records and rejects >30d or inactive accounts (RN-34, RN-35, RN-42)', async () => {
    const reg = await request(server())
      .post('/api/auth/sign-up/email')
      .set('Origin', FRONTEND_URL)
      .send({
        name: 'Leo',
        last_name: 'Tech',
        user_name: 'LeoTech',
        email: 'leo@example.com',
        password: 'Password1',
        role: Role.TECHNICIAN,
      });
    expect(reg.status).toBe(200);
    const userId = reg.body.user.id as string;
    await dataSource.query(
      "UPDATE users SET role = ARRAY['CUSTOMER', 'TECHNICIAN']::role[] WHERE id = $1",
      [userId],
    );

    const [cat]: Array<{ id: string }> = await dataSource.query(
      "INSERT INTO categories (name) VALUES ('Auth Test Category') RETURNING id",
    );
    const [order]: Array<{ id: string }> = await dataSource.query(
      "INSERT INTO orders (customer_id, category_id, title, description, status, canceled_at) VALUES ($1, $2, 'Canceled order', 'desc', 'CANCELED', now()) RETURNING id",
      [userId, cat.id],
    );
    const [offer]: Array<{ id: string }> = await dataSource.query(
      "INSERT INTO offers (technician_id, order_id, price, status, canceled_at) VALUES ($1, $2, 50, 'CANCELED', now()) RETURNING id",
      [userId, order.id],
    );
    const [account]: Array<{ id: string }> = await dataSource.query(
      "INSERT INTO provider_accounts (technician_id, provider, external_provider_account_id, status) VALUES ($1, 'MERCADO_PAGO', 'ext-leo-1', 'DISCONNECTED') RETURNING id",
      [userId],
    );

    // Soft-delete within 30 days.
    await dataSource.query("UPDATE users SET deleted_at = now() - interval '10 days' WHERE id = $1", [
      userId,
    ]);

    // Email and userName remain reserved during 30-day window (RN-42).
    const dupDuringWindow = await request(server())
      .post('/api/auth/sign-up/email')
      .set('Origin', FRONTEND_URL)
      .send({
        name: 'Dup',
        last_name: 'User',
        user_name: 'UniqueLeo',
        email: 'leo@example.com',
        password: 'Password1',
        role: Role.CUSTOMER,
      });
    expect(dupDuringWindow.status).toBe(409);

    // Wrong password must NOT reactivate the account.
    const wrongWhileDeleted = await request(server())
      .post('/api/auth/sign-in/email')
      .set('Origin', FRONTEND_URL)
      .send({ email: 'leo@example.com', password: 'WrongPassword' });
    expect(wrongWhileDeleted.status).toBe(401);
    const [stillDeleted]: Array<{ deleted_at: Date | null }> = await dataSource.query(
      'SELECT deleted_at FROM users WHERE id = $1',
      [userId],
    );
    expect(stillDeleted.deleted_at).not.toBeNull();

    // Correct password reactivates and returns reactivated=true without restoring canceled state.
    const reactivated = await request(server())
      .post('/api/auth/sign-in/email')
      .set('Origin', FRONTEND_URL)
      .send({ email: 'leo@example.com', password: 'Password1' });
    expect(reactivated.status).toBe(200);
    expect(reactivated.body.reactivated).toBe(true);

    const [clearedUser]: Array<{ deleted_at: Date | null }> = await dataSource.query(
      'SELECT deleted_at FROM users WHERE id = $1',
      [userId],
    );
    expect(clearedUser.deleted_at).toBeNull();
    const [orderRow]: Array<{ status: string }> = await dataSource.query(
      'SELECT status FROM orders WHERE id = $1',
      [order.id],
    );
    const [offerRow]: Array<{ status: string }> = await dataSource.query(
      'SELECT status FROM offers WHERE id = $1',
      [offer.id],
    );
    const [accountRow]: Array<{ status: string }> = await dataSource.query(
      'SELECT status FROM provider_accounts WHERE id = $1',
      [account.id],
    );
    expect(orderRow.status).toBe('CANCELED');
    expect(offerRow.status).toBe('CANCELED');
    expect(accountRow.status).toBe('DISCONNECTED');

    // Past 30-day window: generic 401 and stays deleted.
    const expiredAt = new Date(Date.now() - REACTIVATION_WINDOW_MS - 60_000);
    await dataSource.query('UPDATE users SET deleted_at = $1 WHERE id = $2', [expiredAt, userId]);

    const expiredLogin = await request(server())
      .post('/api/auth/sign-in/email')
      .set('Origin', FRONTEND_URL)
      .send({ email: 'leo@example.com', password: 'Password1' });
    expect(expiredLogin.status).toBe(401);
    expect(expiredLogin.body.message).toBe(GENERIC_INVALID_CREDENTIALS_MESSAGE);

    // Existing session cookie must also be rejected while deleted_at is set.
    const oldCookie = cookieHeader(extractCookies(reactivated.headers['set-cookie']));
    const guardWhileDeleted = await request(server())
      .get('/api/test-protected/me')
      .set('Cookie', oldCookie);
    expect(guardWhileDeleted.status).toBe(401);

    // Mark inactive (RN-35): cannot sign in, and email/userName can be reused for a new account.
    await dataSource.query('UPDATE users SET is_active = false WHERE id = $1', [userId]);
    const inactiveLogin = await request(server())
      .post('/api/auth/sign-in/email')
      .set('Origin', FRONTEND_URL)
      .send({ email: 'leo@example.com', password: 'Password1' });
    expect(inactiveLogin.status).toBe(401);
    expect(inactiveLogin.body.message).toBe(GENERIC_INVALID_CREDENTIALS_MESSAGE);

    const reused = await request(server())
      .post('/api/auth/sign-up/email')
      .set('Origin', FRONTEND_URL)
      .send({
        name: 'Leo',
        last_name: 'Reborn',
        user_name: 'LeoTech',
        email: 'leo@example.com',
        password: 'NewPassword1',
        role: Role.CUSTOMER,
      });
    expect(reused.status).toBe(200);
    expect(reused.body.user.id).not.toBe(userId);
  });

  it('runs single-use password reset flow, revokes sessions, and enforces anti-enumeration (CU-04)', async () => {
    const reg = await request(server())
      .post('/api/auth/sign-up/email')
      .set('Origin', FRONTEND_URL)
      .send({
        name: 'Mia',
        last_name: 'Reset',
        user_name: 'MiaReset',
        email: 'mia@example.com',
        password: 'OldPassword1',
        role: Role.CUSTOMER,
      });
    expect(reg.status).toBe(200);
    const activeCookies = cookieHeader(extractCookies(reg.headers['set-cookie']));

    // Missing or malformed email returns 400 INVALID_EMAIL.
    for (const payload of [{}, { email: '' }, { email: 'not-an-email' }]) {
      const invalidReset = await request(server())
        .post('/api/auth/request-password-reset')
        .set('Origin', FRONTEND_URL)
        .send(payload);
      expect(invalidReset.status).toBe(400);
      expect(invalidReset.body.code).toBe('INVALID_EMAIL');
    }

    // Unknown email returns generic 200 without invoking callback.
    const unknownReset = await request(server())
      .post('/api/auth/request-password-reset')
      .set('Origin', FRONTEND_URL)
      .send({ email: 'does-not-exist@example.com', redirect_to: `${FRONTEND_URL}/reset-password` });
    expect(unknownReset.status).toBe(200);
    expect(unknownReset.body.message).toBe(GENERIC_PASSWORD_RESET_MESSAGE);
    expect(capturedResets).toHaveLength(0);

    // Existing active email returns generic 200 and captures token.
    const validReset = await request(server())
      .post('/api/auth/request-password-reset')
      .set('Origin', FRONTEND_URL)
      .send({ email: 'MIA@example.com', redirect_to: `${FRONTEND_URL}/reset-password` });
    expect(validReset.status).toBe(200);
    expect(validReset.body).toEqual(unknownReset.body);
    expect(capturedResets).toHaveLength(1);
    const { token } = capturedResets[0];
    expect(token).toBeTruthy();

    // CamelCase newPassword is rejected on reset endpoint.
    const camelReset = await request(server())
      .post('/api/auth/reset-password')
      .set('Origin', FRONTEND_URL)
      .send({ token, newPassword: 'NewPassword2' });
    expect(camelReset.status).toBe(400);

    // Reset password succeeds, revokes existing sessions, and invalidates token.
    const confirm = await request(server())
      .post('/api/auth/reset-password')
      .set('Origin', FRONTEND_URL)
      .send({ token, new_password: 'NewPassword2' });
    expect(confirm.status).toBe(200);

    const revokedSession = await request(server())
      .get('/api/test-protected/me')
      .set('Cookie', activeCookies);
    expect(revokedSession.status).toBe(401);

    const oldLogin = await request(server())
      .post('/api/auth/sign-in/email')
      .set('Origin', FRONTEND_URL)
      .send({ email: 'mia@example.com', password: 'OldPassword1' });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(server())
      .post('/api/auth/sign-in/email')
      .set('Origin', FRONTEND_URL)
      .send({ email: 'mia@example.com', password: 'NewPassword2' });
    expect(newLogin.status).toBe(200);

    // Reusing the same token must fail.
    const reuse = await request(server())
      .post('/api/auth/reset-password')
      .set('Origin', FRONTEND_URL)
      .send({ token, new_password: 'ThirdPassword3' });
    expect(reuse.status).toBe(400);

    // Expired token must fail.
    capturedResets.length = 0;
    await request(server())
      .post('/api/auth/request-password-reset')
      .set('Origin', FRONTEND_URL)
      .send({ email: 'mia@example.com', redirect_to: `${FRONTEND_URL}/reset-password` });
    expect(capturedResets).toHaveLength(1);
    const expiredToken = capturedResets[0].token;
    await dataSource.query(
      "UPDATE auth_verifications SET expires_at = now() - interval '2 hours' WHERE identifier = $1",
      [`reset-password:${expiredToken}`],
    );
    const expiredConfirm = await request(server())
      .post('/api/auth/reset-password')
      .set('Origin', FRONTEND_URL)
      .send({ token: expiredToken, new_password: 'FourthPassword4' });
    expect(expiredConfirm.status).toBe(400);
  });
});
