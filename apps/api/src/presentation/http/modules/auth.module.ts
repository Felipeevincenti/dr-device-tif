import { Module } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { PASSWORD_VERIFIER } from '../../../application/interfaces/password-verifier.interface';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '../../../domain/repositories/user.repository';
import { loadAuthEnvironment } from '../../../infrastructure/config/environment';
import { DatabaseModule } from '../../../infrastructure/database/database.module';
import {
  TYPEORM_DATA_SOURCE,
  TypeOrmUserRepository,
} from '../../../infrastructure/persistence/typeorm/repositories/user.repository';
import {
  AUTH_INSTANCE,
  AUTH_MODULES,
  createAuthInstance,
  PASSWORD_RESET_CALLBACK,
  type OnPasswordResetCallback,
} from '../../../infrastructure/services/auth.factory';
import type {
  BetterAuthInstance,
  BetterAuthModules,
} from '../../../infrastructure/services/better-auth-loader.service';
import { BetterAuthPasswordVerifier } from '../../../infrastructure/services/better-auth-password-verifier.service';
import { AuthGuard } from '../guards/auth.guard';
import { RolesGuard } from '../guards/roles.guard';

const AUTH_BUNDLE = Symbol('AUTH_BUNDLE');

interface AuthBundle {
  auth: BetterAuthInstance;
  modules: BetterAuthModules;
}

@Module({
  imports: [DatabaseModule],
  providers: [
    {
      provide: USER_REPOSITORY,
      useClass: TypeOrmUserRepository,
    },
    {
      provide: PASSWORD_RESET_CALLBACK,
      useValue: undefined,
    },
    {
      provide: AUTH_BUNDLE,
      useFactory: async (
        dataSource: DataSource,
        userRepository: UserRepository,
        onPasswordReset: OnPasswordResetCallback | undefined,
      ): Promise<AuthBundle> => {
        const authEnv = loadAuthEnvironment(process.env);
        return createAuthInstance({
          authEnv,
          dataSource,
          userRepository,
          onPasswordReset,
        });
      },
      inject: [TYPEORM_DATA_SOURCE, USER_REPOSITORY, PASSWORD_RESET_CALLBACK],
    },
    {
      provide: AUTH_INSTANCE,
      useFactory: (bundle: AuthBundle): BetterAuthInstance => bundle.auth,
      inject: [AUTH_BUNDLE],
    },
    {
      provide: AUTH_MODULES,
      useFactory: (bundle: AuthBundle): BetterAuthModules => bundle.modules,
      inject: [AUTH_BUNDLE],
    },
    {
      provide: PASSWORD_VERIFIER,
      useClass: BetterAuthPasswordVerifier,
    },
    AuthGuard,
    RolesGuard,
  ],
  exports: [
    USER_REPOSITORY,
    PASSWORD_VERIFIER,
    AUTH_INSTANCE,
    AUTH_MODULES,
    AuthGuard,
    RolesGuard,
  ],
})
export class AuthModule {}
