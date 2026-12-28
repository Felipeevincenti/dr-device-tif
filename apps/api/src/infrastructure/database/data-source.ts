import 'reflect-metadata';
import { DataSource } from 'typeorm';
import type { Environment } from '../config/environment';
import { entities } from '../persistence/typeorm/models';

export function createDataSource(database: Environment['database']): DataSource {
  return new DataSource({
    type: 'postgres',
    host: database.host,
    port: database.port,
    username: database.user,
    password: database.password,
    database: database.name,
    entities,
    migrations: [__dirname + '/migrations/*{.ts,.js}'],
    synchronize: false,
    uuidExtension: 'pgcrypto',
  });
}
