import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';

export enum StoragePurpose {
  ORDER = 'ORDER',
  CERTIFICATION = 'CERTIFICATION',
}

export type StorageErrorCode =
  | 'INVALID_FILE_TYPE' | 'FILE_TOO_LARGE' | 'STORAGE_UNAVAILABLE'
  | 'ASSET_NOT_FOUND' | 'ASSET_IN_USE';

export class StorageError extends Error {
  constructor(public readonly code: StorageErrorCode) {
    super(code);
    this.name = 'StorageError';
  }
}

export interface StoredAsset {
  assetId: string;
  publicId: string;
  resourceType: string;
  secureUrl: string;
  purpose: StoragePurpose;
  orderId: string | null;
  certificationId: string | null;
}

export interface CloudinaryClient {
  upload(bytes: Buffer, purpose: StoragePurpose, mimeType: string): Promise<Pick<StoredAsset, 'assetId' | 'publicId' | 'resourceType' | 'secureUrl'>>;
  destroy(publicId: string, resourceType: string): Promise<void>;
}

export interface AssetRepository {
  save(asset: StoredAsset): Promise<void>;
  find(assetId: string): Promise<StoredAsset | null>;
  remove(assetId: string): Promise<void>;
}

const MAX_BYTES = 10 * 1024 * 1024;

function matchesSignature(bytes: Buffer, mimeType: string): boolean {
  if (mimeType === 'image/jpeg') return bytes.length >= 3 && bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  if (mimeType === 'image/png') return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  if (mimeType === 'image/webp') return bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (mimeType === 'application/pdf') return bytes.length >= 5 && bytes.toString('ascii', 0, 5) === '%PDF-';
  return false;
}

async function validatesContent(bytes: Buffer, mimeType: string): Promise<boolean> {
  if (!matchesSignature(bytes, mimeType)) return false;
  try {
    if (mimeType === 'application/pdf') {
      if (!bytes.subarray(-32).toString('latin1').trimEnd().endsWith('%%EOF')) return false;
      const document = await PDFDocument.load(bytes, { throwOnInvalidObject: true, updateMetadata: false });
      return document.getPageCount() > 0;
    }
    const expected = new Map([
      ['image/jpeg', 'jpeg'], ['image/png', 'png'], ['image/webp', 'webp'],
    ]);
    const decoder = sharp(bytes, { failOn: 'warning' });
    const metadata = await decoder.metadata();
    if (metadata.format !== expected.get(mimeType)) return false;
    await decoder.raw().toBuffer();
    return true;
  } catch {
    return false;
  }
}

export class StorageService {
  constructor(
    private readonly client: CloudinaryClient,
    private readonly repository: AssetRepository,
  ) {}

  async upload(file: { bytes: Buffer; mimeType: string }, purpose: StoragePurpose): Promise<string> {
    if (file.bytes.length > MAX_BYTES) throw new StorageError('FILE_TOO_LARGE');
    if (!Object.values(StoragePurpose).includes(purpose) ||
        (purpose === StoragePurpose.ORDER && file.mimeType === 'application/pdf') ||
        !await validatesContent(file.bytes, file.mimeType)) {
      throw new StorageError('INVALID_FILE_TYPE');
    }

    let uploaded: Awaited<ReturnType<CloudinaryClient['upload']>>;
    try {
      uploaded = await this.client.upload(file.bytes, purpose, file.mimeType);
    } catch {
      throw new StorageError('STORAGE_UNAVAILABLE');
    }
    if (!uploaded.assetId || !uploaded.publicId || !uploaded.resourceType ||
        !uploaded.secureUrl.startsWith('https://')) {
      throw new StorageError('STORAGE_UNAVAILABLE');
    }
    try {
      await this.repository.save({ ...uploaded, purpose, orderId: null, certificationId: null });
    } catch {
      try { await this.client.destroy(uploaded.publicId, uploaded.resourceType); } catch { /* Reconciliation must handle orphaned remote assets. */ }
      throw new StorageError('STORAGE_UNAVAILABLE');
    }
    return uploaded.assetId;
  }

  async get(assetId: string): Promise<string> {
    const asset = await this.repository.find(assetId);
    if (!asset) throw new StorageError('ASSET_NOT_FOUND');
    return asset.secureUrl;
  }

  async delete(assetId: string): Promise<void> {
    const asset = await this.repository.find(assetId);
    if (!asset) throw new StorageError('ASSET_NOT_FOUND');
    if (asset.orderId || asset.certificationId) throw new StorageError('ASSET_IN_USE');
    try {
      await this.client.destroy(asset.publicId, asset.resourceType);
    } catch {
      throw new StorageError('STORAGE_UNAVAILABLE');
    }
    await this.repository.remove(assetId);
  }
}
