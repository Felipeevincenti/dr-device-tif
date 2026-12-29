import { Inject, Injectable } from '@nestjs/common';
import {
  CATEGORY_REPOSITORY,
  type CategoryRepository,
} from '../../../domain/repositories/category.repository';
import type { PaginatedResponse } from '../../../presentation/http/contracts/paginated-response.contract';
import {
  toCategoryResponseDto,
  type CategoryResponseDto,
  type ListCategoriesInput,
} from '../../dtos/categories/category.dto';

@Injectable()
export class ListCategoriesUseCase {
  constructor(
    @Inject(CATEGORY_REPOSITORY) private readonly categoryRepository: CategoryRepository,
  ) {}

  async execute(input: ListCategoriesInput): Promise<PaginatedResponse<CategoryResponseDto>> {
    const { items, total } = await this.categoryRepository.findPaginated({
      page: input.page,
      limit: input.limit,
      search: input.search,
      includeDeleted: input.includeDeleted,
    });
    const totalPages = total === 0 ? 0 : Math.ceil(total / input.limit);

    return {
      data: items.map(toCategoryResponseDto),
      meta: {
        page: input.page,
        limit: input.limit,
        total,
        totalPages,
      },
    };
  }
}
