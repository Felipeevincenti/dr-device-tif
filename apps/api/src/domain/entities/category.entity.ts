import { randomUUID } from 'node:crypto';
import { CategoryError } from '../errors/category.error';

export const CATEGORY_NAME_MAX_LENGTH = 100;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface CategoryProps {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface CreateCategoryParams {
  id?: string;
  name: unknown;
  description?: unknown;
  now?: Date;
}

export interface UpdateCategoryParams {
  hasName: boolean;
  name?: unknown;
  hasDescription: boolean;
  description?: unknown;
  now?: Date;
}

export class Category {
  public readonly id: string;
  public readonly name: string;
  public readonly description: string | null;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;
  public readonly deletedAt: Date | null;

  private constructor(props: CategoryProps) {
    this.id = props.id;
    this.name = props.name;
    this.description = props.description;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    this.deletedAt = props.deletedAt;
  }

  static normalizeName(raw: unknown): string {
    if (typeof raw !== 'string') {
      throw new CategoryError('INVALID_CATEGORY_NAME');
    }
    const normalized = raw.trim();
    if (normalized.length === 0 || normalized.length > CATEGORY_NAME_MAX_LENGTH) {
      throw new CategoryError('INVALID_CATEGORY_NAME');
    }
    return normalized;
  }

  static normalizeDescription(raw: unknown): string | null {
    if (raw === undefined || raw === null) {
      return null;
    }
    if (typeof raw !== 'string') {
      throw new CategoryError('INVALID_CATEGORY_DESCRIPTION');
    }
    const normalized = raw.trim();
    return normalized.length === 0 ? null : normalized;
  }

  static validateId(raw: unknown): string {
    if (typeof raw !== 'string' || !UUID_PATTERN.test(raw)) {
      throw new CategoryError('INVALID_CATEGORY_ID');
    }
    return raw;
  }

  static create(params: CreateCategoryParams): Category {
    const id = params.id !== undefined ? Category.validateId(params.id) : randomUUID();
    const now = params.now ?? new Date();
    return new Category({
      id,
      name: Category.normalizeName(params.name),
      description: Category.normalizeDescription(params.description),
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
  }

  static reconstitute(props: CategoryProps): Category {
    return new Category(props);
  }

  isDeleted(): boolean {
    return this.deletedAt !== null;
  }

  update(params: UpdateCategoryParams): Category {
    if (this.isDeleted()) {
      throw new CategoryError('CATEGORY_NOT_FOUND');
    }
    if (!params.hasName && !params.hasDescription) {
      throw new CategoryError('EMPTY_CATEGORY_UPDATE');
    }
    const name = params.hasName ? Category.normalizeName(params.name) : this.name;
    const description = params.hasDescription
      ? Category.normalizeDescription(params.description)
      : this.description;
    return new Category({
      id: this.id,
      name,
      description,
      createdAt: this.createdAt,
      updatedAt: params.now ?? new Date(),
      deletedAt: this.deletedAt,
    });
  }

  softDelete(now: Date = new Date()): Category {
    if (this.isDeleted()) {
      throw new CategoryError('CATEGORY_NOT_FOUND');
    }
    return new Category({
      id: this.id,
      name: this.name,
      description: this.description,
      createdAt: this.createdAt,
      updatedAt: now,
      deletedAt: now,
    });
  }
}
