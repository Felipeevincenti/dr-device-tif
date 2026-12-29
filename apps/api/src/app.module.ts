import { Module } from '@nestjs/common';
import { HealthController } from './presentation/http/controllers/health.controller';
import { AuthModule } from './presentation/http/modules/auth.module';
import { CategoriesModule } from './presentation/http/modules/categories.module';
import { StorageModule } from './presentation/http/modules/storage.module';

@Module({
  imports: [StorageModule, AuthModule, CategoriesModule],
  controllers: [HealthController],
})
export class AppModule {}
