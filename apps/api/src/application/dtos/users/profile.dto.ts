import type { User } from '../../../domain/entities/user.entity';
import type { AuthenticatedUserDto } from '../auth/authenticated-user.dto';

export type ProfileResponseDto = AuthenticatedUserDto;

export function toProfileResponseDto(user: User): ProfileResponseDto {
  return {
    id: user.id,
    name: user.name,
    lastName: user.lastName,
    userName: user.userName,
    email: user.email,
    phone: user.phone,
    role: [...user.role],
    emailVerified: user.emailVerified,
  };
}
