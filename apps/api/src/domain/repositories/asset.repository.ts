import type { StoredAsset } from '../entities/stored-asset.entity';
import type { BaseRepository } from './base.repository';

export const ASSET_REPOSITORY = Symbol('ASSET_REPOSITORY');

export interface AssetRepository extends BaseRepository<StoredAsset, string> {}
