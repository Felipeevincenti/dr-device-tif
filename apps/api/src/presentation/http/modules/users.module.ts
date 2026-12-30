import { Module } from '@nestjs/common';
import { DeactivateAccountUseCase } from '../../../application/use-cases/users/deactivate-account.use-case';
import { GetProfileUseCase } from '../../../application/use-cases/users/get-profile.use-case';
import { UpdateProfileUseCase } from '../../../application/use-cases/users/update-profile.use-case';
import { ACCOUNT_LIFECYCLE_REPOSITORY } from '../../../domain/repositories/account-lifecycle.repository';
import { DatabaseModule } from '../../../infrastructure/database/database.module';
import { TypeOrmAccountLifecycleRepository } from '../../../infrastructure/persistence/typeorm/repositories/account-lifecycle.repository';
import { UsersController } from '../controllers/users.controller';
import { AuthModule } from './auth.module';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [UsersController],
  providers: [
    { provide: ACCOUNT_LIFECYCLE_REPOSITORY, useClass: TypeOrmAccountLifecycleRepository },
    GetProfileUseCase,
    UpdateProfileUseCase,
    DeactivateAccountUseCase,
  ],
})
export class UsersModule {}
