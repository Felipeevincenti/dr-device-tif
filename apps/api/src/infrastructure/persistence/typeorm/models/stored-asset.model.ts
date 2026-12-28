import { Column, Entity } from 'typeorm';

@Entity('stored_assets')
export class StoredAssetEntity {
  @Column({ name: 'asset_id', type: 'text', primary: true })
  assetId!: string;

  @Column({ name: 'public_id', type: 'text' })
  publicId!: string;

  @Column({ name: 'resource_type', type: 'text' })
  resourceType!: string;

  @Column({ name: 'secure_url', type: 'text' })
  secureUrl!: string;

  @Column({ type: 'text' })
  purpose!: string;

  @Column({ name: 'order_id', type: 'uuid', nullable: true })
  orderId!: string | null;

  @Column({ name: 'certification_id', type: 'uuid', nullable: true })
  certificationId!: string | null;
}
