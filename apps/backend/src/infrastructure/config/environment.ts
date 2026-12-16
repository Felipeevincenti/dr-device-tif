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
