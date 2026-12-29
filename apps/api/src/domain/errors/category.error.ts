import { DomainError, type DomainErrorCategory } from './domain.error';

export type CategoryErrorCode =
  | 'INVALID_CATEGORY_NAME'
  | 'INVALID_CATEGORY_DESCRIPTION'
  | 'INVALID_CATEGORY_ID'
  | 'EMPTY_CATEGORY_UPDATE'
  | 'INVALID_QUERY_PARAM'
  | 'CATEGORY_NOT_FOUND'
  | 'CATEGORY_ALREADY_EXISTS';

const CATEGORY_ERROR_META: Readonly<
  Record<CategoryErrorCode, { category: DomainErrorCategory; message: string }>
> = {
  INVALID_CATEGORY_NAME: {
    category: 'VALIDATION',
    message: 'El nombre de la categoría debe tener entre 1 y 100 caracteres',
  },
  INVALID_CATEGORY_DESCRIPTION: {
    category: 'VALIDATION',
    message: 'La descripción de la categoría debe ser un texto válido',
  },
  INVALID_CATEGORY_ID: {
    category: 'VALIDATION',
    message: 'El identificador de la categoría debe ser un UUID válido',
  },
  EMPTY_CATEGORY_UPDATE: {
    category: 'VALIDATION',
    message: 'Se debe proporcionar al menos un campo para actualizar la categoría',
  },
  INVALID_QUERY_PARAM: {
    category: 'VALIDATION',
    message: 'Los parámetros de consulta son inválidos',
  },
  CATEGORY_NOT_FOUND: {
    category: 'NOT_FOUND',
    message: 'No se encontró la categoría solicitada',
  },
  CATEGORY_ALREADY_EXISTS: {
    category: 'CONFLICT',
    message: 'Ya existe una categoría activa con ese nombre',
  },
};

export class CategoryError extends DomainError {
  constructor(code: CategoryErrorCode, message?: string) {
    const meta = CATEGORY_ERROR_META[code];
    super(code, message ?? meta.message, meta.category);
  }
}
