import { Column, Entity } from 'typeorm';
import { StoragePurpose } from '../../../../domain/enums/storage-purpose.enum';
import { StorageResourceType } from '../../../../domain/enums/storage-resource-type.enum';

@Entity('stored_assets')
export class StoredAssetEntity {
  @Column({ name: 'asset_id', type: 'text', primary: true })
  assetId!: string;

  @Column({ name: 'public_id', type: 'text' })
  publicId!: string;

  @Column({
    name: 'resource_type',
    type: 'enum',
    enum: StorageResourceType,
    enumName: 'storage_resource_type',
  })
  resourceType!: StorageResourceType;

  @Column({ name: 'secure_url', type: 'text' })
  secureUrl!: string;

  @Column({ type: 'enum', enum: StoragePurpose, enumName: 'storage_purpose' })
  purpose!: StoragePurpose;

  @Column({ name: 'order_id', type: 'uuid', nullable: true })
  orderId!: string | null;

  @Column({ name: 'certification_id', type: 'uuid', nullable: true })
  certificationId!: string | null;
}
