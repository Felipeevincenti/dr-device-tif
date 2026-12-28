import { Injectable } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import type { StorageProvider, UploadedAsset } from '../../application/interfaces/storage-provider.interface';
import { StoragePurpose } from '../../domain/enums/storage-purpose.enum';
import { StorageResourceType } from '../../domain/enums/storage-resource-type.enum';

function parseResourceType(value: string): StorageResourceType {
  if (value === StorageResourceType.IMAGE || value === StorageResourceType.RAW) {
    return value;
  }
  throw new Error('Unsupported Cloudinary resource type');
}

@Injectable()
export class CloudinaryStorageClient implements StorageProvider {
  private configure(): void {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
    if (!cloudName || !apiKey || !apiSecret) throw new Error('Cloudinary credentials are missing');
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
  }

  async upload(
    bytes: Buffer,
    purpose: StoragePurpose,
    mimeType: string,
  ): Promise<UploadedAsset> {
    this.configure();
    const resourceType =
      mimeType === 'application/pdf' ? StorageResourceType.RAW : StorageResourceType.IMAGE;
    const folder =
      purpose === StoragePurpose.ORDER ? 'dr-device/orders' : 'dr-device/certifications';
    const result = await cloudinary.uploader.upload(bytes, {
      resource_type: resourceType,
      folder,
      filename: mimeType === 'application/pdf' ? 'attachment.pdf' : 'image',
    });
    return {
      assetId: result.asset_id,
      publicId: result.public_id,
      resourceType: parseResourceType(result.resource_type),
      secureUrl: result.secure_url,
    };
  }

  async destroy(publicId: string, resourceType: StorageResourceType): Promise<void> {
    this.configure();
    const response: unknown = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      invalidate: true,
    });
    if (
      !response ||
      typeof response !== 'object' ||
      !('result' in response) ||
      (response.result !== 'ok' && response.result !== 'not found')
    ) {
      throw new Error('Cloudinary deletion failed');
    }
  }
}
