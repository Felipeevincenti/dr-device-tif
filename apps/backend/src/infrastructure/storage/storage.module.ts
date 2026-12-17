import { Module } from '@nestjs/common';
import { StorageService } from '../../application/storage.service';
import { CloudinaryStorageClient } from './cloudinary.client';
import { TypeOrmAssetRepository } from './typeorm-asset.repository';

@Module({
  providers: [
    CloudinaryStorageClient,
    TypeOrmAssetRepository,
    {
      provide: StorageService,
      useFactory: (client: CloudinaryStorageClient, repository: TypeOrmAssetRepository) =>
        new StorageService(client, repository),
      inject: [CloudinaryStorageClient, TypeOrmAssetRepository],
    },
  ],
  exports: [StorageService],
})
export class StorageModule {}
