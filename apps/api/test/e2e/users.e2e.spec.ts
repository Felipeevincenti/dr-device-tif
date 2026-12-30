import type { INestApplication } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import request from 'supertest';
import type { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { Role } from '../../src/domain/enums/role.enum';
import { createDataSource } from '../../src/infrastructure/database/data-source';
import { TYPEORM_DATA_SOURCE } from '../../src/infrastructure/persistence/typeorm/repositories/user.repository';
import {
  AUTH_INSTANCE,
  AUTH_MODULES,
  PASSWORD_RESET_CALLBACK,
} from '../../src/infrastructure/services/auth.factory';
import type {
  BetterAuthInstance,
  BetterAuthModules,
} from '../../src/infrastructure/services/better-auth-loader.service';
import { InactivateExpiredAccountsJob } from '../../src/infrastructure/scheduling/inactivate-expired-accounts.job';
import { configureHttpApp } from '../../src/main';

jest.setTimeout(180_000);

const FRONTEND_URL = 'http://localhost:3001';
const AUTH_ORIGIN = 'http://localhost:3000';
const PASSWORD = 'Password1';

interface UserSession {
  id: string;
  email: string;
  cookie: string;
}

function toCookieHeader(header: string | string[] | undefined): string {
  const cookies = header === undefined ? [] : Array.isArray(header) ? header : [header];
  return cookies.map((cookie) => cookie.split(';')[0]).join('; ');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readUserId(body: unknown): string {
  if (isRecord(body) && isRecord(body.user) && typeof body.user.id === 'string') {
    return body.user.id;
  }
  throw new Error('Expected response body to include user.id');
}

describe('Users E2E API (CU-05..CU-07, CU-10)', () => {
  let container: StartedPostgreSqlContainer;
  let dataSource: DataSource;
  let app: INestApplication;
  let sequence = 0;

  const savedEnv = {
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    FRONTEND_URL: process.env.FRONTEND_URL,
    NODE_ENV: process.env.NODE_ENV,
  };

  const server = (): ReturnType<INestApplication['getHttpServer']> => app.getHttpServer();

  async function registerUser(initialRole: Role.CUSTOMER | Role.TECHNICIAN = Role.CUSTOMER): Promise<UserSession> {
    sequence += 1;
    const email = `user${sequence}@example.com`;
    const res = await request(server())
      .post('/api/auth/sign-up/email')
      .set('Origin', FRONTEND_URL)
      .send({
        name: 'Juan',
        last_name: 'Perez',
        user_name: `user${sequence}`,
        email,
        password: PASSWORD,
        role: initialRole,
      });
    expect(res.status).toBe(200);
    return {
      id: readUserId(res.body),
      email,
      cookie: toCookieHeader(res.headers['set-cookie']),
    };
  }

  async function readRoles(userId: string): Promise<string[]> {
    const rows: Array<{ role: string[] }> = await dataSource.query(
      'SELECT role::text[] AS role FROM users WHERE id = $1',
      [userId],
    );
    return rows[0].role;
  }

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:17-alpine')
      .withDatabase('dr_device_users_e2e')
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

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(TYPEORM_DATA_SOURCE)
      .useValue(dataSource)
      .overrideProvider(PASSWORD_RESET_CALLBACK)
      .useValue(async (): Promise<void> => undefined)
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
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  describe('native better-auth user update', () => {
    it('does not let a user grant themselves the ADMINISTRATOR role', async () => {
      const user = await registerUser();

      const res = await request(server())
        .post('/api/auth/update-user')
        .set('Origin', FRONTEND_URL)
        .set('Cookie', user.cookie)
        .send({ role: [Role.ADMINISTRATOR] });

      expect({ status: res.status, roles: await readRoles(user.id) }).toEqual({
        status: 404,
        roles: [Role.CUSTOMER],
      });
      expect(res.body).toMatchObject({ statusCode: 404, code: 'NOT_FOUND' });
    });
  });

  describe('other better-auth routes', () => {
    it('answers an unknown route with the API error contract', async () => {
      const res = await request(server()).get('/api/auth/nope');

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ statusCode: 404, code: 'NOT_FOUND', path: '/api/auth/nope' });
    });
  });

  describe('profile (CU-05, RN-42)', () => {
    const getProfile = (cookie: string) =>
      request(server()).get('/api/users/me').set('Cookie', cookie);

    const patchProfile = (cookie: string, body: object) =>
      request(server())
        .patch('/api/users/me')
        .set('Origin', FRONTEND_URL)
        .set('Cookie', cookie)
        .send(body);

    async function readProfileRow(userId: string): Promise<Record<string, unknown>> {
      const rows: Array<Record<string, unknown>> = await dataSource.query(
        'SELECT name, last_name, user_name, email, phone, email_verified FROM users WHERE id = $1',
        [userId],
      );
      return rows[0];
    }

    it('returns the profile of the signed-in user', async () => {
      const user = await registerUser();

      const res = await getProfile(user.cookie);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        id: user.id,
        name: 'Juan',
        lastName: 'Perez',
        userName: expect.any(String),
        email: user.email,
        phone: null,
        role: [Role.CUSTOMER],
        emailVerified: false,
      });
    });

    it('requires a session to read or update the profile', async () => {
      const read = await request(server()).get('/api/users/me');
      const write = await request(server()).patch('/api/users/me').send({ name: 'Ana' });

      expect([read.status, write.status]).toEqual([401, 401]);
    });

    it('updates the editable fields and marks a new email as unverified', async () => {
      const user = await registerUser();
      await dataSource.query('UPDATE users SET email_verified = TRUE WHERE id = $1', [user.id]);

      const res = await patchProfile(user.cookie, {
        name: ' Ana ',
        last_name: 'Gomez',
        user_name: 'anagomez',
        email: 'Ana.Gomez@Example.com',
        phone: '+54 9 11 5555-0000',
        current_password: PASSWORD,
      });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        name: 'Ana',
        lastName: 'Gomez',
        userName: 'anagomez',
        email: 'ana.gomez@example.com',
        phone: '+5491155550000',
        emailVerified: false,
      });
      expect(await readProfileRow(user.id)).toEqual({
        name: 'Ana',
        last_name: 'Gomez',
        user_name: 'anagomez',
        email: 'ana.gomez@example.com',
        phone: '+5491155550000',
        email_verified: false,
      });
    });

    it('changes only the fields that were sent and clears the phone with null', async () => {
      const user = await registerUser();
      await patchProfile(user.cookie, { phone: '+5491155550000' });
      await dataSource.query('UPDATE users SET email_verified = TRUE WHERE id = $1', [user.id]);
      const before = await readProfileRow(user.id);

      const res = await patchProfile(user.cookie, { phone: null, email: user.email });

      expect(res.status).toBe(200);
      expect(await readProfileRow(user.id)).toEqual({ ...before, phone: null });
    });

    it.each([
      ['an empty body', {}, 'EMPTY_PROFILE_UPDATE'],
      ['the role', { role: [Role.ADMINISTRATOR] }, 'NON_EDITABLE_PROFILE_FIELD'],
      ['a camelCase field', { name: 'Ana', lastName: 'Gomez' }, 'NON_EDITABLE_PROFILE_FIELD'],
      ['an invalid email', { name: 'Ana', email: 'nope' }, 'INVALID_EMAIL'],
      ['a null name', { name: null }, 'INVALID_NAME'],
    ])('rejects %s without changing anything', async (_label, body, code) => {
      const user = await registerUser();
      const before = await readProfileRow(user.id);

      const res = await patchProfile(user.cookie, body);

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ statusCode: 400, code });
      expect(await readProfileRow(user.id)).toEqual(before);
      expect(await readRoles(user.id)).toEqual([Role.CUSTOMER]);
    });

    it('rejects an email or user name held by another active account, even if recently deleted', async () => {
      const owner = await registerUser();
      const other = await registerUser();
      const ownerRow = await readProfileRow(owner.id);
      await dataSource.query('UPDATE users SET deleted_at = now() WHERE id = $1', [owner.id]);
      const before = await readProfileRow(other.id);

      const email = await patchProfile(other.cookie, {
        email: owner.email,
        current_password: PASSWORD,
      });
      const userName = await patchProfile(other.cookie, { user_name: ownerRow.user_name });

      expect(email.body).toMatchObject({ statusCode: 409, code: 'EMAIL_ALREADY_EXISTS' });
      expect(userName.body).toMatchObject({ statusCode: 409, code: 'USER_NAME_ALREADY_EXISTS' });
      expect(await readProfileRow(other.id)).toEqual(before);
    });

    it.each([
      ['without the current password', {}, 'CURRENT_PASSWORD_REQUIRED'],
      ['with a wrong current password', { current_password: 'WrongPass1' }, 'INVALID_PASSWORD'],
    ])('rejects an email change %s', async (_label, extra, code) => {
      const user = await registerUser();
      const before = await readProfileRow(user.id);

      const res = await patchProfile(user.cookie, {
        name: 'Ana',
        email: `new-${user.email}`,
        ...extra,
      });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ statusCode: 400, code });
      expect(await readProfileRow(user.id)).toEqual(before);
    });

    it('frees the email and user name of an inactive account', async () => {
      const owner = await registerUser();
      const other = await registerUser();
      const ownerRow = await readProfileRow(owner.id);
      await dataSource.query('UPDATE users SET is_active = FALSE WHERE id = $1', [owner.id]);

      const res = await patchProfile(other.cookie, {
        email: owner.email,
        user_name: ownerRow.user_name,
        current_password: PASSWORD,
      });

      expect(res.status).toBe(200);
    });
  });

  describe('password change (CU-06)', () => {
    const NEW_PASSWORD = 'Password2';

    const changePassword = (cookie: string, body: object) =>
      request(server())
        .post('/api/auth/change-password')
        .set('Origin', FRONTEND_URL)
        .set('Cookie', cookie)
        .send(body);

    const signIn = (email: string, password: string) =>
      request(server())
        .post('/api/auth/sign-in/email')
        .set('Origin', FRONTEND_URL)
        .send({ email, password });

    const profileStatus = async (cookie: string): Promise<number> =>
      (await request(server()).get('/api/users/me').set('Cookie', cookie)).status;

    it('changes the password, renews this session, closes the others and returns no token', async () => {
      const user = await registerUser();
      const otherCookie = toCookieHeader((await signIn(user.email, PASSWORD)).headers['set-cookie']);

      const res = await changePassword(user.cookie, {
        current_password: PASSWORD,
        new_password: NEW_PASSWORD,
      });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: true });
      expect(await profileStatus(toCookieHeader(res.headers['set-cookie']))).toBe(200);
      expect(await profileStatus(user.cookie)).toBe(401);
      expect(await profileStatus(otherCookie)).toBe(401);
      expect((await signIn(user.email, PASSWORD)).status).toBe(401);
      expect((await signIn(user.email, NEW_PASSWORD)).status).toBe(200);
    });

    it('rejects a wrong current password without changing anything', async () => {
      const user = await registerUser();

      const res = await changePassword(user.cookie, {
        current_password: 'WrongPass1',
        new_password: NEW_PASSWORD,
      });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        statusCode: 400,
        code: 'INVALID_PASSWORD',
        message: 'La contraseña actual es incorrecta',
      });
      expect(await profileStatus(user.cookie)).toBe(200);
      expect((await signIn(user.email, PASSWORD)).status).toBe(200);
    });

    it('leaves no session behind when the account is deleted while it runs', async () => {
      const user = await registerUser();
      const deletion = dataSource.createQueryRunner();
      await deletion.connect();
      await deletion.startTransaction();
      try {
        // Holds the same row lock as the account deletion, so the new session has to wait for it.
        await deletion.query('SELECT 1 FROM users WHERE id = $1 FOR UPDATE', [user.id]);
        const pending = changePassword(user.cookie, {
          current_password: PASSWORD,
          new_password: NEW_PASSWORD,
        }).then((res) => res);
        await waitForBlockedQuery();
        await deletion.query('UPDATE users SET deleted_at = now() WHERE id = $1', [user.id]);
        await deletion.query('DELETE FROM auth_sessions WHERE user_id = $1', [user.id]);
        await deletion.commitTransaction();

        const res = await pending;

        expect(res.status).toBe(401);
        const sessions: unknown[] = await dataSource.query(
          'SELECT 1 FROM auth_sessions WHERE user_id = $1',
          [user.id],
        );
        expect(sessions).toHaveLength(0);
      } finally {
        if (deletion.isTransactionActive) await deletion.rollbackTransaction();
        await deletion.release();
      }
    });

    async function waitForBlockedQuery(): Promise<void> {
      for (let attempt = 0; attempt < 200; attempt += 1) {
        const rows: unknown[] = await dataSource.query(
          "SELECT 1 FROM pg_stat_activity WHERE wait_event_type = 'Lock'",
        );
        if (rows.length > 0) return;
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      throw new Error('Expected a query to wait for the row lock');
    }

    it('requires a session', async () => {
      const res = await changePassword('', {
        current_password: PASSWORD,
        new_password: NEW_PASSWORD,
      });

      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({
        statusCode: 401,
        code: 'UNAUTHORIZED',
        message: 'Debes iniciar sesión para acceder a este recurso',
      });
    });

    it.each([
      ['a 7 character password', { current_password: PASSWORD, new_password: 'Pass123' }],
      ['a 17 character password', { current_password: PASSWORD, new_password: 'Password123456789' }],
      ['a missing current password', { new_password: NEW_PASSWORD }],
      ['camelCase fields', { currentPassword: PASSWORD, newPassword: NEW_PASSWORD }],
      [
        'the session option',
        { current_password: PASSWORD, new_password: NEW_PASSWORD, revokeOtherSessions: false },
      ],
    ])('rejects %s', async (_label, body) => {
      const user = await registerUser();

      const res = await changePassword(user.cookie, body);

      expect(res.status).toBe(400);
      expect((await signIn(user.email, PASSWORD)).status).toBe(200);
    });
  });

  describe('account deletion (CU-07, RN-14, RN-31, RN-36)', () => {
    const deleteAccount = (cookie: string) =>
      request(server()).delete('/api/users/me').set('Origin', FRONTEND_URL).set('Cookie', cookie);

    async function insertId(sql: string, params: unknown[]): Promise<string> {
      const rows: Array<{ id: string }> = await dataSource.query(`${sql} RETURNING id`, params);
      return rows[0].id;
    }

    let categoryId: string;

    beforeAll(async () => {
      categoryId = await insertId('INSERT INTO categories (name) VALUES ($1)', ['Laptops']);
    });

    const createOrder = (customerId: string, status: string, technicianId: string | null = null) =>
      insertId(
        `INSERT INTO orders (customer_id, technician_id, category_id, title, description, status)
         VALUES ($1, $2, $3, 'Broken screen', 'It does not turn on', $4)`,
        [customerId, technicianId, categoryId, status],
      );

    const createOffer = (technicianId: string, orderId: string, status: string) =>
      insertId(
        'INSERT INTO offers (technician_id, order_id, price, status) VALUES ($1, $2, 100, $3)',
        [technicianId, orderId, status],
      );

    const createProviderAccount = (technicianId: string) =>
      insertId(
        `INSERT INTO provider_accounts
           (technician_id, provider, external_provider_account_id, status, access_token, refresh_token, expires_at)
         VALUES ($1, 'MERCADO_PAGO', $2, 'ACTIVE', 'access', 'refresh', now())`,
        [technicianId, technicianId],
      );

    async function statusOf(table: 'orders' | 'offers', id: string): Promise<string> {
      const rows: Array<{ status: string; canceled_at: Date | null }> = await dataSource.query(
        `SELECT status, canceled_at FROM ${table} WHERE id = $1`,
        [id],
      );
      expect(rows[0].canceled_at !== null).toBe(rows[0].status === 'CANCELED');
      return rows[0].status;
    }

    async function accountState(userId: string) {
      const rows: Array<{ deleted: boolean; is_active: boolean; sessions: string }> =
        await dataSource.query(
          `SELECT deleted_at IS NOT NULL AS deleted, is_active,
                  (SELECT count(*) FROM auth_sessions WHERE user_id = users.id) AS sessions
             FROM users WHERE id = $1`,
          [userId],
        );
      return {
        deleted: rows[0].deleted,
        isActive: rows[0].is_active,
        sessions: Number(rows[0].sessions),
      };
    }

    it('requires a session', async () => {
      expect((await deleteAccount('')).status).toBe(401);
    });

    it('cancels what a customer had waiting, keeps finished records and closes every session', async () => {
      const customer = await registerUser();
      const technician = await registerUser(Role.TECHNICIAN);
      await request(server())
        .post('/api/auth/sign-in/email')
        .set('Origin', FRONTEND_URL)
        .send({ email: customer.email, password: PASSWORD });
      const searching = await createOrder(customer.id, 'SEARCHING');
      const pending = await createOrder(customer.id, 'PENDING');
      const completed = await createOrder(customer.id, 'COMPLETED', technician.id);
      const pendingOffer = await createOffer(technician.id, pending, 'PENDING');
      const discarded = await createOffer(technician.id, pending, 'DISCARDED');
      const revoked = await createOffer(technician.id, searching, 'REVOKED');
      const accepted = await createOffer(technician.id, completed, 'ACCEPTED');

      const res = await deleteAccount(customer.cookie);

      expect(res.status).toBe(204);
      expect(await statusOf('orders', searching)).toBe('CANCELED');
      expect(await statusOf('orders', pending)).toBe('CANCELED');
      expect(await statusOf('orders', completed)).toBe('COMPLETED');
      expect(await statusOf('offers', pendingOffer)).toBe('CANCELED');
      expect(await statusOf('offers', discarded)).toBe('CANCELED');
      expect(await statusOf('offers', revoked)).toBe('REVOKED');
      expect(await statusOf('offers', accepted)).toBe('ACCEPTED');
      expect(await accountState(customer.id)).toEqual({ deleted: true, isActive: true, sessions: 0 });
      expect((await deleteAccount(customer.cookie)).status).toBe(401);
    });

    it('cancels technician offers, reopens orders left without offers and unlinks payments', async () => {
      const customer = await registerUser();
      const leaving = await registerUser(Role.TECHNICIAN);
      const other = await registerUser(Role.TECHNICIAN);
      const orphaned = await createOrder(customer.id, 'PENDING');
      const contested = await createOrder(customer.id, 'PENDING');
      const offer = await createOffer(leaving.id, orphaned, 'PENDING');
      await createOffer(leaving.id, contested, 'PENDING');
      const otherOffer = await createOffer(other.id, contested, 'PENDING');
      await createProviderAccount(leaving.id);

      const res = await deleteAccount(leaving.cookie);

      expect(res.status).toBe(204);
      expect(await statusOf('offers', offer)).toBe('CANCELED');
      expect(await statusOf('offers', otherOffer)).toBe('PENDING');
      expect(await statusOf('orders', orphaned)).toBe('SEARCHING');
      expect(await statusOf('orders', contested)).toBe('PENDING');
      const accounts: unknown[] = await dataSource.query(
        'SELECT status, access_token, refresh_token, expires_at FROM provider_accounts WHERE technician_id = $1',
        [leaving.id],
      );
      expect(accounts).toEqual([
        { status: 'DISCONNECTED', access_token: null, refresh_token: null, expires_at: null },
      ]);
    });

    it.each([
      ['IN_PROGRESS', 'customer'],
      ['WORKING', 'customer'],
      ['READY_TO_PAY', 'customer'],
      ['IN_PROGRESS', 'technician'],
      ['WORKING', 'technician'],
      ['READY_TO_PAY', 'technician'],
    ])('blocks deletion with a %s order as %s and changes nothing', async (status, side) => {
      const customer = await registerUser();
      const technician = await registerUser(Role.TECHNICIAN);
      const leaving = side === 'customer' ? customer : technician;
      await createOrder(customer.id, status, technician.id);
      const waiting = await createOrder(customer.id, 'PENDING');
      const offer = await createOffer(technician.id, waiting, 'PENDING');

      const res = await deleteAccount(leaving.cookie);

      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({ statusCode: 409, code: 'USER_HAS_ACTIVE_JOBS' });
      expect(await statusOf('orders', waiting)).toBe('PENDING');
      expect(await statusOf('offers', offer)).toBe('PENDING');
      expect(await accountState(leaving.id)).toEqual({ deleted: false, isActive: true, sessions: 1 });
    });

    it('rolls back every change when the last step fails', async () => {
      const customer = await registerUser();
      const order = await createOrder(customer.id, 'SEARCHING');
      await dataSource.query(
        `CREATE FUNCTION fail_session_delete() RETURNS trigger AS
         $$ BEGIN RAISE EXCEPTION 'forced failure'; END $$ LANGUAGE plpgsql`,
      );
      await dataSource.query(
        `CREATE TRIGGER fail_session_delete BEFORE DELETE ON auth_sessions
         FOR EACH ROW EXECUTE FUNCTION fail_session_delete()`,
      );

      try {
        const res = await deleteAccount(customer.cookie);

        expect(res.status).toBe(500);
        expect(await statusOf('orders', order)).toBe('SEARCHING');
        expect(await accountState(customer.id)).toEqual({
          deleted: false,
          isActive: true,
          sessions: 1,
        });
      } finally {
        await dataSource.query('DROP TRIGGER fail_session_delete ON auth_sessions');
        await dataSource.query('DROP FUNCTION fail_session_delete');
      }
    });

    it('does not restore what was canceled when the account is reactivated', async () => {
      const customer = await registerUser();
      const order = await createOrder(customer.id, 'SEARCHING');
      await deleteAccount(customer.cookie);

      const res = await request(server())
        .post('/api/auth/sign-in/email')
        .set('Origin', FRONTEND_URL)
        .send({ email: customer.email, password: PASSWORD });

      expect(res.body).toMatchObject({ reactivated: true });
      expect(await statusOf('orders', order)).toBe('CANCELED');
    });
  });

  describe('expired account inactivation (CU-10, RN-35)', () => {
    const DAY = 24 * 60 * 60 * 1000;

    async function deletedDaysAgo(days: number, now: Date) {
      const user = await registerUser();
      await dataSource.query('UPDATE users SET deleted_at = $1 WHERE id = $2', [
        new Date(now.getTime() - days * DAY),
        user.id,
      ]);
      return user;
    }

    async function readFlags(userId: string) {
      const rows: Array<{ is_active: boolean; deleted: boolean }> = await dataSource.query(
        'SELECT is_active, deleted_at IS NOT NULL AS deleted FROM users WHERE id = $1',
        [userId],
      );
      return rows[0];
    }

    it('is scheduled every day at 03:00 in Argentina', () => {
      const jobs = [...app.get(SchedulerRegistry).getCronJobs().values()];

      expect(jobs.map((job) => [job.cronTime.source, job.cronTime.timeZone])).toEqual([
        ['0 3 * * *', 'America/Argentina/Buenos_Aires'],
      ]);
    });

    it('inactivates only accounts deleted more than 30 days ago and keeps their records', async () => {
      const now = new Date();
      const expired = await deletedDaysAgo(31, now);
      const recent = await deletedDaysAgo(29, now);
      const active = await registerUser();

      await app.get(InactivateExpiredAccountsJob).run(now);

      expect(await readFlags(expired.id)).toEqual({ is_active: false, deleted: true });
      expect(await readFlags(recent.id)).toEqual({ is_active: true, deleted: true });
      expect(await readFlags(active.id)).toEqual({ is_active: true, deleted: false });
      const credentials: unknown[] = await dataSource.query(
        'SELECT 1 FROM auth_accounts WHERE user_id = $1',
        [expired.id],
      );
      expect(credentials).toHaveLength(1);
    });

    it('blocks sign-in and frees the email of an inactivated account', async () => {
      const now = new Date();
      const expired = await deletedDaysAgo(31, now);
      await app.get(InactivateExpiredAccountsJob).run(now);

      const signIn = await request(server())
        .post('/api/auth/sign-in/email')
        .set('Origin', FRONTEND_URL)
        .send({ email: expired.email, password: PASSWORD });
      const signUp = await request(server())
        .post('/api/auth/sign-up/email')
        .set('Origin', FRONTEND_URL)
        .send({
          name: 'Juan',
          last_name: 'Perez',
          user_name: 'reused_email',
          email: expired.email,
          password: PASSWORD,
          role: Role.CUSTOMER,
        });

      expect([signIn.status, signUp.status]).toEqual([401, 200]);
    });
  });
});
