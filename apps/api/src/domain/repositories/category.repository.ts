import type { Category } from '../entities/category.entity';
import type { BaseRepository } from './base.repository';

export const CATEGORY_REPOSITORY = Symbol('CATEGORY_REPOSITORY');

export interface FindCategoriesQuery {
  page: number;
  limit: number;
  search?: string;
  includeDeleted: boolean;
}

export interface FindCategoriesResult {
  items: Category[];
  total: number;
}

export interface CategoryRepository extends BaseRepository<Category, string> {
  findActiveById(id: string): Promise<Category | null>;
  findActiveByNameInsensitive(name: string): Promise<Category | null>;
  findPaginated(query: FindCategoriesQuery): Promise<FindCategoriesResult>;
  softDelete(id: string, deletedAt: Date): Promise<boolean>;
}
