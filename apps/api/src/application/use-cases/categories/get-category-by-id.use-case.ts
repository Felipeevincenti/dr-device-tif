import { Inject, Injectable } from '@nestjs/common';
import { Category } from '../../../domain/entities/category.entity';
import { CategoryError } from '../../../domain/errors/category.error';
import {
  CATEGORY_REPOSITORY,
  type CategoryRepository,
} from '../../../domain/repositories/category.repository';
import {
  toCategoryResponseDto,
  type CategoryResponseDto,
} from '../../dtos/categories/category.dto';

@Injectable()
export class GetCategoryByIdUseCase {
  constructor(
    @Inject(CATEGORY_REPOSITORY) private readonly categoryRepository: CategoryRepository,
  ) {}

  async execute(rawId: unknown): Promise<CategoryResponseDto> {
    const id = Category.validateId(rawId);
    const category = await this.categoryRepository.findActiveById(id);
    if (!category) {
      throw new CategoryError('CATEGORY_NOT_FOUND');
    }
    return toCategoryResponseDto(category);
  }
}
