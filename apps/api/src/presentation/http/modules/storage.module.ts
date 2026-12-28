import { Module } from '@nestjs/common';
import { FILE_CONTENT_VALIDATOR } from '../../../application/interfaces/file-content-validator.interface';
import { STORAGE_PROVIDER } from '../../../application/interfaces/storage-provider.interface';
import { DeleteAssetUseCase } from '../../../application/use-cases/storage/delete-asset.use-case';
import { GetAssetUrlUseCase } from '../../../application/use-cases/storage/get-asset-url.use-case';
import { UploadAssetUseCase } from '../../../application/use-cases/storage/upload-asset.use-case';
import { ASSET_REPOSITORY } from '../../../domain/repositories/asset.repository';
import { TypeOrmAssetRepository } from '../../../infrastructure/persistence/typeorm/repositories/asset.repository';
import { CloudinaryStorageClient } from '../../../infrastructure/services/cloudinary.client';
import { BinaryFileContentValidator } from '../../../infrastructure/services/file-content-validator.service';

@Module({
  providers: [
    CloudinaryStorageClient,
    BinaryFileContentValidator,
    TypeOrmAssetRepository,
    {
      provide: STORAGE_PROVIDER,
      useExisting: CloudinaryStorageClient,
    },
    {
      provide: FILE_CONTENT_VALIDATOR,
      useExisting: BinaryFileContentValidator,
    },
    {
      provide: ASSET_REPOSITORY,
      useExisting: TypeOrmAssetRepository,
    },
    UploadAssetUseCase,
    GetAssetUrlUseCase,
    DeleteAssetUseCase,
  ],
  exports: [
    UploadAssetUseCase,
    GetAssetUrlUseCase,
    DeleteAssetUseCase,
    ASSET_REPOSITORY,
    STORAGE_PROVIDER,
    FILE_CONTENT_VALIDATOR,
  ],
})
export class StorageModule {}
