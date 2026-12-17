import type { DataSource } from 'typeorm';
import { AssetRepository, StoredAsset, StoragePurpose } from '../../application/storage.service';
import { StoredAssetEntity } from '../database/entities';
import { createDataSource } from '../database/data-source';
import { loadEnvironment } from '../config/environment';

export class TypeOrmAssetRepository implements AssetRepository {
  private dataSourcePromise?: Promise<DataSource>;

  private database(): Promise<DataSource> {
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

  async save(asset: StoredAsset): Promise<void> {
    const source = await this.database();
    await source.getRepository(StoredAssetEntity).insert(asset);
  }

  async find(assetId: string): Promise<StoredAsset | null> {
    const source = await this.database();
    const entity = await source.getRepository(StoredAssetEntity).findOneBy({ assetId });
    return entity ? { ...entity, purpose: entity.purpose as StoragePurpose } : null;
  }

  async remove(assetId: string): Promise<void> {
    const source = await this.database();
    await source.getRepository(StoredAssetEntity).delete({ assetId });
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.dataSourcePromise) return;
    const source = await this.dataSourcePromise;
    if (source.isInitialized) await source.destroy();
  }
}
