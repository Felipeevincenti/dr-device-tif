import type { Category } from '../../../domain/entities/category.entity';

export interface CategoryResponseDto {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface CreateCategoryInput {
  name: unknown;
  description?: unknown;
}

export interface UpdateCategoryInput {
  id: unknown;
  hasName: boolean;
  name?: unknown;
  hasDescription: boolean;
  description?: unknown;
}

export interface ListCategoriesInput {
  page: number;
  limit: number;
  search?: string;
  includeDeleted: boolean;
}

export function toCategoryResponseDto(category: Category): CategoryResponseDto {
  return {
    id: category.id,
    name: category.name,
    description: category.description,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
    deletedAt: category.deletedAt ? category.deletedAt.toISOString() : null,
  };
}
