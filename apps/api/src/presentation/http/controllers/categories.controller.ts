import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type {
  CategoryResponseDto,
  ListCategoriesInput,
} from '../../../application/dtos/categories/category.dto';
import { CreateCategoryUseCase } from '../../../application/use-cases/categories/create-category.use-case';
import { DeleteCategoryUseCase } from '../../../application/use-cases/categories/delete-category.use-case';
import { GetCategoryByIdUseCase } from '../../../application/use-cases/categories/get-category-by-id.use-case';
import { ListCategoriesUseCase } from '../../../application/use-cases/categories/list-categories.use-case';
import { UpdateCategoryUseCase } from '../../../application/use-cases/categories/update-category.use-case';
import { Role } from '../../../domain/enums/role.enum';
import { CategoryError } from '../../../domain/errors/category.error';
import type { PaginatedResponse } from '../contracts/paginated-response.contract';
import { Roles } from '../decorators/roles.decorator';
import { AuthGuard } from '../guards/auth.guard';
import { IncludeDeletedAdminGuard } from '../guards/include-deleted-admin.guard';
import { RolesGuard } from '../guards/roles.guard';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/;

function parsePositiveIntegerParam(raw: unknown, paramName: string, max?: number): number {
  if (typeof raw !== 'string' || !POSITIVE_INTEGER_PATTERN.test(raw)) {
    throw new CategoryError(
      'INVALID_QUERY_PARAM',
      `El parámetro "${paramName}" debe ser un número entero positivo`,
    );
  }
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed)) {
    throw new CategoryError(
      'INVALID_QUERY_PARAM',
      `El parámetro "${paramName}" excede el rango permitido`,
    );
  }
  if (max !== undefined && parsed > max) {
    throw new CategoryError(
      'INVALID_QUERY_PARAM',
      `El parámetro "${paramName}" no puede ser mayor a ${max}`,
    );
  }
  return parsed;
}

function parseSearchParam(raw: unknown): string | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (typeof raw !== 'string') {
    throw new CategoryError(
      'INVALID_QUERY_PARAM',
      'El parámetro "search" debe ser un texto único',
    );
  }
  const trimmed = raw.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

function parseIncludeDeletedParam(raw: unknown): boolean {
  if (raw === undefined || raw === 'false') {
    return false;
  }
  if (raw === 'true') {
    return true;
  }
  throw new CategoryError(
    'INVALID_QUERY_PARAM',
    'El parámetro "include_deleted" debe ser "true" o "false"',
  );
}

function parseListCategoriesQuery(query: Record<string, unknown>): ListCategoriesInput {
  const page =
    query.page === undefined ? DEFAULT_PAGE : parsePositiveIntegerParam(query.page, 'page');
  const limit =
    query.limit === undefined
      ? DEFAULT_LIMIT
      : parsePositiveIntegerParam(query.limit, 'limit', MAX_LIMIT);
  const search = parseSearchParam(query.search);
  const includeDeleted = parseIncludeDeletedParam(query.include_deleted);

  return {
    page,
    limit,
    search,
    includeDeleted,
  };
}

function parsePlainObjectBody(rawBody: unknown): Record<string, unknown> {
  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    throw new BadRequestException('El cuerpo de la solicitud debe ser un objeto JSON válido');
  }
  return rawBody as Record<string, unknown>;
}

@Controller('categories')
export class CategoriesController {
  constructor(
    private readonly listCategoriesUseCase: ListCategoriesUseCase,
    private readonly getCategoryByIdUseCase: GetCategoryByIdUseCase,
    private readonly createCategoryUseCase: CreateCategoryUseCase,
    private readonly updateCategoryUseCase: UpdateCategoryUseCase,
    private readonly deleteCategoryUseCase: DeleteCategoryUseCase,
  ) {}

  @Get()
  @UseGuards(IncludeDeletedAdminGuard)
  list(
    @Query() query: Record<string, unknown>,
  ): Promise<PaginatedResponse<CategoryResponseDto>> {
    const input = parseListCategoriesQuery(query);
    return this.listCategoriesUseCase.execute(input);
  }

  @Get(':id')
  getById(@Param('id') id: string): Promise<CategoryResponseDto> {
    return this.getCategoryByIdUseCase.execute(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.ADMINISTRATOR)
  create(@Body() rawBody: unknown): Promise<CategoryResponseDto> {
    const body = parsePlainObjectBody(rawBody);
    return this.createCategoryUseCase.execute({
      name: body.name,
      description: body.description,
    });
  }

  @Patch(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.ADMINISTRATOR)
  update(@Param('id') id: string, @Body() rawBody: unknown): Promise<CategoryResponseDto> {
    const body = parsePlainObjectBody(rawBody);
    return this.updateCategoryUseCase.execute({
      id,
      hasName: Object.prototype.hasOwnProperty.call(body, 'name'),
      name: body.name,
      hasDescription: Object.prototype.hasOwnProperty.call(body, 'description'),
      description: body.description,
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.ADMINISTRATOR)
  async remove(@Param('id') id: string): Promise<void> {
    await this.deleteCategoryUseCase.execute(id);
  }
}
