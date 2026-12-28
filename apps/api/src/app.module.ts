import { Module } from '@nestjs/common';
import { HealthController } from './presentation/http/controllers/health.controller';
import { AuthModule } from './presentation/http/modules/auth.module';
import { StorageModule } from './presentation/http/modules/storage.module';

@Module({
  imports: [StorageModule, AuthModule],
  controllers: [HealthController],
})
export class AppModule {}
