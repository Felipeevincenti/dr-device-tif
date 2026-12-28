import type { DataSource } from 'typeorm';
import type {
  BetterAuthCustomAdapter,
  BetterAuthModules,
  BetterAuthWhere,
} from '../../../services/better-auth-loader.service';

interface TableMapping {
  table: string;
  activeOnly: boolean;
  columns: Readonly<Record<string, string>>;
}

const TABLE_MAPPINGS: Readonly<Record<string, TableMapping>> = {
  user: {
    table: 'users',
    activeOnly: true,
    columns: {
      id: 'id',
      name: 'name',
      lastName: 'last_name',
      userName: 'user_name',
      email: 'email',
      emailVerified: 'email_verified',
      phone: 'phone',
      role: 'role',
      isActive: 'is_active',
      deletedAt: 'deleted_at',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  },
  session: {
    table: 'auth_sessions',
    activeOnly: false,
    columns: {
      id: 'id',
      userId: 'user_id',
      token: 'token',
      expiresAt: 'expires_at',
      ipAddress: 'ip_address',
      userAgent: 'user_agent',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  },
  account: {
    table: 'auth_accounts',
    activeOnly: false,
    columns: {
      id: 'id',
      accountId: 'account_id',
      providerId: 'provider_id',
      userId: 'user_id',
      accessToken: 'access_token',
      refreshToken: 'refresh_token',
      idToken: 'id_token',
      accessTokenExpiresAt: 'access_token_expires_at',
      refreshTokenExpiresAt: 'refresh_token_expires_at',
      scope: 'scope',
      password: 'password',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  },
  verification: {
    table: 'auth_verifications',
    activeOnly: false,
    columns: {
      id: 'id',
      identifier: 'identifier',
      value: 'value',
      expiresAt: 'expires_at',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  },
};

function getMapping(model: string): TableMapping {
  const mapping = TABLE_MAPPINGS[model];
  if (!mapping) {
    throw new Error(`Unsupported better-auth model: ${model}`);
  }
  return mapping;
}

function getColumn(mapping: TableMapping, field: string): string {
  const col = mapping.columns[field];
  if (col) return col;
  // Also accept already-mapped snake_case column names.
  if (Object.values(mapping.columns).includes(field)) return field;
  throw new Error(`Unsupported field "${field}" for model table "${mapping.table}"`);
}

export function parsePgEnumArray(value: unknown): unknown {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) return value;
  const inner = trimmed.slice(1, -1);
  if (!inner) return [];
  return inner.split(',').map((item) => item.trim().replace(/^"|"$/g, ''));
}

function mapRowToModel(
  mapping: TableMapping,
  row: Record<string, unknown>,
  select?: string[],
): Record<string, unknown> {
  const columnToField = new Map<string, string>();
  for (const [field, col] of Object.entries(mapping.columns)) {
    columnToField.set(col, field);
  }
  const selectedFields = select && select.length > 0 ? new Set(select) : null;
  const output: Record<string, unknown> = {};
  for (const [col, value] of Object.entries(row)) {
    const field = columnToField.get(col) ?? col;
    if (selectedFields && !selectedFields.has(field) && !selectedFields.has(col)) {
      continue;
    }
    output[field] = mapping.table === 'users' && col === 'role' ? parsePgEnumArray(value) : value;
  }
  return output;
}

function quoteIdent(ident: string): string {
  return `"${ident}"`;
}

function buildWhereClause(
  mapping: TableMapping,
  where: BetterAuthWhere[] | undefined,
  params: unknown[],
): string {
  const clauses: string[] = [];
  if (mapping.activeOnly) {
    clauses.push('"is_active" = true');
  }
  if (!where || where.length === 0) {
    return clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  }

  const andParts: string[] = [...clauses];
  const orParts: string[] = [];

  for (const clause of where) {
    const col = quoteIdent(getColumn(mapping, clause.field));
    const operator = clause.operator ?? 'eq';
    const insensitive = clause.mode === 'insensitive' && typeof clause.value === 'string';
    let expr: string;

    if (clause.value === null) {
      expr = operator === 'ne' ? `${col} IS NOT NULL` : `${col} IS NULL`;
    } else if (operator === 'eq') {
      params.push(clause.value);
      expr = insensitive ? `LOWER(${col}) = LOWER($${params.length})` : `${col} = $${params.length}`;
    } else if (operator === 'ne') {
      params.push(clause.value);
      expr = insensitive ? `LOWER(${col}) <> LOWER($${params.length})` : `${col} <> $${params.length}`;
    } else if (operator === 'lt') {
      params.push(clause.value);
      expr = `${col} < $${params.length}`;
    } else if (operator === 'lte') {
      params.push(clause.value);
      expr = `${col} <= $${params.length}`;
    } else if (operator === 'gt') {
      params.push(clause.value);
      expr = `${col} > $${params.length}`;
    } else if (operator === 'gte') {
      params.push(clause.value);
      expr = `${col} >= $${params.length}`;
    } else if (operator === 'in') {
      const list = Array.isArray(clause.value) ? clause.value : [clause.value];
      if (list.length === 0) {
        expr = 'FALSE';
      } else {
        params.push(list);
        expr = `${col} = ANY($${params.length})`;
      }
    } else if (operator === 'not_in') {
      const list = Array.isArray(clause.value) ? clause.value : [clause.value];
      if (list.length === 0) {
        expr = 'TRUE';
      } else {
        params.push(list);
        expr = `NOT (${col} = ANY($${params.length}))`;
      }
    } else if (operator === 'contains') {
      params.push(`%${String(clause.value)}%`);
      expr = insensitive ? `${col} ILIKE $${params.length}` : `${col} LIKE $${params.length}`;
    } else if (operator === 'starts_with') {
      params.push(`${String(clause.value)}%`);
      expr = insensitive ? `${col} ILIKE $${params.length}` : `${col} LIKE $${params.length}`;
    } else if (operator === 'ends_with') {
      params.push(`%${String(clause.value)}`);
      expr = insensitive ? `${col} ILIKE $${params.length}` : `${col} LIKE $${params.length}`;
    } else {
      throw new Error(`Unsupported where operator: ${operator}`);
    }

    if (clause.connector === 'OR') {
      orParts.push(expr);
    } else {
      andParts.push(expr);
    }
  }

  const combined: string[] = [...andParts];
  if (orParts.length > 0) {
    combined.push(`(${orParts.join(' OR ')})`);
  }
  return combined.length > 0 ? `WHERE ${combined.join(' AND ')}` : '';
}

function buildSelectList(mapping: TableMapping, select?: string[]): string {
  if (!select || select.length === 0) {
    return Object.values(mapping.columns).map(quoteIdent).join(', ');
  }
  const cols = new Set<string>();
  for (const field of select) {
    cols.add(quoteIdent(getColumn(mapping, field)));
  }
  return Array.from(cols).join(', ');
}

function normalizeInsertColumns(
  mapping: TableMapping,
  data: Record<string, unknown>,
): { cols: string[]; values: unknown[] } {
  const cols: string[] = [];
  const values: unknown[] = [];
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue;
    if (!(key in mapping.columns) && !Object.values(mapping.columns).includes(key)) {
      continue;
    }
    const col = getColumn(mapping, key);
    if (col === 'id' && (value === null || value === '')) continue;
    cols.push(col);
    values.push(value);
  }
  return { cols, values };
}

function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  if ('code' in error && error.code === '23505') return true;
  if ('driverError' in error && error.driverError && typeof error.driverError === 'object') {
    return 'code' in error.driverError && error.driverError.code === '23505';
  }
  return false;
}

export function createTypeOrmBetterAuthAdapter(
  dataSource: DataSource,
  modules: BetterAuthModules,
): (options: unknown) => unknown {
  const customAdapter: BetterAuthCustomAdapter = {
    async create({ model, data, select }) {
      const mapping = getMapping(model);
      const { cols, values } = normalizeInsertColumns(mapping, data);
      const placeholders = values.map((_, idx) => `$${idx + 1}`).join(', ');
      const sql = `INSERT INTO ${quoteIdent(mapping.table)} (${cols.map(quoteIdent).join(', ')}) VALUES (${placeholders}) RETURNING *`;
      try {
        const rows: Array<Record<string, unknown>> = await dataSource.query(sql, values);
        const created = rows[0];
        if (!created) {
          throw new Error(`Failed to insert record into ${mapping.table}`);
        }
        return mapRowToModel(mapping, created, select);
      } catch (error: unknown) {
        if (isPgUniqueViolation(error)) {
          throw new modules.APIError('CONFLICT', {
            message: 'El correo electrónico o el nombre de usuario ya está registrado',
          });
        }
        throw error;
      }
    },

    async findOne({ model, where, select }) {
      const mapping = getMapping(model);
      const params: unknown[] = [];
      const whereSql = buildWhereClause(mapping, where, params);
      const selectSql = buildSelectList(mapping, select);
      const sql = `SELECT ${selectSql} FROM ${quoteIdent(mapping.table)} ${whereSql} LIMIT 1`;
      const rows: Array<Record<string, unknown>> = await dataSource.query(sql, params);
      return rows[0] ? mapRowToModel(mapping, rows[0], select) : null;
    },

    async findMany({ model, where, limit, select, sortBy, offset }) {
      const mapping = getMapping(model);
      const params: unknown[] = [];
      const whereSql = buildWhereClause(mapping, where, params);
      const selectSql = buildSelectList(mapping, select);
      const orderSql = sortBy
        ? `ORDER BY ${quoteIdent(getColumn(mapping, sortBy.field))} ${sortBy.direction.toUpperCase() === 'DESC' ? 'DESC' : 'ASC'}`
        : '';
      let paginationSql = '';
      if (typeof limit === 'number') {
        params.push(limit);
        paginationSql += ` LIMIT $${params.length}`;
      }
      if (typeof offset === 'number') {
        params.push(offset);
        paginationSql += ` OFFSET $${params.length}`;
      }
      const sql = `SELECT ${selectSql} FROM ${quoteIdent(mapping.table)} ${whereSql} ${orderSql}${paginationSql}`;
      const rows: Array<Record<string, unknown>> = await dataSource.query(sql, params);
      return rows.map((row) => mapRowToModel(mapping, row, select));
    },

    async count({ model, where }) {
      const mapping = getMapping(model);
      const params: unknown[] = [];
      const whereSql = buildWhereClause(mapping, where, params);
      const sql = `SELECT COUNT(*)::text AS count FROM ${quoteIdent(mapping.table)} ${whereSql}`;
      const rows: Array<{ count: string }> = await dataSource.query(sql, params);
      return Number(rows[0]?.count ?? 0);
    },

    async update({ model, where, update }) {
      if (!where || where.length === 0) return null;
      const mapping = getMapping(model);
      const { cols, values } = normalizeInsertColumns(mapping, update);
      if (cols.length === 0) {
        return this.findOne({ model, where });
      }
      const params: unknown[] = [...values];
      const setSql = cols.map((col, idx) => `${quoteIdent(col)} = $${idx + 1}`).join(', ');
      const whereSql = buildWhereClause(mapping, where, params);
      const sql = `UPDATE ${quoteIdent(mapping.table)} SET ${setSql} WHERE "id" = (SELECT "id" FROM ${quoteIdent(mapping.table)} ${whereSql} LIMIT 1) RETURNING *`;
      try {
        const rows: Array<Record<string, unknown>> = await dataSource.query(sql, params);
        return rows[0] ? mapRowToModel(mapping, rows[0]) : null;
      } catch (error: unknown) {
        if (isPgUniqueViolation(error)) {
          throw new modules.APIError('CONFLICT', {
            message: 'El correo electrónico o el nombre de usuario ya está registrado',
          });
        }
        throw error;
      }
    },

    async updateMany({ model, where, update }) {
      const mapping = getMapping(model);
      const { cols, values } = normalizeInsertColumns(mapping, update);
      if (cols.length === 0) return 0;
      const params: unknown[] = [...values];
      const setSql = cols.map((col, idx) => `${quoteIdent(col)} = $${idx + 1}`).join(', ');
      const whereSql = buildWhereClause(mapping, where, params);
      const sql = `UPDATE ${quoteIdent(mapping.table)} SET ${setSql} ${whereSql} RETURNING "id"`;
      const result: unknown = await dataSource.query(sql, params);
      if (Array.isArray(result) && Array.isArray(result[0])) {
        return result[0].length;
      }
      return Array.isArray(result) ? result.length : 0;
    },

    async delete({ model, where }) {
      if (!where || where.length === 0) return;
      const mapping = getMapping(model);
      const params: unknown[] = [];
      const whereSql = buildWhereClause(mapping, where, params);
      const sql = `DELETE FROM ${quoteIdent(mapping.table)} WHERE "id" = (SELECT "id" FROM ${quoteIdent(mapping.table)} ${whereSql} LIMIT 1)`;
      await dataSource.query(sql, params);
    },

    async deleteMany({ model, where }) {
      const mapping = getMapping(model);
      const params: unknown[] = [];
      const whereSql = buildWhereClause(mapping, where, params);
      const sql = `DELETE FROM ${quoteIdent(mapping.table)} ${whereSql} RETURNING "id"`;
      const result: unknown = await dataSource.query(sql, params);
      if (Array.isArray(result) && Array.isArray(result[0])) {
        return result[0].length;
      }
      return Array.isArray(result) ? result.length : 0;
    },

    async consumeOne({ model, where }) {
      if (!where || where.length === 0) return null;
      const mapping = getMapping(model);
      const params: unknown[] = [];
      const whereSql = buildWhereClause(mapping, where, params);
      const sql = `DELETE FROM ${quoteIdent(mapping.table)} WHERE "id" = (SELECT "id" FROM ${quoteIdent(mapping.table)} ${whereSql} LIMIT 1) RETURNING *`;
      const result: unknown = await dataSource.query(sql, params);
      const rows = Array.isArray(result) && Array.isArray(result[0])
        ? (result[0] as Array<Record<string, unknown>>)
        : Array.isArray(result)
          ? (result as Array<Record<string, unknown>>)
          : [];
      return rows[0] ? mapRowToModel(mapping, rows[0]) : null;
    },
  };

  return modules.createAdapterFactory({
    config: {
      adapterId: 'typeorm-postgres-adapter',
      adapterName: 'TypeORM PostgreSQL Adapter',
      supportsNumericIds: false,
      supportsUUIDs: true,
      supportsJSON: true,
      supportsDates: true,
      supportsBooleans: true,
      supportsArrays: true,
      disableIdGeneration: true,
      transaction: false,
      debugLogs: false,
    },
    adapter: () => customAdapter,
  });
}
