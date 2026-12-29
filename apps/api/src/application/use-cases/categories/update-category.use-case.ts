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
  type UpdateCategoryInput,
} from '../../dtos/categories/category.dto';

@Injectable()
export class UpdateCategoryUseCase {
  constructor(
    @Inject(CATEGORY_REPOSITORY) private readonly categoryRepository: CategoryRepository,
  ) {}

  async execute(input: UpdateCategoryInput): Promise<CategoryResponseDto> {
    const id = Category.validateId(input.id);
    const existing = await this.categoryRepository.findActiveById(id);
    if (!existing) {
      throw new CategoryError('CATEGORY_NOT_FOUND');
    }

    const updated = existing.update({
      hasName: input.hasName,
      name: input.name,
      hasDescription: input.hasDescription,
      description: input.description,
    });

    if (input.hasName) {
      const conflict = await this.categoryRepository.findActiveByNameInsensitive(updated.name);
      if (conflict && conflict.id !== existing.id) {
        throw new CategoryError('CATEGORY_ALREADY_EXISTS');
      }
    }

    const saved = await this.categoryRepository.save(updated);
    return toCategoryResponseDto(saved);
  }
}
