import { Inject, Injectable } from '@nestjs/common';
import { StoredAsset } from '../../../domain/entities/stored-asset.entity';
import { StoragePurpose } from '../../../domain/enums/storage-purpose.enum';
import { StorageResourceType } from '../../../domain/enums/storage-resource-type.enum';
import { StorageError } from '../../../domain/errors/storage.error';
import {
  ASSET_REPOSITORY,
  type AssetRepository,
} from '../../../domain/repositories/asset.repository';
import {
  FILE_CONTENT_VALIDATOR,
  type FileContentValidator,
} from '../../interfaces/file-content-validator.interface';
import {
  STORAGE_PROVIDER,
  type StorageProvider,
  type UploadedAsset,
} from '../../interfaces/storage-provider.interface';

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_RESOURCE_TYPES = new Set<string>(Object.values(StorageResourceType));

@Injectable()
export class UploadAssetUseCase {
  constructor(
    @Inject(STORAGE_PROVIDER) private readonly storageProvider: StorageProvider,
    @Inject(ASSET_REPOSITORY) private readonly assetRepository: AssetRepository,
    @Inject(FILE_CONTENT_VALIDATOR) private readonly fileContentValidator: FileContentValidator,
  ) {}

  async execute(
    file: { bytes: Buffer; mimeType: string },
    purpose: StoragePurpose,
  ): Promise<string> {
    if (file.bytes.length > MAX_BYTES) throw new StorageError('FILE_TOO_LARGE');
    if (
      !Object.values(StoragePurpose).includes(purpose) ||
      (purpose === StoragePurpose.ORDER && file.mimeType === 'application/pdf') ||
      !(await this.fileContentValidator.validate(file.bytes, file.mimeType))
    ) {
      throw new StorageError('INVALID_FILE_TYPE');
    }

    let uploaded: UploadedAsset;
    try {
      uploaded = await this.storageProvider.upload(file.bytes, purpose, file.mimeType);
    } catch {
      throw new StorageError('STORAGE_UNAVAILABLE');
    }
    if (
      !uploaded.assetId ||
      !uploaded.publicId ||
      !ALLOWED_RESOURCE_TYPES.has(uploaded.resourceType) ||
      !uploaded.secureUrl.startsWith('https://')
    ) {
      throw new StorageError('STORAGE_UNAVAILABLE');
    }

    try {
      await this.assetRepository.save(
        StoredAsset.create({
          ...uploaded,
          purpose,
        }),
      );
    } catch {
      try {
        await this.storageProvider.destroy(uploaded.publicId, uploaded.resourceType);
      } catch {
        /* Reconciliation must handle orphaned remote assets. */
      }
      throw new StorageError('STORAGE_UNAVAILABLE');
    }
    return uploaded.assetId;
  }
}
