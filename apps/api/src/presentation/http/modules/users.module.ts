import { Module } from '@nestjs/common';
import { GetProfileUseCase } from '../../../application/use-cases/users/get-profile.use-case';
import { UpdateProfileUseCase } from '../../../application/use-cases/users/update-profile.use-case';
import { UsersController } from '../controllers/users.controller';
import { AuthModule } from './auth.module';

@Module({
  imports: [AuthModule],
  controllers: [UsersController],
  providers: [GetProfileUseCase, UpdateProfileUseCase],
})
export class UsersModule {}
