import { Inject, Injectable } from '@nestjs/common';
import { StorageError } from '../../../domain/errors/storage.error';
import {
  ASSET_REPOSITORY,
  type AssetRepository,
} from '../../../domain/repositories/asset.repository';

@Injectable()
export class GetAssetUrlUseCase {
  constructor(@Inject(ASSET_REPOSITORY) private readonly assetRepository: AssetRepository) {}

  async execute(assetId: string): Promise<string> {
    const asset = await this.assetRepository.findById(assetId);
    if (!asset) throw new StorageError('ASSET_NOT_FOUND');
    return asset.secureUrl;
  }
}
