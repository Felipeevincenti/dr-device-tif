import { Module } from '@nestjs/common';
import { DeactivateAccountUseCase } from '../../../application/use-cases/users/deactivate-account.use-case';
import { InactivateExpiredAccountsUseCase } from '../../../application/use-cases/users/inactivate-expired-accounts.use-case';
import { GetProfileUseCase } from '../../../application/use-cases/users/get-profile.use-case';
import { UpdateProfileUseCase } from '../../../application/use-cases/users/update-profile.use-case';
import {
  ACCOUNT_LIFECYCLE_REPOSITORY,
  EXPIRED_ACCOUNT_REPOSITORY,
} from '../../../domain/repositories/account-lifecycle.repository';
import { DatabaseModule } from '../../../infrastructure/database/database.module';
import { TypeOrmAccountLifecycleRepository } from '../../../infrastructure/persistence/typeorm/repositories/account-lifecycle.repository';
import { InactivateExpiredAccountsJob } from '../../../infrastructure/scheduling/inactivate-expired-accounts.job';
import { UsersController } from '../controllers/users.controller';
import { AuthModule } from './auth.module';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [UsersController],
  providers: [
    TypeOrmAccountLifecycleRepository,
    { provide: ACCOUNT_LIFECYCLE_REPOSITORY, useExisting: TypeOrmAccountLifecycleRepository },
    { provide: EXPIRED_ACCOUNT_REPOSITORY, useExisting: TypeOrmAccountLifecycleRepository },
    InactivateExpiredAccountsUseCase,
    InactivateExpiredAccountsJob,
    GetProfileUseCase,
    UpdateProfileUseCase,
    DeactivateAccountUseCase,
  ],
})
export class UsersModule {}
