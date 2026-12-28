import { Inject, Injectable } from '@nestjs/common';
import { StorageError } from '../../../domain/errors/storage.error';
import {
  ASSET_REPOSITORY,
  type AssetRepository,
} from '../../../domain/repositories/asset.repository';
import { STORAGE_PROVIDER, type StorageProvider } from '../../interfaces/storage-provider.interface';

@Injectable()
export class DeleteAssetUseCase {
  constructor(
    @Inject(STORAGE_PROVIDER) private readonly storageProvider: StorageProvider,
    @Inject(ASSET_REPOSITORY) private readonly assetRepository: AssetRepository,
  ) {}

  async execute(assetId: string): Promise<void> {
    const asset = await this.assetRepository.findById(assetId);
    if (!asset) throw new StorageError('ASSET_NOT_FOUND');
    if (asset.isInUse()) throw new StorageError('ASSET_IN_USE');
    try {
      await this.storageProvider.destroy(asset.publicId, asset.resourceType);
    } catch {
      throw new StorageError('STORAGE_UNAVAILABLE');
    }
    await this.assetRepository.delete(assetId);
  }
}
