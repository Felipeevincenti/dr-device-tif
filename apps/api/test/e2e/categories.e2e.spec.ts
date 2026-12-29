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
const NON_EXISTENT_ID = '00000000-0000-4000-8000-000000000000';

interface UserSession {
  id: string;
  cookie: string;
}

function extractCookies(header: string | string[] | undefined): string[] {
  if (!header) {
    return [];
  }
  return Array.isArray(header) ? header : [header];
}

function toCookieHeader(setCookies: string[]): string {
  return setCookies.map((cookie) => cookie.split(';')[0]).join('; ');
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

function readCategoryId(body: unknown): string {
  if (isRecord(body) && typeof body.id === 'string') {
    return body.id;
  }
  throw new Error('Expected response body to include category id');
}

describe('Categories E2E API (CU-11..CU-14, RN-41)', () => {
  let container: StartedPostgreSqlContainer;
  let dataSource: DataSource;
  let app: INestApplication;
  let customer: UserSession;
  let technician: UserSession;
  let supervisor: UserSession;
  let admin: UserSession;

  const savedEnv = {
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    FRONTEND_URL: process.env.FRONTEND_URL,
    NODE_ENV: process.env.NODE_ENV,
  };

  async function registerAndLogin(params: {
    name: string;
    lastName: string;
    userName: string;
    email: string;
    initialRole: Role.CUSTOMER | Role.TECHNICIAN;
    dbRoles: Role[];
  }): Promise<UserSession> {
    const res = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .set('Origin', FRONTEND_URL)
      .send({
        name: params.name,
        last_name: params.lastName,
        user_name: params.userName,
        email: params.email,
        password: 'Password1',
        role: params.initialRole,
      });
    expect(res.status).toBe(200);
    const id = readUserId(res.body);
    await dataSource.query('UPDATE users SET role = $1::role[] WHERE id = $2', [
      params.dbRoles,
      id,
    ]);
    return {
      id,
      cookie: toCookieHeader(extractCookies(res.headers['set-cookie'])),
    };
  }

  async function insertCategoryRow(params: {
    name: string;
    description?: string | null;
    createdAt: Date;
    deletedAt?: Date | null;
  }): Promise<string> {
    const rows: Array<{ id: string }> = await dataSource.query(
      `INSERT INTO categories (name, description, created_at, updated_at, deleted_at)
       VALUES ($1, $2, $3, $3, $4)
       RETURNING id`,
      [params.name, params.description ?? null, params.createdAt, params.deletedAt ?? null],
    );
    return rows[0].id;
  }

  const server = (): ReturnType<INestApplication['getHttpServer']> => app.getHttpServer();

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:17-alpine')
      .withDatabase('dr_device_categories_e2e')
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
      imports: [AppModule],
    })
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

    customer = await registerAndLogin({
      name: 'Camila',
      lastName: 'Cliente',
      userName: 'CamilaCliente',
      email: 'customer.cat@example.com',
      initialRole: Role.CUSTOMER,
      dbRoles: [Role.CUSTOMER],
    });
    technician = await registerAndLogin({
      name: 'Tomas',
      lastName: 'Tecnico',
      userName: 'TomasTecnico',
      email: 'tech.cat@example.com',
      initialRole: Role.TECHNICIAN,
      dbRoles: [Role.TECHNICIAN],
    });
    supervisor = await registerAndLogin({
      name: 'Sofia',
      lastName: 'Supervisor',
      userName: 'SofiaSupervisor',
      email: 'supervisor.cat@example.com',
      initialRole: Role.CUSTOMER,
      dbRoles: [Role.SUPERVISOR],
    });
    admin = await registerAndLogin({
      name: 'Admin',
      lastName: 'Root',
      userName: 'AdminRoot',
      email: 'admin.cat@example.com',
      initialRole: Role.CUSTOMER,
      dbRoles: [Role.ADMINISTRATOR],
    });
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
    if (container) {
      await container.stop();
    }
    process.env.BETTER_AUTH_SECRET = savedEnv.BETTER_AUTH_SECRET;
    process.env.BETTER_AUTH_URL = savedEnv.BETTER_AUTH_URL;
    process.env.FRONTEND_URL = savedEnv.FRONTEND_URL;
    process.env.NODE_ENV = savedEnv.NODE_ENV;
  });

  beforeEach(async () => {
    await dataSource.query('DELETE FROM certifications_categories');
    await dataSource.query('DELETE FROM certifications');
    await dataSource.query('DELETE FROM orders');
    await dataSource.query('DELETE FROM categories');
  });

  describe('global /api prefix and health endpoint (S1)', () => {
    it('serves GET /api/health with 200 and rejects GET /health with 404', async () => {
      await request(server()).get('/api/health').expect(200, { status: 'ok' });
      const res = await request(server()).get('/health');
      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({
        statusCode: 404,
        code: 'NOT_FOUND',
        path: '/health',
        timestamp: expect.any(String),
      });
    });
  });

  describe('GET /api/categories (CU-11, S4)', () => {
    it('lists active categories publicly with deterministic ordering and pagination', async () => {
      const t1 = new Date('2025-01-01T10:00:00.000Z');
      const t2 = new Date('2025-01-01T11:00:00.000Z');
      const t3 = new Date('2025-01-01T12:00:00.000Z');

      await insertCategoryRow({ name: 'Tablets', description: 'iPad y Android', createdAt: t1 });
      await insertCategoryRow({ name: 'celulares', description: 'Pantallas y baterías', createdAt: t2 });
      await insertCategoryRow({ name: 'Notebooks', description: null, createdAt: t3 });
      await insertCategoryRow({
        name: 'Archivada',
        description: 'No visible',
        createdAt: t1,
        deletedAt: t3,
      });

      const visitorRes = await request(server()).get('/api/categories?page=1&limit=2');
      expect(visitorRes.status).toBe(200);
      expect(visitorRes.body.meta).toEqual({
        page: 1,
        limit: 2,
        total: 3,
        totalPages: 2,
      });
      expect(visitorRes.body.data.map((item: { name: string }) => item.name)).toEqual([
        'celulares',
        'Notebooks',
      ]);
      expect(visitorRes.body.data[0]).toEqual({
        id: expect.any(String),
        name: 'celulares',
        description: 'Pantallas y baterías',
        createdAt: t2.toISOString(),
        updatedAt: t2.toISOString(),
        deletedAt: null,
      });

      const page2Res = await request(server())
        .get('/api/categories?page=2&limit=2')
        .set('Cookie', customer.cookie);
      expect(page2Res.status).toBe(200);
      expect(page2Res.body.meta).toEqual({
        page: 2,
        limit: 2,
        total: 3,
        totalPages: 2,
      });
      expect(page2Res.body.data.map((item: { name: string }) => item.name)).toEqual(['Tablets']);

      const emptyPage = await request(server()).get('/api/categories?page=5&limit=2');
      expect(emptyPage.status).toBe(200);
      expect(emptyPage.body).toEqual({
        data: [],
        meta: { page: 5, limit: 2, total: 3, totalPages: 2 },
      });

      const explicitFalse = await request(server()).get('/api/categories?include_deleted=false');
      expect(explicitFalse.status).toBe(200);
      expect(explicitFalse.body.meta.total).toBe(3);
    });

    it('returns totalPages=0 when there are no matching categories', async () => {
      const res = await request(server()).get('/api/categories');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        data: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      });
    });

    it('filters by search across name and description case-insensitively and escapes LIKE wildcards', async () => {
      const baseDate = new Date('2025-02-01T10:00:00.000Z');
      await insertCategoryRow({
        name: 'Celulares',
        description: 'Reparación general',
        createdAt: baseDate,
      });
      await insertCategoryRow({
        name: 'Audio',
        description: 'Equipos con descuento 50%',
        createdAt: baseDate,
      });
      await insertCategoryRow({
        name: 'Mod_A',
        description: 'Etiqueta C:\\Drivers',
        createdAt: baseDate,
      });
      await insertCategoryRow({
        name: 'ModXA',
        description: 'Sin barra',
        createdAt: baseDate,
      });

      const byName = await request(server()).get('/api/categories?search=  CELU  ');
      expect(byName.status).toBe(200);
      expect(byName.body.data.map((item: { name: string }) => item.name)).toEqual(['Celulares']);

      const byDescription = await request(server()).get('/api/categories?search=general');
      expect(byDescription.status).toBe(200);
      expect(byDescription.body.data.map((item: { name: string }) => item.name)).toEqual([
        'Celulares',
      ]);

      const percentRes = await request(server()).get('/api/categories?search=50%25');
      expect(percentRes.status).toBe(200);
      expect(percentRes.body.data.map((item: { name: string }) => item.name)).toEqual(['Audio']);

      const underscoreRes = await request(server()).get('/api/categories?search=Mod_A');
      expect(underscoreRes.status).toBe(200);
      expect(underscoreRes.body.data.map((item: { name: string }) => item.name)).toEqual(['Mod_A']);

      const backslashRes = await request(server()).get(
        `/api/categories?search=${encodeURIComponent('C:\\Drivers')}`,
      );
      expect(backslashRes.status).toBe(200);
      expect(backslashRes.body.data.map((item: { name: string }) => item.name)).toEqual(['Mod_A']);
    });

    it('rejects invalid and repeated query params with 400 ApiErrorResponse', async () => {
      const badQueries = [
        'page=0',
        'page=-1',
        'page=1.5',
        'page=abc',
        'page=',
        'page=999999999999999999999',
        'limit=0',
        'limit=101',
        'limit=-5',
        'limit=abc',
        'include_deleted=1',
        'include_deleted=TRUE',
        'include_deleted=',
        'page=1&page=2',
        'limit=10&limit=20',
        'search=a&search=b',
        'include_deleted=false&include_deleted=true',
      ];

      for (const queryString of badQueries) {
        const res = await request(server()).get(`/api/categories?${queryString}`);
        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({
          statusCode: 400,
          code: 'INVALID_QUERY_PARAM',
          message: expect.any(String),
          path: `/api/categories?${queryString}`,
          timestamp: expect.any(String),
        });
      }
    });

    it('restricts include_deleted=true to ADMINISTRATOR (401 visitor, 403 non-admin, 200 admin) with tie-break ordering', async () => {
      const t1 = new Date('2025-03-01T10:00:00.000Z');
      const t2 = new Date('2025-03-01T11:00:00.000Z');
      const deletedOldId = await insertCategoryRow({
        name: 'Celulares',
        description: 'Versión anterior',
        createdAt: t1,
        deletedAt: t2,
      });
      const activeNewId = await insertCategoryRow({
        name: 'celulares',
        description: 'Versión actual',
        createdAt: t2,
      });

      const visitorRes = await request(server()).get('/api/categories?include_deleted=true');
      expect(visitorRes.status).toBe(401);
      expect(visitorRes.body).toMatchObject({
        statusCode: 401,
        code: 'UNAUTHORIZED',
        path: '/api/categories?include_deleted=true',
      });

      for (const session of [customer, technician, supervisor]) {
        const forbidden = await request(server())
          .get('/api/categories?include_deleted=true')
          .set('Cookie', session.cookie);
        expect(forbidden.status).toBe(403);
        expect(forbidden.body).toMatchObject({
          statusCode: 403,
          code: 'FORBIDDEN',
        });
      }

      const adminRes = await request(server())
        .get('/api/categories?include_deleted=true')
        .set('Cookie', admin.cookie);
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.meta).toEqual({
        page: 1,
        limit: 20,
        total: 2,
        totalPages: 1,
      });
      expect(adminRes.body.data).toEqual([
        {
          id: deletedOldId,
          name: 'Celulares',
          description: 'Versión anterior',
          createdAt: t1.toISOString(),
          updatedAt: t1.toISOString(),
          deletedAt: t2.toISOString(),
        },
        {
          id: activeNewId,
          name: 'celulares',
          description: 'Versión actual',
          createdAt: t2.toISOString(),
          updatedAt: t2.toISOString(),
          deletedAt: null,
        },
      ]);

      const adminInvalidPage = await request(server())
        .get('/api/categories?include_deleted=true&page=0')
        .set('Cookie', admin.cookie);
      expect(adminInvalidPage.status).toBe(400);
      expect(adminInvalidPage.body.code).toBe('INVALID_QUERY_PARAM');
    });
  });

  describe('GET /api/categories/:id (CU-11, S4)', () => {
    it('returns active category publicly, 400 for invalid UUID, and 404 for nonexistent or soft-deleted categories', async () => {
      const now = new Date('2025-04-01T10:00:00.000Z');
      const activeId = await insertCategoryRow({
        name: 'Consolas',
        description: 'PlayStation y Xbox',
        createdAt: now,
      });
      const deletedId = await insertCategoryRow({
        name: 'Cámaras',
        description: null,
        createdAt: now,
        deletedAt: now,
      });

      const okRes = await request(server()).get(`/api/categories/${activeId}`);
      expect(okRes.status).toBe(200);
      expect(okRes.body).toEqual({
        id: activeId,
        name: 'Consolas',
        description: 'PlayStation y Xbox',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        deletedAt: null,
      });

      const badId = await request(server()).get('/api/categories/not-a-uuid');
      expect(badId.status).toBe(400);
      expect(badId.body).toMatchObject({
        statusCode: 400,
        code: 'INVALID_CATEGORY_ID',
        path: '/api/categories/not-a-uuid',
      });

      const missing = await request(server()).get(`/api/categories/${NON_EXISTENT_ID}`);
      expect(missing.status).toBe(404);
      expect(missing.body).toMatchObject({
        statusCode: 404,
        code: 'CATEGORY_NOT_FOUND',
      });

      const deletedVisitor = await request(server()).get(`/api/categories/${deletedId}`);
      expect(deletedVisitor.status).toBe(404);

      const deletedAdmin = await request(server())
        .get(`/api/categories/${deletedId}`)
        .set('Cookie', admin.cookie);
      expect(deletedAdmin.status).toBe(404);

      const deletedAdminWithQuery = await request(server())
        .get(`/api/categories/${deletedId}?include_deleted=true`)
        .set('Cookie', admin.cookie);
      expect(deletedAdminWithQuery.status).toBe(404);
    });
  });

  describe('POST /api/categories (CU-12, S5)', () => {
    it('enforces auth and ADMINISTRATOR role', async () => {
      const noAuth = await request(server()).post('/api/categories').send({ name: 'Drones' });
      expect(noAuth.status).toBe(401);

      for (const session of [customer, technician, supervisor]) {
        const forbidden = await request(server())
          .post('/api/categories')
          .set('Cookie', session.cookie)
          .send({ name: 'Drones' });
        expect(forbidden.status).toBe(403);
      }
    });

    it('creates categories trimming name while preserving casing and normalizing empty descriptions to null', async () => {
      const created = await request(server())
        .post('/api/categories')
        .set('Cookie', admin.cookie)
        .send({ name: '  SmartWatches  ', description: '  Relojes inteligentes  ' });
      expect(created.status).toBe(201);
      expect(created.body).toEqual({
        id: expect.any(String),
        name: 'SmartWatches',
        description: 'Relojes inteligentes',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
        deletedAt: null,
      });

      const omittedDesc = await request(server())
        .post('/api/categories')
        .set('Cookie', admin.cookie)
        .send({ name: 'Audio' });
      expect(omittedDesc.status).toBe(201);
      expect(omittedDesc.body.description).toBeNull();

      const emptyDesc = await request(server())
        .post('/api/categories')
        .set('Cookie', admin.cookie)
        .send({ name: 'Video', description: '   ' });
      expect(emptyDesc.status).toBe(201);
      expect(emptyDesc.body.description).toBeNull();
    });

    it('rejects invalid payloads and duplicate active names (case-insensitive) while allowing reuse of soft-deleted names', async () => {
      const badPayloads: Array<unknown> = [
        {},
        { name: '' },
        { name: '   ' },
        { name: 'a'.repeat(101) },
        { name: 123 },
        { name: 'Valid', description: 99 },
        [],
      ];

      for (const payload of badPayloads) {
        const res = await request(server())
          .post('/api/categories')
          .set('Cookie', admin.cookie)
          .send(payload as object);
        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({
          statusCode: 400,
          code: expect.any(String),
          message: expect.any(String),
        });
      }

      const nullBody = await request(server())
        .post('/api/categories')
        .set('Cookie', admin.cookie)
        .set('Content-Type', 'application/json')
        .send('null');
      expect(nullBody.status).toBe(400);

      const missingBody = await request(server())
        .post('/api/categories')
        .set('Cookie', admin.cookie);
      expect(missingBody.status).toBe(400);

      const first = await request(server())
        .post('/api/categories')
        .set('Cookie', admin.cookie)
        .send({ name: 'Celulares' });
      expect(first.status).toBe(201);
      const firstId = readCategoryId(first.body);

      const exactDup = await request(server())
        .post('/api/categories')
        .set('Cookie', admin.cookie)
        .send({ name: 'Celulares' });
      expect(exactDup.status).toBe(409);
      expect(exactDup.body.code).toBe('CATEGORY_ALREADY_EXISTS');

      const caseDup = await request(server())
        .post('/api/categories')
        .set('Cookie', admin.cookie)
        .send({ name: 'celulares' });
      expect(caseDup.status).toBe(409);
      expect(caseDup.body.code).toBe('CATEGORY_ALREADY_EXISTS');

      await request(server())
        .delete(`/api/categories/${firstId}`)
        .set('Cookie', admin.cookie)
        .expect(204);

      const recreated = await request(server())
        .post('/api/categories')
        .set('Cookie', admin.cookie)
        .send({ name: 'CELULARES', description: 'Nueva categoría activa' });
      expect(recreated.status).toBe(201);
      const recreatedId = readCategoryId(recreated.body);
      expect(recreatedId).not.toBe(firstId);
      expect(recreated.body.name).toBe('CELULARES');
      expect(recreated.body.deletedAt).toBeNull();

      const oldRows: Array<{ id: string; name: string; deleted_at: Date | null }> =
        await dataSource.query('SELECT id, name, deleted_at FROM categories WHERE id = $1', [
          firstId,
        ]);
      expect(oldRows).toHaveLength(1);
      expect(oldRows[0].name).toBe('Celulares');
      expect(oldRows[0].deleted_at).not.toBeNull();
    });
  });

  describe('PATCH /api/categories/:id (CU-13, S5)', () => {
    it('enforces auth and ADMINISTRATOR role', async () => {
      const noAuth = await request(server())
        .patch(`/api/categories/${NON_EXISTENT_ID}`)
        .send({ name: 'X' });
      expect(noAuth.status).toBe(401);

      for (const session of [customer, technician, supervisor]) {
        const forbidden = await request(server())
          .patch(`/api/categories/${NON_EXISTENT_ID}`)
          .set('Cookie', session.cookie)
          .send({ name: 'X' });
        expect(forbidden.status).toBe(403);
      }
    });

    it('supports partial updates, clearing description, own casing change, and rejects conflicts/invalid inputs/deleted rows', async () => {
      const catA = await request(server())
        .post('/api/categories')
        .set('Cookie', admin.cookie)
        .send({ name: 'celulares', description: 'Inicial' });
      expect(catA.status).toBe(201);
      const catAId = readCategoryId(catA.body);

      const catB = await request(server())
        .post('/api/categories')
        .set('Cookie', admin.cookie)
        .send({ name: 'Tablets', description: 'Original' });
      expect(catB.status).toBe(201);
      const catBId = readCategoryId(catB.body);

      // Update own casing (no false 409).
      const recased = await request(server())
        .patch(`/api/categories/${catAId}`)
        .set('Cookie', admin.cookie)
        .send({ name: '  Celulares  ' });
      expect(recased.status).toBe(200);
      expect(recased.body.name).toBe('Celulares');
      expect(recased.body.description).toBe('Inicial');
      expect(recased.body.createdAt).toBe(catA.body.createdAt);

      // Update description only.
      const descOnly = await request(server())
        .patch(`/api/categories/${catAId}`)
        .set('Cookie', admin.cookie)
        .send({ description: 'Actualizada' });
      expect(descOnly.status).toBe(200);
      expect(descOnly.body.name).toBe('Celulares');
      expect(descOnly.body.description).toBe('Actualizada');

      // Clear description with null and empty string.
      const clearedNull = await request(server())
        .patch(`/api/categories/${catAId}`)
        .set('Cookie', admin.cookie)
        .send({ description: null });
      expect(clearedNull.status).toBe(200);
      expect(clearedNull.body.description).toBeNull();

      await request(server())
        .patch(`/api/categories/${catAId}`)
        .set('Cookie', admin.cookie)
        .send({ description: 'Temporal' })
        .expect(200);

      const clearedEmpty = await request(server())
        .patch(`/api/categories/${catAId}`)
        .set('Cookie', admin.cookie)
        .send({ description: '' });
      expect(clearedEmpty.status).toBe(200);
      expect(clearedEmpty.body.description).toBeNull();

      // Update both fields.
      const both = await request(server())
        .patch(`/api/categories/${catAId}`)
        .set('Cookie', admin.cookie)
        .send({ name: 'Móviles', description: 'Teléfonos y accesorios' });
      expect(both.status).toBe(200);
      expect(both.body.name).toBe('Móviles');
      expect(both.body.description).toBe('Teléfonos y accesorios');

      // Colliding case-insensitively with another active category.
      const conflict = await request(server())
        .patch(`/api/categories/${catAId}`)
        .set('Cookie', admin.cookie)
        .send({ name: 'TABLETS' });
      expect(conflict.status).toBe(409);
      expect(conflict.body.code).toBe('CATEGORY_ALREADY_EXISTS');

      // Validation errors.
      const emptyBody = await request(server())
        .patch(`/api/categories/${catAId}`)
        .set('Cookie', admin.cookie)
        .send({});
      expect(emptyBody.status).toBe(400);
      expect(emptyBody.body.code).toBe('EMPTY_CATEGORY_UPDATE');

      const arrayBody = await request(server())
        .patch(`/api/categories/${catAId}`)
        .set('Cookie', admin.cookie)
        .send([]);
      expect(arrayBody.status).toBe(400);

      const nullBody = await request(server())
        .patch(`/api/categories/${catAId}`)
        .set('Cookie', admin.cookie)
        .set('Content-Type', 'application/json')
        .send('null');
      expect(nullBody.status).toBe(400);

      const badId = await request(server())
        .patch('/api/categories/invalid-uuid')
        .set('Cookie', admin.cookie)
        .send({ name: 'Nuevo' });
      expect(badId.status).toBe(400);
      expect(badId.body.code).toBe('INVALID_CATEGORY_ID');

      const badName = await request(server())
        .patch(`/api/categories/${catAId}`)
        .set('Cookie', admin.cookie)
        .send({ name: '' });
      expect(badName.status).toBe(400);
      expect(badName.body.code).toBe('INVALID_CATEGORY_NAME');

      const badDesc = await request(server())
        .patch(`/api/categories/${catAId}`)
        .set('Cookie', admin.cookie)
        .send({ description: 42 });
      expect(badDesc.status).toBe(400);
      expect(badDesc.body.code).toBe('INVALID_CATEGORY_DESCRIPTION');

      // Nonexistent and soft-deleted categories.
      const missing = await request(server())
        .patch(`/api/categories/${NON_EXISTENT_ID}`)
        .set('Cookie', admin.cookie)
        .send({ name: 'Fantasma' });
      expect(missing.status).toBe(404);

      await request(server())
        .delete(`/api/categories/${catBId}`)
        .set('Cookie', admin.cookie)
        .expect(204);

      const deletedPatch = await request(server())
        .patch(`/api/categories/${catBId}`)
        .set('Cookie', admin.cookie)
        .send({ name: 'Tablets Pro' });
      expect(deletedPatch.status).toBe(404);
    });
  });

  describe('DELETE /api/categories/:id and RN-41 preservation (CU-14, S5)', () => {
    it('enforces auth/role guards and returns 400/404 for invalid, missing, or already deleted categories', async () => {
      const noAuth = await request(server()).delete(`/api/categories/${NON_EXISTENT_ID}`);
      expect(noAuth.status).toBe(401);

      for (const session of [customer, technician, supervisor]) {
        const forbidden = await request(server())
          .delete(`/api/categories/${NON_EXISTENT_ID}`)
          .set('Cookie', session.cookie);
        expect(forbidden.status).toBe(403);
      }

      const badId = await request(server())
        .delete('/api/categories/invalid-uuid')
        .set('Cookie', admin.cookie);
      expect(badId.status).toBe(400);
      expect(badId.body.code).toBe('INVALID_CATEGORY_ID');

      const missing = await request(server())
        .delete(`/api/categories/${NON_EXISTENT_ID}`)
        .set('Cookie', admin.cookie);
      expect(missing.status).toBe(404);
      expect(missing.body.code).toBe('CATEGORY_NOT_FOUND');

      const created = await request(server())
        .post('/api/categories')
        .set('Cookie', admin.cookie)
        .send({ name: 'Impresoras' });
      const categoryId = readCategoryId(created.body);

      const deleted = await request(server())
        .delete(`/api/categories/${categoryId}`)
        .set('Cookie', admin.cookie);
      expect(deleted.status).toBe(204);

      const secondDelete = await request(server())
        .delete(`/api/categories/${categoryId}`)
        .set('Cookie', admin.cookie);
      expect(secondDelete.status).toBe(404);
      expect(secondDelete.body.code).toBe('CATEGORY_NOT_FOUND');
    });

    it('preserves orders and certifications_categories references after soft delete and allows recreating with a new UUID', async () => {
      const created = await request(server())
        .post('/api/categories')
        .set('Cookie', admin.cookie)
        .send({ name: 'Electrodomésticos', description: 'Línea blanca' });
      expect(created.status).toBe(201);
      const oldCategoryId = readCategoryId(created.body);

      const [order]: Array<{ id: string }> = await dataSource.query(
        `INSERT INTO orders (customer_id, category_id, title, description, status)
         VALUES ($1, $2, 'Lavarropas', 'No centrifuga', 'SEARCHING')
         RETURNING id`,
        [customer.id, oldCategoryId],
      );
      const [certification]: Array<{ id: string }> = await dataSource.query(
        `INSERT INTO certifications (issuer, name, status, start_date, technician_id)
         VALUES ('UTN', 'Técnico en línea blanca', 'APPROVED', '2024-01-15', $1)
         RETURNING id`,
        [technician.id],
      );
      await dataSource.query(
        `INSERT INTO certifications_categories (certification_id, category_id)
         VALUES ($1, $2)`,
        [certification.id, oldCategoryId],
      );

      const delRes = await request(server())
        .delete(`/api/categories/${oldCategoryId}`)
        .set('Cookie', admin.cookie);
      expect(delRes.status).toBe(204);

      const categoryRows: Array<{ id: string; deleted_at: Date | null }> = await dataSource.query(
        'SELECT id, deleted_at FROM categories WHERE id = $1',
        [oldCategoryId],
      );
      expect(categoryRows).toHaveLength(1);
      expect(categoryRows[0].deleted_at).not.toBeNull();

      const orderRows: Array<{ category_id: string }> = await dataSource.query(
        'SELECT category_id FROM orders WHERE id = $1',
        [order.id],
      );
      expect(orderRows[0].category_id).toBe(oldCategoryId);

      const certCatRows: Array<{ category_id: string }> = await dataSource.query(
        'SELECT category_id FROM certifications_categories WHERE certification_id = $1',
        [certification.id],
      );
      expect(certCatRows[0].category_id).toBe(oldCategoryId);

      const recreated = await request(server())
        .post('/api/categories')
        .set('Cookie', admin.cookie)
        .send({ name: 'electrodomésticos', description: 'Nueva versión' });
      expect(recreated.status).toBe(201);
      const newCategoryId = readCategoryId(recreated.body);
      expect(newCategoryId).not.toBe(oldCategoryId);

      const orderRowsAfter: Array<{ category_id: string }> = await dataSource.query(
        'SELECT category_id FROM orders WHERE id = $1',
        [order.id],
      );
      expect(orderRowsAfter[0].category_id).toBe(oldCategoryId);

      const certCatRowsAfter: Array<{ category_id: string }> = await dataSource.query(
        'SELECT category_id FROM certifications_categories WHERE certification_id = $1',
        [certification.id],
      );
      expect(certCatRowsAfter[0].category_id).toBe(oldCategoryId);
    });
  });
});
