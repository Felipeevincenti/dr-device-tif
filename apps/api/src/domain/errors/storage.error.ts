import { DomainError, type DomainErrorCategory } from './domain.error';

export type StorageErrorCode =
  | 'INVALID_FILE_TYPE'
  | 'FILE_TOO_LARGE'
  | 'STORAGE_UNAVAILABLE'
  | 'ASSET_NOT_FOUND'
  | 'ASSET_IN_USE';

const STORAGE_ERROR_META: Readonly<
  Record<StorageErrorCode, { category: DomainErrorCategory; message: string }>
> = {
  INVALID_FILE_TYPE: {
    category: 'VALIDATION',
    message: 'El tipo de archivo no está permitido o su contenido es inválido',
  },
  FILE_TOO_LARGE: {
    category: 'VALIDATION',
    message: 'El archivo supera el tamaño máximo permitido',
  },
  ASSET_NOT_FOUND: {
    category: 'NOT_FOUND',
    message: 'No se encontró el archivo solicitado',
  },
  ASSET_IN_USE: {
    category: 'CONFLICT',
    message: 'El archivo está en uso y no puede eliminarse',
  },
  STORAGE_UNAVAILABLE: {
    category: 'UNAVAILABLE',
    message: 'El servicio de almacenamiento no está disponible en este momento',
  },
};

export class StorageError extends DomainError {
  constructor(code: StorageErrorCode) {
    const meta = STORAGE_ERROR_META[code];
    super(code, meta.message, meta.category);
  }
}
