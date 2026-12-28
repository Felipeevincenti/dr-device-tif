import { v2 as cloudinary } from 'cloudinary';
import type { CloudinaryClient } from '../../application/use-cases/storage.service';
import { StoragePurpose } from '../../domain/enums/storage-purpose.enum';

export class CloudinaryStorageClient implements CloudinaryClient {
  private configure(): void {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
    if (!cloudName || !apiKey || !apiSecret) throw new Error('Cloudinary credentials are missing');
    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
  }

  async upload(bytes: Buffer, purpose: StoragePurpose, mimeType: string) {
    this.configure();
    const resourceType = mimeType === 'application/pdf' ? 'raw' : 'image';
    const folder = purpose === StoragePurpose.ORDER ? 'dr-device/orders' : 'dr-device/certifications';
    const result = await cloudinary.uploader.upload(bytes, {
      resource_type: resourceType,
      folder,
      filename: mimeType === 'application/pdf' ? 'attachment.pdf' : 'image',
    });
    return {
      assetId: result.asset_id,
      publicId: result.public_id,
      resourceType: result.resource_type,
      secureUrl: result.secure_url,
    };
  }

  async destroy(publicId: string, resourceType: string): Promise<void> {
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
