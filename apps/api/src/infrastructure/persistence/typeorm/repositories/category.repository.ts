import { Inject, Injectable } from '@nestjs/common';
import { IsNull, type DataSource } from 'typeorm';
import { Category } from '../../../../domain/entities/category.entity';
import { CategoryError } from '../../../../domain/errors/category.error';
import type {
  CategoryRepository,
  FindCategoriesQuery,
  FindCategoriesResult,
} from '../../../../domain/repositories/category.repository';
import { CategoryEntity } from '../models/category.model';
import { BaseTypeOrmRepository } from './base.repository';
import { TYPEORM_DATA_SOURCE } from './user.repository';

const UNIQUE_VIOLATION_CODE = '23505';
const ACTIVE_NAME_UNIQUE_CONSTRAINT = 'uq_categories_active_name';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function matchesActiveNameUniqueViolation(candidate: Record<string, unknown>): boolean {
  return (
    candidate.code === UNIQUE_VIOLATION_CODE &&
    candidate.constraint === ACTIVE_NAME_UNIQUE_CONSTRAINT
  );
}

function isUniqueViolationError(error: unknown): boolean {
  if (!isRecord(error)) {
    return false;
  }
  if (isRecord(error.driverError) && matchesActiveNameUniqueViolation(error.driverError)) {
    return true;
  }
  return matchesActiveNameUniqueViolation(error);
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

@Injectable()
export class TypeOrmCategoryRepository
  extends BaseTypeOrmRepository<CategoryEntity, Category, string>
  implements CategoryRepository
{
  protected readonly target = CategoryEntity;
  protected readonly idColumn = 'id' as const;

  constructor(@Inject(TYPEORM_DATA_SOURCE) private readonly dataSource: DataSource) {
    super();
  }

  protected async getDataSource(): Promise<DataSource> {
    return this.dataSource;
  }

  protected toDomain(entity: CategoryEntity): Category {
    return Category.reconstitute({
      id: entity.id,
      name: entity.name,
      description: entity.description,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      deletedAt: entity.deletedAt,
    });
  }

  protected toPersistence(category: Category): CategoryEntity {
    const entity = new CategoryEntity();
    entity.id = category.id;
    entity.name = category.name;
    entity.description = category.description;
    entity.createdAt = category.createdAt;
    entity.updatedAt = category.updatedAt;
    entity.deletedAt = category.deletedAt;
    return entity;
  }

  override async save(domain: Category): Promise<Category> {
    try {
      return await super.save(domain);
    } catch (error: unknown) {
      if (isUniqueViolationError(error)) {
        throw new CategoryError('CATEGORY_ALREADY_EXISTS');
      }
      throw error;
    }
  }

  override async delete(id: string): Promise<void> {
    await this.softDelete(id, new Date());
  }

  async findActiveById(id: string): Promise<Category | null> {
    const repository = await this.getRepository();
    const entity = await repository.findOne({
      where: { id, deletedAt: IsNull() },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findActiveByNameInsensitive(name: string): Promise<Category | null> {
    const repository = await this.getRepository();
    const entity = await repository
      .createQueryBuilder('category')
      .where('LOWER(category.name) = LOWER(:name)', { name })
      .andWhere('category.deleted_at IS NULL')
      .getOne();
    return entity ? this.toDomain(entity) : null;
  }

  async findPaginated(query: FindCategoriesQuery): Promise<FindCategoriesResult> {
    const repository = await this.getRepository();
    const qb = repository.createQueryBuilder('category');

    if (!query.includeDeleted) {
      qb.andWhere('category.deleted_at IS NULL');
    }

    if (query.search) {
      const pattern = `%${escapeLikePattern(query.search)}%`;
      qb.andWhere(
        "(category.name ILIKE :pattern ESCAPE '\\' OR COALESCE(category.description, '') ILIKE :pattern ESCAPE '\\')",
        { pattern },
      );
    }

    const total = await qb.getCount();
    const entities = await qb
      .orderBy('LOWER(category.name)', 'ASC')
      .addOrderBy('category.created_at', 'ASC')
      .addOrderBy('category.id', 'ASC')
      .offset((query.page - 1) * query.limit)
      .limit(query.limit)
      .getMany();

    return {
      items: entities.map((entity) => this.toDomain(entity)),
      total,
    };
  }

  async softDelete(id: string, deletedAt: Date): Promise<boolean> {
    const result = await this.dataSource
      .createQueryBuilder()
      .update(CategoryEntity)
      .set({ deletedAt, updatedAt: deletedAt })
      .where('id = :id', { id })
      .andWhere('deleted_at IS NULL')
      .execute();
    return (result.affected ?? 0) > 0;
  }
}
