import type { INestApplication } from '@nestjs/common';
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
    process.env.BETTER_AUTH_SECRET = savedEnv.BETTER_AUTH_SECRET;
    process.env.BETTER_AUTH_URL = savedEnv.BETTER_AUTH_URL;
    process.env.FRONTEND_URL = savedEnv.FRONTEND_URL;
    process.env.NODE_ENV = savedEnv.NODE_ENV;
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
});
