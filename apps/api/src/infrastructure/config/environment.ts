export interface Environment {
  port: number;
  database: {
    host: string;
    port: number;
    user: string;
    password: string;
    name: string;
  };
}

export interface AuthEnvironment {
  secret: string;
  baseUrl: string;
  frontendUrl: string;
  isProduction: boolean;
}

const MIN_AUTH_SECRET_LENGTH = 32;

function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

function port(env: NodeJS.ProcessEnv, name: string): number {
  const value = required(env, name);
  if (!/^\d+$/.test(value)) {
    throw new Error(`${name} must be a valid port`);
  }
  const parsed = Number(value);
  if (parsed < 1 || parsed > 65535) {
    throw new Error(`${name} must be a valid port`);
  }
  return parsed;
}

function url(env: NodeJS.ProcessEnv, name: string): string {
  const value = required(env, name);
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid URL`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`${name} must be a valid URL`);
  }
  return value.replace(/\/+$/, '');
}

export function loadEnvironment(env: NodeJS.ProcessEnv): Environment {
  return {
    port: port(env, 'PORT'),
    database: {
      host: required(env, 'DB_HOST'),
      port: port(env, 'DB_PORT'),
      user: required(env, 'DB_USER'),
      password: required(env, 'DB_PASSWORD'),
      name: required(env, 'DB_NAME'),
    },
  };
}

export function loadAuthEnvironment(env: NodeJS.ProcessEnv): AuthEnvironment {
  const secret = required(env, 'BETTER_AUTH_SECRET');
  if (secret.length < MIN_AUTH_SECRET_LENGTH) {
    throw new Error(
      `BETTER_AUTH_SECRET must be at least ${MIN_AUTH_SECRET_LENGTH} characters`,
    );
  }
  return {
    secret,
    baseUrl: url(env, 'BETTER_AUTH_URL'),
    frontendUrl: url(env, 'FRONTEND_URL'),
    isProduction: env.NODE_ENV?.trim() === 'production',
  };
}
