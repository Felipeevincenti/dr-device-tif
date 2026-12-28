import { Global, Inject, Module, type OnModuleDestroy } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { loadEnvironment } from '../config/environment';
import { createDataSource } from './data-source';
import { TYPEORM_DATA_SOURCE } from '../persistence/typeorm/repositories/user.repository';

@Global()
@Module({
  providers: [
    {
      provide: TYPEORM_DATA_SOURCE,
      useFactory: async (): Promise<DataSource> => {
        const { database } = loadEnvironment(process.env);
        const dataSource = createDataSource(database);
        return dataSource.initialize();
      },
    },
  ],
  exports: [TYPEORM_DATA_SOURCE],
})
export class DatabaseModule implements OnModuleDestroy {
  constructor(@Inject(TYPEORM_DATA_SOURCE) private readonly dataSource: DataSource) {}

  async onModuleDestroy(): Promise<void> {
    if (this.dataSource.isInitialized) {
      await this.dataSource.destroy();
    }
  }
}
