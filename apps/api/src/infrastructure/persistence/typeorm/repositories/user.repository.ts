import { Inject, Injectable } from '@nestjs/common';
import { QueryFailedError, type DataSource } from 'typeorm';
import {
  REACTIVATION_WINDOW_MS,
  User,
  type ProfileChanges,
} from '../../../../domain/entities/user.entity';
import { Role } from '../../../../domain/enums/role.enum';
import { UserError } from '../../../../domain/errors/user.error';
import type { UserRepository } from '../../../../domain/repositories/user.repository';
import { UserEntity } from '../models/user.model';
import { BaseTypeOrmRepository } from './base.repository';
import { parsePgEnumArray } from './better-auth.adapter';

export const TYPEORM_DATA_SOURCE = Symbol('TYPEORM_DATA_SOURCE');

const PG_UNIQUE_VIOLATION = '23505';

// The partial unique indexes are the last guard when two requests race for the same value.
function toUniquenessError(error: unknown): unknown {
  if (!(error instanceof QueryFailedError)) return error;
  const driverError: { code?: string; constraint?: string } = error.driverError;
  if (driverError.code !== PG_UNIQUE_VIOLATION) return error;
  if (driverError.constraint === 'uq_users_email_active') {
    return new UserError('EMAIL_ALREADY_EXISTS');
  }
  if (driverError.constraint === 'uq_users_user_name_active') {
    return new UserError('USER_NAME_ALREADY_EXISTS');
  }
  return error;
}

@Injectable()
export class TypeOrmUserRepository
  extends BaseTypeOrmRepository<UserEntity, User, string>
  implements UserRepository
{
  protected readonly target = UserEntity;
  protected readonly idColumn = 'id' as const;

  constructor(@Inject(TYPEORM_DATA_SOURCE) private readonly dataSource: DataSource) {
    super();
  }

  protected async getDataSource(): Promise<DataSource> {
    return this.dataSource;
  }

  protected toDomain(entity: UserEntity): User {
    const parsedRoles = parsePgEnumArray(entity.role);
    return User.reconstitute({
      id: entity.id,
      name: entity.name,
      lastName: entity.lastName,
      userName: entity.userName,
      email: entity.email,
      phone: entity.phone,
      role: Array.isArray(parsedRoles) ? (parsedRoles as Role[]) : [],
      emailVerified: entity.emailVerified,
      isActive: entity.isActive,
      deletedAt: entity.deletedAt,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    });
  }

  protected toPersistence(user: User): UserEntity {
    const entity = new UserEntity();
    entity.id = user.id;
    entity.name = user.name;
    entity.lastName = user.lastName;
    entity.userName = user.userName;
    entity.email = user.email;
    entity.phone = user.phone;
    entity.role = [...user.role];
    entity.emailVerified = user.emailVerified;
    entity.isActive = user.isActive;
    entity.deletedAt = user.deletedAt;
    entity.createdAt = user.createdAt;
    entity.updatedAt = user.updatedAt;
    return entity;
  }

  override async findById(id: string): Promise<User | null> {
    return this.findActiveById(id);
  }

  override async findAll(): Promise<User[]> {
    const repository = await this.getRepository();
    const entities = await repository.find({ where: { isActive: true } });
    return entities.map((entity) => this.toDomain(entity));
  }

  // Soft delete per RN-14/RN-34/RN-35: users are never physically removed.
  override async delete(id: string): Promise<void> {
    const now = new Date();
    await this.dataSource
      .createQueryBuilder()
      .update(UserEntity)
      .set({ deletedAt: now, updatedAt: now })
      .where('id = :id', { id })
      .andWhere('is_active = true')
      .andWhere('deleted_at IS NULL')
      .execute();
  }

  async findActiveById(id: string): Promise<User | null> {
    const repository = await this.getRepository();
    const entity = await repository.findOne({ where: { id, isActive: true } });
    return entity ? this.toDomain(entity) : null;
  }

  async findActiveByEmail(email: string): Promise<User | null> {
    const repository = await this.getRepository();
    const entity = await repository.findOne({ where: { email, isActive: true } });
    return entity ? this.toDomain(entity) : null;
  }

  async findActiveByUserName(userName: string): Promise<User | null> {
    const repository = await this.getRepository();
    const entity = await repository.findOne({ where: { userName, isActive: true } });
    return entity ? this.toDomain(entity) : null;
  }

  async updateProfile(id: string, changes: ProfileChanges): Promise<User | null> {
    try {
      const result = await this.dataSource
        .createQueryBuilder()
        .update(UserEntity)
        .set({ ...changes, updatedAt: new Date() })
        .where('id = :id', { id })
        .andWhere('is_active = true')
        .andWhere('deleted_at IS NULL')
        .execute();
      if (!result.affected) return null;
    } catch (error: unknown) {
      throw toUniquenessError(error);
    }
    return this.findActiveById(id);
  }

  async reactivateIfWithinWindow(id: string, now: Date): Promise<boolean> {
    const earliestAllowed = new Date(now.getTime() - REACTIVATION_WINDOW_MS);
    const result = await this.dataSource
      .createQueryBuilder()
      .update(UserEntity)
      .set({ deletedAt: null, updatedAt: now })
      .where('id = :id', { id })
      .andWhere('is_active = true')
      .andWhere('deleted_at IS NOT NULL')
      .andWhere('deleted_at >= :earliestAllowed', { earliestAllowed })
      .execute();
    return (result.affected ?? 0) > 0;
  }
}
