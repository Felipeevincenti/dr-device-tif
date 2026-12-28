import type { StoredAsset } from '../../domain/entities/stored-asset.entity';
import type { StoragePurpose } from '../../domain/enums/storage-purpose.enum';
import type { StorageResourceType } from '../../domain/enums/storage-resource-type.enum';

export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');

export type UploadedAsset = Pick<
  StoredAsset,
  'assetId' | 'publicId' | 'resourceType' | 'secureUrl'
>;

export interface StorageProvider {
  upload(bytes: Buffer, purpose: StoragePurpose, mimeType: string): Promise<UploadedAsset>;
  destroy(publicId: string, resourceType: StorageResourceType): Promise<void>;
}
