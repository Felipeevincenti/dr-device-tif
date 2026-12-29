import { Category, CATEGORY_NAME_MAX_LENGTH } from '../../src/domain/entities/category.entity';
import { CategoryError } from '../../src/domain/errors/category.error';

const VALID_ID = '550e8400-e29b-41d4-a716-446655440000';
const BASE_DATE = new Date('2026-01-15T10:00:00.000Z');
const LATER_DATE = new Date('2026-01-16T12:30:00.000Z');

describe('Category entity', () => {
  describe('create', () => {
    it('creates an active category with trimmed name preserving casing and trimmed description', () => {
      const category = Category.create({
        name: '  SmartPhones & Tablets  ',
        description: '  Reparación de equipos móviles  ',
        now: BASE_DATE,
      });

      expect(Category.validateId(category.id)).toBe(category.id);
      expect(category.name).toBe('SmartPhones & Tablets');
      expect(category.description).toBe('Reparación de equipos móviles');
      expect(category.createdAt).toEqual(BASE_DATE);
      expect(category.updatedAt).toEqual(BASE_DATE);
      expect(category.deletedAt).toBeNull();
      expect(category.isDeleted()).toBe(false);
    });

    it('accepts a name of exactly 100 characters', () => {
      const name = 'A'.repeat(CATEGORY_NAME_MAX_LENGTH);
      const category = Category.create({ name, now: BASE_DATE });

      expect(category.name).toBe(name);
      expect(category.name.length).toBe(CATEGORY_NAME_MAX_LENGTH);
    });

    it('rejects a name exceeding 100 characters', () => {
      const name = 'A'.repeat(CATEGORY_NAME_MAX_LENGTH + 1);

      expect(() => Category.create({ name })).toThrow(CategoryError);
      try {
        Category.create({ name });
      } catch (error: unknown) {
        expect(error).toBeInstanceOf(CategoryError);
        expect((error as CategoryError).code).toBe('INVALID_CATEGORY_NAME');
        expect((error as CategoryError).category).toBe('VALIDATION');
      }
    });

    it.each(['', '   ', '\t\n', null, undefined, 123, {}])(
      'rejects invalid name value %p',
      (invalidName) => {
        try {
          Category.create({ name: invalidName });
          fail('Expected CategoryError to be thrown');
        } catch (error: unknown) {
          expect(error).toBeInstanceOf(CategoryError);
          expect((error as CategoryError).code).toBe('INVALID_CATEGORY_NAME');
        }
      },
    );

    it.each([undefined, null, '', '   ', '\t\n'])(
      'normalizes description %p to null',
      (rawDescription) => {
        const category = Category.create({
          name: 'Laptops',
          description: rawDescription,
          now: BASE_DATE,
        });

        expect(category.description).toBeNull();
      },
    );

    it.each([123, true, {}, []])(
      'rejects non-string description %p',
      (invalidDescription) => {
        try {
          Category.create({ name: 'Laptops', description: invalidDescription });
          fail('Expected CategoryError to be thrown');
        } catch (error: unknown) {
          expect(error).toBeInstanceOf(CategoryError);
          expect((error as CategoryError).code).toBe('INVALID_CATEGORY_DESCRIPTION');
        }
      },
    );

    it('rejects invalid explicit id', () => {
      try {
        Category.create({ id: 'invalid-uuid', name: 'Laptops', now: BASE_DATE });
        fail('Expected CategoryError to be thrown');
      } catch (error: unknown) {
        expect(error).toBeInstanceOf(CategoryError);
        expect((error as CategoryError).code).toBe('INVALID_CATEGORY_ID');
      }
    });
  });

  describe('validateId', () => {
    it('accepts valid lowercase and uppercase UUIDs', () => {
      expect(Category.validateId(VALID_ID)).toBe(VALID_ID);
      expect(Category.validateId(VALID_ID.toUpperCase())).toBe(VALID_ID.toUpperCase());
    });

    it.each([
      '',
      'not-a-uuid',
      '550e8400-e29b-41d4-a716-44665544000',
      ` ${VALID_ID} `,
      '550e8400-e29b-41d4-a716-44665544000g',
      null,
      undefined,
      42,
      {},
    ])('rejects invalid id %p', (invalidId) => {
      try {
        Category.validateId(invalidId);
        fail('Expected CategoryError to be thrown');
      } catch (error: unknown) {
        expect(error).toBeInstanceOf(CategoryError);
        expect((error as CategoryError).code).toBe('INVALID_CATEGORY_ID');
        expect((error as CategoryError).category).toBe('VALIDATION');
      }
    });
  });

  describe('update', () => {
    const createActive = () =>
      Category.reconstitute({
        id: VALID_ID,
        name: 'Audio',
        description: 'Parlantes y auriculares',
        createdAt: BASE_DATE,
        updatedAt: BASE_DATE,
        deletedAt: null,
      });

    it('updates only name while preserving description and immutability', () => {
      const original = createActive();
      const updated = original.update({
        hasName: true,
        name: '  Audio Pro  ',
        hasDescription: false,
        now: LATER_DATE,
      });

      expect(updated.id).toBe(VALID_ID);
      expect(updated.name).toBe('Audio Pro');
      expect(updated.description).toBe('Parlantes y auriculares');
      expect(updated.createdAt).toEqual(BASE_DATE);
      expect(updated.updatedAt).toEqual(LATER_DATE);
      expect(updated.deletedAt).toBeNull();
      expect(original.name).toBe('Audio');
      expect(original.updatedAt).toEqual(BASE_DATE);
    });

    it('updates only description while preserving name', () => {
      const original = createActive();
      const updated = original.update({
        hasName: false,
        hasDescription: true,
        description: '  Equipos de sonido  ',
        now: LATER_DATE,
      });

      expect(updated.name).toBe('Audio');
      expect(updated.description).toBe('Equipos de sonido');
      expect(updated.updatedAt).toEqual(LATER_DATE);
    });

    it.each(['', '   ', null])('clears description when given %p', (clearValue) => {
      const original = createActive();
      const updated = original.update({
        hasName: false,
        hasDescription: true,
        description: clearValue,
        now: LATER_DATE,
      });

      expect(updated.name).toBe('Audio');
      expect(updated.description).toBeNull();
      expect(updated.updatedAt).toEqual(LATER_DATE);
    });

    it('updates both name and description', () => {
      const original = createActive();
      const updated = original.update({
        hasName: true,
        name: 'Sonido',
        hasDescription: true,
        description: 'Consolas y micrófonos',
        now: LATER_DATE,
      });

      expect(updated.name).toBe('Sonido');
      expect(updated.description).toBe('Consolas y micrófonos');
      expect(updated.updatedAt).toEqual(LATER_DATE);
    });

    it('rejects an empty update with EMPTY_CATEGORY_UPDATE', () => {
      const original = createActive();

      try {
        original.update({ hasName: false, hasDescription: false, now: LATER_DATE });
        fail('Expected CategoryError to be thrown');
      } catch (error: unknown) {
        expect(error).toBeInstanceOf(CategoryError);
        expect((error as CategoryError).code).toBe('EMPTY_CATEGORY_UPDATE');
        expect((error as CategoryError).category).toBe('VALIDATION');
      }
    });

    it('rejects updating a soft-deleted category with CATEGORY_NOT_FOUND', () => {
      const deleted = createActive().softDelete(LATER_DATE);

      try {
        deleted.update({ hasName: false, hasDescription: false, now: LATER_DATE });
        fail('Expected CategoryError to be thrown');
      } catch (error: unknown) {
        expect(error).toBeInstanceOf(CategoryError);
        expect((error as CategoryError).code).toBe('CATEGORY_NOT_FOUND');
        expect((error as CategoryError).category).toBe('NOT_FOUND');
      }
    });
  });

  describe('softDelete', () => {
    it('sets deletedAt and updatedAt without mutating original instance', () => {
      const original = Category.reconstitute({
        id: VALID_ID,
        name: 'Consolas',
        description: null,
        createdAt: BASE_DATE,
        updatedAt: BASE_DATE,
        deletedAt: null,
      });

      const deleted = original.softDelete(LATER_DATE);

      expect(deleted.isDeleted()).toBe(true);
      expect(deleted.deletedAt).toEqual(LATER_DATE);
      expect(deleted.updatedAt).toEqual(LATER_DATE);
      expect(deleted.createdAt).toEqual(BASE_DATE);
      expect(original.isDeleted()).toBe(false);
      expect(original.deletedAt).toBeNull();
    });

    it('rejects deleting an already soft-deleted category with CATEGORY_NOT_FOUND', () => {
      const deleted = Category.reconstitute({
        id: VALID_ID,
        name: 'Consolas',
        description: null,
        createdAt: BASE_DATE,
        updatedAt: BASE_DATE,
        deletedAt: LATER_DATE,
      });

      try {
        deleted.softDelete(new Date('2026-01-17T00:00:00.000Z'));
        fail('Expected CategoryError to be thrown');
      } catch (error: unknown) {
        expect(error).toBeInstanceOf(CategoryError);
        expect((error as CategoryError).code).toBe('CATEGORY_NOT_FOUND');
        expect((error as CategoryError).category).toBe('NOT_FOUND');
      }
    });
  });
});
