import { loadAuthEnvironment, loadEnvironment } from '../../src/infrastructure/config/environment';

const validBase = {
  PORT: '3000',
  DB_HOST: 'localhost',
  DB_PORT: '5433',
  DB_USER: 'dr_device',
  DB_PASSWORD: 'development_only',
  DB_NAME: 'dr_device',
};

const validAuth = {
  BETTER_AUTH_SECRET: 'a-very-long-development-secret-value-at-least-32-chars',
  BETTER_AUTH_URL: 'http://localhost:3000',
  FRONTEND_URL: 'http://localhost:3001',
  NODE_ENV: 'development',
};

describe('loadAuthEnvironment', () => {
  it('parses valid auth environment independently from base environment', () => {
    expect(loadEnvironment(validBase)).toEqual({
      port: 3000,
      database: {
        host: 'localhost',
        port: 5433,
        user: 'dr_device',
        password: 'development_only',
        name: 'dr_device',
      },
    });
    expect(loadAuthEnvironment(validAuth)).toEqual({
      secret: validAuth.BETTER_AUTH_SECRET,
      baseUrl: 'http://localhost:3000',
      frontendUrl: 'http://localhost:3001',
      isProduction: false,
    });
  });

  it('flags production mode when NODE_ENV is production', () => {
    expect(loadAuthEnvironment({ ...validAuth, NODE_ENV: 'production' }).isProduction).toBe(true);
  });

  it('rejects missing or short BETTER_AUTH_SECRET', () => {
    expect(() => loadAuthEnvironment({ ...validAuth, BETTER_AUTH_SECRET: '' })).toThrow(
      'BETTER_AUTH_SECRET',
    );
    expect(() => loadAuthEnvironment({ ...validAuth, BETTER_AUTH_SECRET: 'too-short' })).toThrow(
      'BETTER_AUTH_SECRET',
    );
  });

  it.each(['BETTER_AUTH_URL', 'FRONTEND_URL'])('rejects invalid URL for %s', (key) => {
    expect(() => loadAuthEnvironment({ ...validAuth, [key]: 'not-a-url' })).toThrow(key);
  });
});
