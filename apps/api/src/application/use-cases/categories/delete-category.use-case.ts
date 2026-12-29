import { Inject, Injectable } from '@nestjs/common';
import { Category } from '../../../domain/entities/category.entity';
import { CategoryError } from '../../../domain/errors/category.error';
import {
  CATEGORY_REPOSITORY,
  type CategoryRepository,
} from '../../../domain/repositories/category.repository';

@Injectable()
export class DeleteCategoryUseCase {
  constructor(
    @Inject(CATEGORY_REPOSITORY) private readonly categoryRepository: CategoryRepository,
  ) {}

  async execute(rawId: unknown): Promise<void> {
    const id = Category.validateId(rawId);
    const deleted = await this.categoryRepository.softDelete(id, new Date());
    if (!deleted) {
      throw new CategoryError('CATEGORY_NOT_FOUND');
    }
  }
}
