import { Module } from '@nestjs/common';
import { StorageService } from '../../../application/use-cases/storage.service';
import { ASSET_REPOSITORY } from '../../../domain/repositories/asset.repository';
import { TypeOrmAssetRepository } from '../../../infrastructure/persistence/typeorm/repositories/asset.repository';
import { CloudinaryStorageClient } from '../../../infrastructure/services/cloudinary.client';

@Module({
  providers: [
    CloudinaryStorageClient,
    TypeOrmAssetRepository,
    {
      provide: ASSET_REPOSITORY,
      useExisting: TypeOrmAssetRepository,
    },
    {
      provide: StorageService,
      useFactory: (client: CloudinaryStorageClient, repository: TypeOrmAssetRepository) =>
        new StorageService(client, repository),
      inject: [CloudinaryStorageClient, ASSET_REPOSITORY],
    },
  ],
  exports: [StorageService, ASSET_REPOSITORY],
})
export class StorageModule {}
