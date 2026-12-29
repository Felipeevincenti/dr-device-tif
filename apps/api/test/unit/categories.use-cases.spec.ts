import { Category } from '../../src/domain/entities/category.entity';
import { CategoryError } from '../../src/domain/errors/category.error';
import type { CategoryRepository } from '../../src/domain/repositories/category.repository';
import { CreateCategoryUseCase } from '../../src/application/use-cases/categories/create-category.use-case';
import { DeleteCategoryUseCase } from '../../src/application/use-cases/categories/delete-category.use-case';
import { GetCategoryByIdUseCase } from '../../src/application/use-cases/categories/get-category-by-id.use-case';
import { ListCategoriesUseCase } from '../../src/application/use-cases/categories/list-categories.use-case';
import { UpdateCategoryUseCase } from '../../src/application/use-cases/categories/update-category.use-case';

const ACTIVE_ID = '550e8400-e29b-41d4-a716-446655440000';
const OTHER_ID = '660e8400-e29b-41d4-a716-446655440001';
const BASE_DATE = new Date('2026-02-01T08:00:00.000Z');
const DELETED_DATE = new Date('2026-02-02T09:30:00.000Z');

function makeCategory(overrides?: {
  id?: string;
  name?: string;
  description?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}): Category {
  return Category.reconstitute({
    id: overrides?.id ?? ACTIVE_ID,
    name: overrides?.name ?? 'Smartphones',
    description: overrides?.description !== undefined ? overrides.description : 'Teléfonos móviles',
    createdAt: overrides?.createdAt ?? BASE_DATE,
    updatedAt: overrides?.updatedAt ?? BASE_DATE,
    deletedAt: overrides?.deletedAt !== undefined ? overrides.deletedAt : null,
  });
}

function createMockRepository(): jest.Mocked<CategoryRepository> {
  return {
    findById: jest.fn(),
    findAll: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
    findActiveById: jest.fn(),
    findActiveByNameInsensitive: jest.fn(),
    findPaginated: jest.fn(),
    softDelete: jest.fn(),
  };
}

