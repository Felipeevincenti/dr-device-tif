import type { IncomingMessage, ServerResponse } from 'node:http';

export type BetterAuthStatus =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INTERNAL_SERVER_ERROR';

export interface BetterAuthWhere {
  operator?:
    | 'eq'
    | 'ne'
    | 'lt'
    | 'lte'
    | 'gt'
    | 'gte'
    | 'in'
    | 'not_in'
    | 'contains'
    | 'starts_with'
    | 'ends_with';
  value: string | number | boolean | string[] | number[] | Date | null;
  field: string;
  connector?: 'AND' | 'OR';
  mode?: 'sensitive' | 'insensitive';
}

export interface BetterAuthCustomAdapter {
  create: (input: {
    model: string;
    data: Record<string, unknown>;
    select?: string[];
  }) => Promise<Record<string, unknown>>;
  findOne: (input: {
    model: string;
    where: BetterAuthWhere[];
    select?: string[];
  }) => Promise<Record<string, unknown> | null>;
  findMany: (input: {
    model: string;
    where?: BetterAuthWhere[];
    limit?: number;
    select?: string[];
    sortBy?: { field: string; direction: 'asc' | 'desc' };
    offset?: number;
  }) => Promise<Array<Record<string, unknown>>>;
  count: (input: {
    model: string;
    where?: BetterAuthWhere[];
  }) => Promise<number>;
  update: (input: {
    model: string;
    where: BetterAuthWhere[];
    update: Record<string, unknown>;
  }) => Promise<Record<string, unknown> | null>;
  updateMany: (input: {
    model: string;
    where: BetterAuthWhere[];
    update: Record<string, unknown>;
  }) => Promise<number>;
  delete: (input: {
    model: string;
    where: BetterAuthWhere[];
  }) => Promise<void>;
  deleteMany: (input: {
    model: string;
    where: BetterAuthWhere[];
  }) => Promise<number>;
  consumeOne: (input: {
    model: string;
    where: BetterAuthWhere[];
  }) => Promise<Record<string, unknown> | null>;
}

export interface BetterAuthAdapterFactoryConfig {
  adapterId: string;
  adapterName?: string;
  supportsNumericIds?: boolean;
  supportsUUIDs?: boolean;
  supportsJSON?: boolean;
  supportsDates?: boolean;
  supportsBooleans?: boolean;
  supportsArrays?: boolean;
  disableIdGeneration?: boolean;
  transaction?: false | (<R>(callback: (trx: unknown) => Promise<R>) => Promise<R>);
  debugLogs?: boolean;
}

export interface BetterAuthHookContext {
  path: string;
  method?: string;
  body?: Record<string, unknown>;
  request?: Request;
  headers?: Headers;
  context: {
    newSession?: {
      session: Record<string, unknown>;
      user: Record<string, unknown>;
    } | null;
    returned?: unknown;
    internalAdapter: {
      deleteUserSessions: (userId: string) => Promise<void>;
    };
  };
  json: (body: unknown, init?: { status?: number }) => Response;
}

export interface BetterAuthSessionResult {
  session: {
    id: string;
    userId: string;
    expiresAt: Date | string;
    token?: string;
  };
  user: {
    id: string;
    email: string;
    name: string;
    lastName?: string;
    userName?: string;
    phone?: string | null;
    role?: string[];
    emailVerified?: boolean;
  };
}

export interface BetterAuthContext {
  internalAdapter: {
    findCredentialAccount: (userId: string) => Promise<{ password?: string | null } | null>;
  };
  password: {
    verify: (input: { hash: string; password: string }) => Promise<boolean>;
  };
}

export interface BetterAuthInstance {
  $context: Promise<BetterAuthContext>;
  handler: (request: Request) => Promise<Response>;
  api: {
    getSession: (input: { headers: Headers }) => Promise<BetterAuthSessionResult | null>;
  };
}

export interface BetterAuthApiErrorConstructor {
  new (status: BetterAuthStatus, body: { message: string; code?: string }): Error;
}

export interface BetterAuthModules {
  betterAuth: (options: Record<string, unknown>) => BetterAuthInstance;
  APIError: BetterAuthApiErrorConstructor;
  createAuthMiddleware: (
    handler: (ctx: BetterAuthHookContext) => Promise<unknown>,
  ) => (ctx: BetterAuthHookContext) => Promise<unknown>;
  createAdapterFactory: (options: {
    config: BetterAuthAdapterFactoryConfig;
    adapter: () => BetterAuthCustomAdapter;
  }) => (options: unknown) => unknown;
  toNodeHandler: (
    auth: BetterAuthInstance,
  ) => (req: IncomingMessage, res: ServerResponse) => Promise<void>;
  fromNodeHeaders: (headers: IncomingMessage['headers']) => Headers;
}

// Node 24 supports require(esm) natively; getBuiltinModule bypasses Jest 29's CJS VM transform.
function getNativeRequire(): NodeRequire {
  const builtinModule = process.getBuiltinModule('module') as {
    createRequire: (filename: string) => NodeRequire;
  };
  return builtinModule.createRequire(__filename);
}

let cachedModules: Promise<BetterAuthModules> | undefined;

export function loadBetterAuthModules(): Promise<BetterAuthModules> {
  cachedModules ??= Promise.resolve()
    .then(() => {
      const nodeRequire = getNativeRequire();
      const mainMod = nodeRequire('better-auth') as Pick<BetterAuthModules, 'betterAuth'>;
      const apiMod = nodeRequire('better-auth/api') as Pick<
        BetterAuthModules,
        'APIError' | 'createAuthMiddleware'
      >;
      const adaptersMod = nodeRequire('better-auth/adapters') as Pick<
        BetterAuthModules,
        'createAdapterFactory'
      >;
      const nodeMod = nodeRequire('better-auth/node') as Pick<
        BetterAuthModules,
        'toNodeHandler' | 'fromNodeHeaders'
      >;
      return {
        betterAuth: mainMod.betterAuth,
        APIError: apiMod.APIError,
        createAuthMiddleware: apiMod.createAuthMiddleware,
        createAdapterFactory: adaptersMod.createAdapterFactory,
        toNodeHandler: nodeMod.toNodeHandler,
        fromNodeHeaders: nodeMod.fromNodeHeaders,
      };
    })
    .catch((error: unknown) => {
      cachedModules = undefined;
      throw error;
    });
  return cachedModules;
}
