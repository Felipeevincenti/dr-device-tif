import { Module } from '@nestjs/common';
import { CreateCategoryUseCase } from '../../../application/use-cases/categories/create-category.use-case';
import { DeleteCategoryUseCase } from '../../../application/use-cases/categories/delete-category.use-case';
import { GetCategoryByIdUseCase } from '../../../application/use-cases/categories/get-category-by-id.use-case';
import { ListCategoriesUseCase } from '../../../application/use-cases/categories/list-categories.use-case';
import { UpdateCategoryUseCase } from '../../../application/use-cases/categories/update-category.use-case';
import { CATEGORY_REPOSITORY } from '../../../domain/repositories/category.repository';
import { DatabaseModule } from '../../../infrastructure/database/database.module';
import { TypeOrmCategoryRepository } from '../../../infrastructure/persistence/typeorm/repositories/category.repository';
import { CategoriesController } from '../controllers/categories.controller';
import { IncludeDeletedAdminGuard } from '../guards/include-deleted-admin.guard';
import { AuthModule } from './auth.module';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [CategoriesController],
  providers: [
    TypeOrmCategoryRepository,
    {
      provide: CATEGORY_REPOSITORY,
      useExisting: TypeOrmCategoryRepository,
    },
    ListCategoriesUseCase,
    GetCategoryByIdUseCase,
    CreateCategoryUseCase,
    UpdateCategoryUseCase,
    DeleteCategoryUseCase,
    IncludeDeletedAdminGuard,
  ],
  exports: [CATEGORY_REPOSITORY, ListCategoriesUseCase, GetCategoryByIdUseCase],
})
export class CategoriesModule {}
