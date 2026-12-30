import { Inject, Injectable } from '@nestjs/common';
import { UserError } from '../../../domain/errors/user.error';
import { USER_REPOSITORY, type UserRepository } from '../../../domain/repositories/user.repository';
import {
  toProfileResponseDto,
  type ProfileResponseDto,
  type UpdateProfileInput,
} from '../../dtos/users/profile.dto';
import {
  PASSWORD_VERIFIER,
  type PasswordVerifier,
} from '../../interfaces/password-verifier.interface';

@Injectable()
export class UpdateProfileUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
    @Inject(PASSWORD_VERIFIER) private readonly passwordVerifier: PasswordVerifier,
  ) {}

  async execute(userId: string, input: UpdateProfileInput): Promise<ProfileResponseDto> {
    const user = await this.userRepository.findActiveById(userId);
    if (!user) {
      throw new UserError('USER_NOT_FOUND');
    }

    const changes = user.buildProfileChanges(input);

    // A stolen session must not be enough to take over the account through its email.
    if (changes.email !== undefined && changes.email !== user.email) {
      await this.assertCurrentPassword(userId, input.currentPassword);
    }

    // RN-42: active accounts, including recently deleted ones, keep their identifiers.
    if (changes.email !== undefined) {
      const owner = await this.userRepository.findActiveByEmail(changes.email);
      if (owner && owner.id !== userId) {
        throw new UserError('EMAIL_ALREADY_EXISTS');
      }
    }
    if (changes.userName !== undefined) {
      const owner = await this.userRepository.findActiveByUserName(changes.userName);
      if (owner && owner.id !== userId) {
        throw new UserError('USER_NAME_ALREADY_EXISTS');
      }
    }

    const updated = await this.userRepository.updateProfile(userId, changes);
    if (!updated) {
      throw new UserError('USER_NOT_FOUND');
    }
    return toProfileResponseDto(updated);
  }

  private async assertCurrentPassword(userId: string, password: unknown): Promise<void> {
    if (typeof password !== 'string' || password.length === 0) {
      throw new UserError('CURRENT_PASSWORD_REQUIRED');
    }
    if (!(await this.passwordVerifier.verify(userId, password))) {
      throw new UserError('INVALID_PASSWORD');
    }
  }
}
