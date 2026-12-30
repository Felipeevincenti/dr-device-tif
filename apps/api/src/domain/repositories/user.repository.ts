import { User, type ProfileChanges } from '../entities/user.entity';
import type { BaseRepository } from './base.repository';

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export interface UserRepository extends BaseRepository<User, string> {
  findActiveById(id: string): Promise<User | null>;
  findActiveByEmail(email: string): Promise<User | null>;
  findActiveByUserName(userName: string): Promise<User | null>;
  /** Writes only the given fields; returns null if the account is deleted or inactive. */
  updateProfile(id: string, changes: ProfileChanges): Promise<User | null>;
  reactivateIfWithinWindow(id: string, now: Date): Promise<boolean>;
}
