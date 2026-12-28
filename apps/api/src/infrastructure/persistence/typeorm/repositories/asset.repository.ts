import type { DataSource } from 'typeorm';
import { StoredAsset } from '../../../../domain/entities/stored-asset.entity';
import type { StoragePurpose } from '../../../../domain/enums/storage-purpose.enum';
import type { AssetRepository } from '../../../../domain/repositories/asset.repository';
import { loadEnvironment } from '../../../config/environment';
import { createDataSource } from '../../../database/data-source';
import { StoredAssetEntity } from '../models/stored-asset.model';
import { BaseTypeOrmRepository } from './base.repository';

export class TypeOrmAssetRepository
  extends BaseTypeOrmRepository<StoredAssetEntity, StoredAsset, string>
  implements AssetRepository
{
  protected readonly target = StoredAssetEntity;
  protected readonly idColumn = 'assetId' as const;
  private dataSourcePromise?: Promise<DataSource>;

  protected getDataSource(): Promise<DataSource> {
    this.dataSourcePromise ??= (async () => {
      const database = loadEnvironment(process.env).database;
      const source = createDataSource(database);
      return source.initialize();
    })().catch((error: unknown) => {
      this.dataSourcePromise = undefined;
      throw error;
    });
    return this.dataSourcePromise;
  }

  protected toDomain(entity: StoredAssetEntity): StoredAsset {
    return StoredAsset.reconstitute({
      assetId: entity.assetId,
      publicId: entity.publicId,
      resourceType: entity.resourceType,
      secureUrl: entity.secureUrl,
      purpose: entity.purpose as StoragePurpose,
      orderId: entity.orderId,
      certificationId: entity.certificationId,
    });
  }

  protected toPersistence(asset: StoredAsset): StoredAssetEntity {
    const entity = new StoredAssetEntity();
    entity.assetId = asset.assetId;
    entity.publicId = asset.publicId;
    entity.resourceType = asset.resourceType;
    entity.secureUrl = asset.secureUrl;
    entity.purpose = asset.purpose;
    entity.orderId = asset.orderId;
    entity.certificationId = asset.certificationId;
    return entity;
  }

  // Insert-only to prevent silently overwriting an existing asset_id reference.
  override async save(asset: StoredAsset): Promise<StoredAsset> {
    const repository = await this.getRepository();
    await repository.insert(this.toPersistence(asset));
    return asset;
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.dataSourcePromise) return;
    const source = await this.dataSourcePromise;
    if (source.isInitialized) await source.destroy();
  }
}
