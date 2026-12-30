import { Module } from '@nestjs/common';
import { HealthController } from './presentation/http/controllers/health.controller';
import { AuthModule } from './presentation/http/modules/auth.module';
import { CategoriesModule } from './presentation/http/modules/categories.module';
import { StorageModule } from './presentation/http/modules/storage.module';
import { UsersModule } from './presentation/http/modules/users.module';

@Module({
  imports: [StorageModule, AuthModule, CategoriesModule, UsersModule],
  controllers: [HealthController],
})
export class AppModule {}
