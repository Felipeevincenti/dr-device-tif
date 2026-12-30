import { Inject, Injectable } from '@nestjs/common';
import { UserError } from '../../../domain/errors/user.error';
import { USER_REPOSITORY, type UserRepository } from '../../../domain/repositories/user.repository';
import { toProfileResponseDto, type ProfileResponseDto } from '../../dtos/users/profile.dto';

@Injectable()
export class GetProfileUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly userRepository: UserRepository) {}

  async execute(userId: string): Promise<ProfileResponseDto> {
    const user = await this.userRepository.findActiveById(userId);
    if (!user) {
      throw new UserError('USER_NOT_FOUND');
    }
    return toProfileResponseDto(user);
  }
}
