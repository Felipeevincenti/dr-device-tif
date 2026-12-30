import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch, UseGuards } from '@nestjs/common';
import type { AuthenticatedUserDto } from '../../../application/dtos/auth/authenticated-user.dto';
import type {
  ProfileResponseDto,
  UpdateProfileInput,
} from '../../../application/dtos/users/profile.dto';
import { DeactivateAccountUseCase } from '../../../application/use-cases/users/deactivate-account.use-case';
import { GetProfileUseCase } from '../../../application/use-cases/users/get-profile.use-case';
import { UpdateProfileUseCase } from '../../../application/use-cases/users/update-profile.use-case';
import { UserError } from '../../../domain/errors/user.error';
import { CurrentUser } from '../decorators/current-user.decorator';
import { AuthGuard } from '../guards/auth.guard';

const PROFILE_FIELDS: Readonly<Record<string, keyof UpdateProfileInput>> = {
  name: 'name',
  last_name: 'lastName',
  user_name: 'userName',
  email: 'email',
  phone: 'phone',
  current_password: 'currentPassword',
};

// Unknown fields (such as `role`) are rejected instead of being silently ignored.
function parseProfileBody(rawBody: unknown): UpdateProfileInput {
  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    throw new UserError('INVALID_PROFILE_BODY');
  }
  const input: UpdateProfileInput = {};
  for (const [key, value] of Object.entries(rawBody)) {
    if (!Object.hasOwn(PROFILE_FIELDS, key)) {
      throw new UserError('NON_EDITABLE_PROFILE_FIELD', `El campo "${key}" no se puede editar`);
    }
    input[PROFILE_FIELDS[key]] = value;
  }
  return input;
}

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(
    private readonly getProfileUseCase: GetProfileUseCase,
    private readonly updateProfileUseCase: UpdateProfileUseCase,
    private readonly deactivateAccountUseCase: DeactivateAccountUseCase,
  ) {}

  @Get('me')
  getProfile(@CurrentUser() user: AuthenticatedUserDto): Promise<ProfileResponseDto> {
    return this.getProfileUseCase.execute(user.id);
  }

  @Patch('me')
  updateProfile(
    @CurrentUser() user: AuthenticatedUserDto,
    @Body() rawBody: unknown,
  ): Promise<ProfileResponseDto> {
    return this.updateProfileUseCase.execute(user.id, parseProfileBody(rawBody));
  }

  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  deactivate(@CurrentUser() user: AuthenticatedUserDto): Promise<void> {
    return this.deactivateAccountUseCase.execute(user.id);
  }
}
