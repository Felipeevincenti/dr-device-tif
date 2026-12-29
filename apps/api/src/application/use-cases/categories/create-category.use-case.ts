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
  type CreateCategoryInput,
} from '../../dtos/categories/category.dto';

@Injectable()
export class CreateCategoryUseCase {
  constructor(
    @Inject(CATEGORY_REPOSITORY) private readonly categoryRepository: CategoryRepository,
  ) {}

  async execute(input: CreateCategoryInput): Promise<CategoryResponseDto> {
    const category = Category.create({
      name: input.name,
      description: input.description,
    });
    const existing = await this.categoryRepository.findActiveByNameInsensitive(category.name);
    if (existing) {
      throw new CategoryError('CATEGORY_ALREADY_EXISTS');
    }
    const saved = await this.categoryRepository.save(category);
    return toCategoryResponseDto(saved);
  }
}
