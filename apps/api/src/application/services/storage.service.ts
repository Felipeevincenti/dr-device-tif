import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';
import { StoredAsset } from '../../domain/entities/stored-asset.entity';
import { StoragePurpose } from '../../domain/enums/storage-purpose.enum';
import { DomainError, type DomainErrorCategory } from '../../domain/errors/domain.error';
import type { AssetRepository } from '../../domain/repositories/asset.repository';

export { StoragePurpose, StoredAsset };
export type { AssetRepository };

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

export interface CloudinaryClient {
  upload(
    bytes: Buffer,
    purpose: StoragePurpose,
    mimeType: string,
  ): Promise<Pick<StoredAsset, 'assetId' | 'publicId' | 'resourceType' | 'secureUrl'>>;
  destroy(publicId: string, resourceType: string): Promise<void>;
}

const MAX_BYTES = 10 * 1024 * 1024;

function matchesSignature(bytes: Buffer, mimeType: string): boolean {
  if (mimeType === 'image/jpeg') {
    return bytes.length >= 3 && bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  }
  if (mimeType === 'image/png') {
    return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  }
  if (mimeType === 'image/webp') {
    return (
      bytes.length >= 12 &&
      bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WEBP'
    );
  }
  if (mimeType === 'application/pdf') {
    return bytes.length >= 5 && bytes.toString('ascii', 0, 5) === '%PDF-';
  }
  return false;
}

async function validatesContent(bytes: Buffer, mimeType: string): Promise<boolean> {
  if (!matchesSignature(bytes, mimeType)) return false;
  try {
    if (mimeType === 'application/pdf') {
      if (!bytes.subarray(-32).toString('latin1').trimEnd().endsWith('%%EOF')) return false;
      const document = await PDFDocument.load(bytes, {
        throwOnInvalidObject: true,
        updateMetadata: false,
      });
      return document.getPageCount() > 0;
    }
    const expected = new Map([
      ['image/jpeg', 'jpeg'],
      ['image/png', 'png'],
      ['image/webp', 'webp'],
    ]);
    const decoder = sharp(bytes, { failOn: 'warning' });
    const metadata = await decoder.metadata();
    if (metadata.format !== expected.get(mimeType)) return false;
    await decoder.raw().toBuffer();
    return true;
  } catch {
    return false;
  }
}

export class StorageService {
  constructor(
    private readonly client: CloudinaryClient,
    private readonly repository: AssetRepository,
  ) {}

  async upload(
    file: { bytes: Buffer; mimeType: string },
    purpose: StoragePurpose,
  ): Promise<string> {
    if (file.bytes.length > MAX_BYTES) throw new StorageError('FILE_TOO_LARGE');
    if (
      !Object.values(StoragePurpose).includes(purpose) ||
      (purpose === StoragePurpose.ORDER && file.mimeType === 'application/pdf') ||
      !(await validatesContent(file.bytes, file.mimeType))
    ) {
      throw new StorageError('INVALID_FILE_TYPE');
    }

    let uploaded: Awaited<ReturnType<CloudinaryClient['upload']>>;
    try {
      uploaded = await this.client.upload(file.bytes, purpose, file.mimeType);
    } catch {
      throw new StorageError('STORAGE_UNAVAILABLE');
    }
    if (
      !uploaded.assetId ||
      !uploaded.publicId ||
      !uploaded.resourceType ||
      !uploaded.secureUrl.startsWith('https://')
    ) {
      throw new StorageError('STORAGE_UNAVAILABLE');
    }
    try {
      await this.repository.save(
        StoredAsset.create({
          ...uploaded,
          purpose,
        }),
      );
    } catch {
      try {
        await this.client.destroy(uploaded.publicId, uploaded.resourceType);
      } catch {
        /* Reconciliation must handle orphaned remote assets. */
      }
      throw new StorageError('STORAGE_UNAVAILABLE');
    }
    return uploaded.assetId;
  }

  async get(assetId: string): Promise<string> {
    const asset = await this.repository.findById(assetId);
    if (!asset) throw new StorageError('ASSET_NOT_FOUND');
    return asset.secureUrl;
  }

  async delete(assetId: string): Promise<void> {
    const asset = await this.repository.findById(assetId);
    if (!asset) throw new StorageError('ASSET_NOT_FOUND');
    if (asset.isInUse()) throw new StorageError('ASSET_IN_USE');
    try {
      await this.client.destroy(asset.publicId, asset.resourceType);
    } catch {
      throw new StorageError('STORAGE_UNAVAILABLE');
    }
    await this.repository.delete(assetId);
  }
}
