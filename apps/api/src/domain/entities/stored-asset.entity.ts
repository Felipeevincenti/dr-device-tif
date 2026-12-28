import type { StoragePurpose } from '../enums/storage-purpose.enum';
import type { StorageResourceType } from '../enums/storage-resource-type.enum';

export interface StoredAssetProps {
  assetId: string;
  publicId: string;
  resourceType: StorageResourceType;
  secureUrl: string;
  purpose: StoragePurpose;
  orderId: string | null;
  certificationId: string | null;
}

export class StoredAsset {
  public readonly assetId: string;
  public readonly publicId: string;
  public readonly resourceType: StorageResourceType;
  public readonly secureUrl: string;
  public readonly purpose: StoragePurpose;
  public readonly orderId: string | null;
  public readonly certificationId: string | null;

  private constructor(props: StoredAssetProps) {
    this.assetId = props.assetId;
    this.publicId = props.publicId;
    this.resourceType = props.resourceType;
    this.secureUrl = props.secureUrl;
    this.purpose = props.purpose;
    this.orderId = props.orderId;
    this.certificationId = props.certificationId;
  }

  static create(
    props: Omit<StoredAssetProps, 'orderId' | 'certificationId'> & {
      orderId?: string | null;
      certificationId?: string | null;
    },
  ): StoredAsset {
    return new StoredAsset({
      ...props,
      orderId: props.orderId ?? null,
      certificationId: props.certificationId ?? null,
    });
  }

  static reconstitute(props: StoredAssetProps): StoredAsset {
    return new StoredAsset(props);
  }

  isInUse(): boolean {
    return this.orderId !== null || this.certificationId !== null;
  }
}
