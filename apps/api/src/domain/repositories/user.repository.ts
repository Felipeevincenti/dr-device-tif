import { User } from '../entities/user.entity';
import type { BaseRepository } from './base.repository';

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export interface UserRepository extends BaseRepository<User, string> {
  findActiveById(id: string): Promise<User | null>;
  findActiveByEmail(email: string): Promise<User | null>;
  findActiveByUserName(userName: string): Promise<User | null>;
  reactivateIfWithinWindow(id: string, now: Date): Promise<boolean>;
}