describe('Categories use cases', () => {
  describe('ListCategoriesUseCase', () => {
    it('returns totalPages 0 for empty results and forwards query params', async () => {
      const repo = createMockRepository();
      repo.findPaginated.mockResolvedValue({ items: [], total: 0 });
      const useCase = new ListCategoriesUseCase(repo);

      const result = await useCase.execute({
        page: 1,
        limit: 20,
        search: 'phone',
        includeDeleted: true,
      });

      expect(repo.findPaginated).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        search: 'phone',
        includeDeleted: true,
      });
      expect(result).toEqual({
        data: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      });
    });

    it('computes totalPages for exact multiple and remainder and maps camelCase DTOs', async () => {
      const repo = createMockRepository();
      const active = makeCategory();
      const deleted = makeCategory({
        id: OTHER_ID,
        name: 'Tablets',
        description: null,
        deletedAt: DELETED_DATE,
      });
      repo.findPaginated
        .mockResolvedValueOnce({ items: [active, deleted], total: 40 })
        .mockResolvedValueOnce({ items: [active], total: 41 });
      const useCase = new ListCategoriesUseCase(repo);

      const exact = await useCase.execute({ page: 1, limit: 20, includeDeleted: true });
      const remainder = await useCase.execute({ page: 3, limit: 20, includeDeleted: false });

      expect(exact.meta).toEqual({ page: 1, limit: 20, total: 40, totalPages: 2 });
      expect(exact.data).toEqual([
        {
          id: ACTIVE_ID,
          name: 'Smartphones',
          description: 'Teléfonos móviles',
          createdAt: BASE_DATE.toISOString(),
          updatedAt: BASE_DATE.toISOString(),
          deletedAt: null,
        },
        {
          id: OTHER_ID,
          name: 'Tablets',
          description: null,
          createdAt: BASE_DATE.toISOString(),
          updatedAt: BASE_DATE.toISOString(),
          deletedAt: DELETED_DATE.toISOString(),
        },
      ]);
      expect(remainder.meta).toEqual({ page: 3, limit: 20, total: 41, totalPages: 3 });
    });
  });

  describe('GetCategoryByIdUseCase', () => {
    it('returns the active category DTO', async () => {
      const repo = createMockRepository();
      repo.findActiveById.mockResolvedValue(makeCategory());
      const useCase = new GetCategoryByIdUseCase(repo);

      const result = await useCase.execute(ACTIVE_ID);

      expect(repo.findActiveById).toHaveBeenCalledWith(ACTIVE_ID);
      expect(result).toEqual({
        id: ACTIVE_ID,
        name: 'Smartphones',
        description: 'Teléfonos móviles',
        createdAt: BASE_DATE.toISOString(),
        updatedAt: BASE_DATE.toISOString(),
        deletedAt: null,
      });
    });

    it('rejects an invalid UUID without calling repository', async () => {
      const repo = createMockRepository();
      const useCase = new GetCategoryByIdUseCase(repo);

      await expect(useCase.execute('bad-id')).rejects.toMatchObject({
        code: 'INVALID_CATEGORY_ID',
        category: 'VALIDATION',
      });
      expect(repo.findActiveById).not.toHaveBeenCalled();
    });

    it('throws CATEGORY_NOT_FOUND when repository returns null', async () => {
      const repo = createMockRepository();
      repo.findActiveById.mockResolvedValue(null);
      const useCase = new GetCategoryByIdUseCase(repo);

      await expect(useCase.execute(ACTIVE_ID)).rejects.toMatchObject({
        code: 'CATEGORY_NOT_FOUND',
        category: 'NOT_FOUND',
      });
    });
  });

  describe('CreateCategoryUseCase', () => {
    it('creates a category with trimmed name preserving casing and trimmed description', async () => {
      const repo = createMockRepository();
      repo.findActiveByNameInsensitive.mockResolvedValue(null);
      repo.save.mockImplementation(async (category) => category);
      const useCase = new CreateCategoryUseCase(repo);

      const result = await useCase.execute({
        name: '  SmartPhones  ',
        description: '  Equipos móviles  ',
      });

      expect(repo.findActiveByNameInsensitive).toHaveBeenCalledWith('SmartPhones');
      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(result.name).toBe('SmartPhones');
      expect(result.description).toBe('Equipos móviles');
      expect(result.deletedAt).toBeNull();
    });

    it('rejects active case-insensitive duplicates with CATEGORY_ALREADY_EXISTS', async () => {
      const repo = createMockRepository();
      repo.findActiveByNameInsensitive.mockResolvedValue(makeCategory({ name: 'Smartphones' }));
      const useCase = new CreateCategoryUseCase(repo);

      await expect(useCase.execute({ name: 'smartphones' })).rejects.toMatchObject({
        code: 'CATEGORY_ALREADY_EXISTS',
        category: 'CONFLICT',
      });
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('allows creation when only a soft-deleted category had the same name', async () => {
      const repo = createMockRepository();
      repo.findActiveByNameInsensitive.mockResolvedValue(null);
      repo.save.mockImplementation(async (category) => category);
      const useCase = new CreateCategoryUseCase(repo);

      const result = await useCase.execute({ name: 'Consolas', description: '' });

      expect(result.name).toBe('Consolas');
      expect(result.description).toBeNull();
      expect(repo.save).toHaveBeenCalledTimes(1);
    });
  });

  describe('UpdateCategoryUseCase', () => {
    it('partially updates name and clears description with empty string or null', async () => {
      const repo = createMockRepository();
      repo.findActiveById.mockResolvedValue(makeCategory());
      repo.findActiveByNameInsensitive.mockResolvedValue(null);
      repo.save.mockImplementation(async (category) => category);
      const useCase = new UpdateCategoryUseCase(repo);

      const clearedWithEmpty = await useCase.execute({
        id: ACTIVE_ID,
        hasName: false,
        hasDescription: true,
        description: '',
      });
      const clearedWithNull = await useCase.execute({
        id: ACTIVE_ID,
        hasName: true,
        name: '  Audio  ',
        hasDescription: true,
        description: null,
      });

      expect(clearedWithEmpty.name).toBe('Smartphones');
      expect(clearedWithEmpty.description).toBeNull();
      expect(clearedWithNull.name).toBe('Audio');
      expect(clearedWithNull.description).toBeNull();
    });

    it('allows self-casing change when conflicting record has the same id', async () => {
      const repo = createMockRepository();
      const existing = makeCategory({ id: ACTIVE_ID, name: 'smartphones' });
      repo.findActiveById.mockResolvedValue(existing);
      repo.findActiveByNameInsensitive.mockResolvedValue(existing);
      repo.save.mockImplementation(async (category) => category);
      const useCase = new UpdateCategoryUseCase(repo);

      const result = await useCase.execute({
        id: ACTIVE_ID,
        hasName: true,
        name: 'SmartPhones',
        hasDescription: false,
      });

      expect(result.name).toBe('SmartPhones');
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('rejects name collision with another active category', async () => {
      const repo = createMockRepository();
      repo.findActiveById.mockResolvedValue(makeCategory({ id: ACTIVE_ID, name: 'Smartphones' }));
      repo.findActiveByNameInsensitive.mockResolvedValue(
        makeCategory({ id: OTHER_ID, name: 'Laptops' }),
      );
      const useCase = new UpdateCategoryUseCase(repo);

      await expect(
        useCase.execute({
          id: ACTIVE_ID,
          hasName: true,
          name: 'laptops',
          hasDescription: false,
        }),
      ).rejects.toMatchObject({
        code: 'CATEGORY_ALREADY_EXISTS',
        category: 'CONFLICT',
      });
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('throws CATEGORY_NOT_FOUND when category does not exist or is soft-deleted', async () => {
      const repo = createMockRepository();
      repo.findActiveById.mockResolvedValue(null);
      const useCase = new UpdateCategoryUseCase(repo);

      await expect(
        useCase.execute({
          id: ACTIVE_ID,
          hasName: true,
          name: 'Updated',
          hasDescription: false,
        }),
      ).rejects.toMatchObject({
        code: 'CATEGORY_NOT_FOUND',
        category: 'NOT_FOUND',
      });
    });

    it('throws EMPTY_CATEGORY_UPDATE when no fields are provided', async () => {
      const repo = createMockRepository();
      repo.findActiveById.mockResolvedValue(makeCategory());
      const useCase = new UpdateCategoryUseCase(repo);

      await expect(
        useCase.execute({
          id: ACTIVE_ID,
          hasName: false,
          hasDescription: false,
        }),
      ).rejects.toMatchObject({
        code: 'EMPTY_CATEGORY_UPDATE',
        category: 'VALIDATION',
      });
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('throws INVALID_CATEGORY_ID for invalid UUID', async () => {
      const repo = createMockRepository();
      const useCase = new UpdateCategoryUseCase(repo);

      await expect(
        useCase.execute({
          id: 'not-a-uuid',
          hasName: true,
          name: 'Audio',
          hasDescription: false,
        }),
      ).rejects.toMatchObject({
        code: 'INVALID_CATEGORY_ID',
        category: 'VALIDATION',
      });
      expect(repo.findActiveById).not.toHaveBeenCalled();
    });
  });

  describe('DeleteCategoryUseCase', () => {
    it('validates UUID and throws INVALID_CATEGORY_ID without calling repository', async () => {
      const repo = createMockRepository();
      const useCase = new DeleteCategoryUseCase(repo);

      await expect(useCase.execute('invalid-uuid')).rejects.toMatchObject({
        code: 'INVALID_CATEGORY_ID',
        category: 'VALIDATION',
      });
      expect(repo.softDelete).not.toHaveBeenCalled();
    });

    it('calls softDelete with id and current Date when category exists', async () => {
      const repo = createMockRepository();
      repo.softDelete.mockResolvedValue(true);
      const useCase = new DeleteCategoryUseCase(repo);

      await expect(useCase.execute(ACTIVE_ID)).resolves.toBeUndefined();
      expect(repo.softDelete).toHaveBeenCalledWith(ACTIVE_ID, expect.any(Date));
    });

    it('throws CATEGORY_NOT_FOUND when softDelete returns false', async () => {
      const repo = createMockRepository();
      repo.softDelete.mockResolvedValue(false);
      const useCase = new DeleteCategoryUseCase(repo);

      await expect(useCase.execute(ACTIVE_ID)).rejects.toBeInstanceOf(CategoryError);
      await expect(useCase.execute(ACTIVE_ID)).rejects.toMatchObject({
        code: 'CATEGORY_NOT_FOUND',
        category: 'NOT_FOUND',
      });
    });
  });
});
