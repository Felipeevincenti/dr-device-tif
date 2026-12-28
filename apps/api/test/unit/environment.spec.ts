import { loadEnvironment } from '../../src/infrastructure/config/environment';

const validEnvironment = {
  PORT: '3000',
  DB_HOST: 'localhost',
  DB_PORT: '5432',
  DB_USER: 'dr_device',
  DB_PASSWORD: 'development',
  DB_NAME: 'dr_device',
};

describe('loadEnvironment', () => {
  it('parses a valid environment', () => {
    expect(loadEnvironment(validEnvironment)).toEqual({
      port: 3000,
      database: {
        host: 'localhost',
        port: 5432,
        user: 'dr_device',
        password: 'development',
        name: 'dr_device',
      },
    });
  });

  it.each(['PORT', 'DB_PORT'])('rejects an invalid %s', (key) => {
    expect(() => loadEnvironment({ ...validEnvironment, [key]: 'not-a-port' })).toThrow(key);
  });

  it('rejects a missing database password', () => {
    expect(() => loadEnvironment({ ...validEnvironment, DB_PASSWORD: '' })).toThrow(
      'DB_PASSWORD',
    );
  });
});
