import { StorageService, StorageError, StoredAsset } from '../../src/application/use-cases/storage.service';
import type { CloudinaryClient } from '../../src/application/use-cases/storage.service';
import { StoragePurpose } from '../../src/domain/enums/storage-purpose.enum';
import type { AssetRepository } from '../../src/domain/repositories/asset.repository';
import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';

let png: Buffer;
let pdf: Buffer;

beforeAll(async () => {
  png = await sharp({ create: { width: 1, height: 1, channels: 3, background: 'white' } }).png().toBuffer();
  const document = await PDFDocument.create();
  document.addPage();
  pdf = Buffer.from(await document.save());
});

function setup() {
  const client: jest.Mocked<CloudinaryClient> = {
    upload: jest.fn().mockResolvedValue({
      assetId: 'cloud-asset-1', publicId: 'orders/one', resourceType: 'image',
      secureUrl: 'https://res.cloudinary.com/demo/image/upload/orders/one.png',
    }),
    destroy: jest.fn().mockResolvedValue(undefined),
  };
  const repository: jest.Mocked<AssetRepository> = {
    findById: jest.fn().mockResolvedValue(null),
    findAll: jest.fn().mockResolvedValue([]),
    save: jest.fn(async (asset) => asset),
    delete: jest.fn().mockResolvedValue(undefined),
  };
  return { service: new StorageService(client, repository), client, repository };
}

describe('StorageService', () => {
  it('rejects disallowed MIME without calling Cloudinary', async () => {
    const { service, client } = setup();
    await expect(service.upload({ bytes: pdf, mimeType: 'application/pdf' }, StoragePurpose.ORDER))
      .rejects.toMatchObject({ code: 'INVALID_FILE_TYPE' });
    expect(client.upload).not.toHaveBeenCalled();
  });

  it('rejects content that does not match its MIME', async () => {
    const { service, client } = setup();
    await expect(service.upload({ bytes: pdf, mimeType: 'image/png' }, StoragePurpose.ORDER))
      .rejects.toMatchObject({ code: 'INVALID_FILE_TYPE' });
    expect(client.upload).not.toHaveBeenCalled();
  });

  it('rejects truncated image and PDF content before upload', async () => {
    const { service, client } = setup();
    await expect(service.upload({ bytes: png.subarray(0, 16), mimeType: 'image/png' }, StoragePurpose.ORDER))
      .rejects.toMatchObject({ code: 'INVALID_FILE_TYPE' });
    await expect(service.upload({ bytes: pdf.subarray(0, 16), mimeType: 'application/pdf' }, StoragePurpose.CERTIFICATION))
      .rejects.toMatchObject({ code: 'INVALID_FILE_TYPE' });
    expect(client.upload).not.toHaveBeenCalled();
  });

  it('rejects files larger than 10 MiB before upload', async () => {
    const { service, client } = setup();
    await expect(service.upload({ bytes: Buffer.concat([png, Buffer.alloc(10 * 1024 * 1024)]), mimeType: 'image/png' }, StoragePurpose.ORDER))
      .rejects.toMatchObject({ code: 'FILE_TOO_LARGE' });
    expect(client.upload).not.toHaveBeenCalled();
  });

  it('returns Cloudinary asset_id and saves metadata', async () => {
    const { service, repository } = setup();
    await expect(service.upload({ bytes: png, mimeType: 'image/png' }, StoragePurpose.ORDER))
      .resolves.toBe('cloud-asset-1');
    expect(repository.save).toHaveBeenCalledWith(expect.objectContaining({ assetId: 'cloud-asset-1' }));
  });

  it('allows PDFs for certifications', async () => {
    const { service, client } = setup();
    await service.upload({ bytes: pdf, mimeType: 'application/pdf' }, StoragePurpose.CERTIFICATION);
    expect(client.upload).toHaveBeenCalledWith(pdf, StoragePurpose.CERTIFICATION, 'application/pdf');
  });

  it('accepts a valid high-resolution image within the byte limit', async () => {
    const { service } = setup();
    const photo = await sharp({ create: { width: 6000, height: 4000, channels: 3, background: 'white' } }).jpeg().toBuffer();
    expect(photo.length).toBeLessThanOrEqual(10 * 1024 * 1024);
    await expect(service.upload({ bytes: photo, mimeType: 'image/jpeg' }, StoragePurpose.ORDER))
      .resolves.toBe('cloud-asset-1');
  });

  it('wraps SDK errors without saving a reference', async () => {
    const { service, client, repository } = setup();
    client.upload.mockRejectedValue(new Error('secret details'));
    await expect(service.upload({ bytes: png, mimeType: 'image/png' }, StoragePurpose.ORDER))
      .rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE' });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('compensates a failed database save', async () => {
    const { service, client, repository } = setup();
    repository.save.mockRejectedValue(new Error('database failed'));
    await expect(service.upload({ bytes: png, mimeType: 'image/png' }, StoragePurpose.ORDER))
      .rejects.toBeInstanceOf(StorageError);
    expect(client.destroy).toHaveBeenCalledWith('orders/one', 'image');
  });

  it('rejects deleting an asset that is in use by an order or certification', async () => {
    const { service, client, repository } = setup();
    repository.findById.mockResolvedValue(
      StoredAsset.reconstitute({
        assetId: 'cloud-asset-1',
        publicId: 'orders/one',
        resourceType: 'image',
        secureUrl: 'https://res.cloudinary.com/demo/image/upload/orders/one.png',
        purpose: StoragePurpose.ORDER,
        orderId: 'order-1',
        certificationId: null,
      }),
    );
    await expect(service.delete('cloud-asset-1')).rejects.toMatchObject({ code: 'ASSET_IN_USE' });
    expect(client.destroy).not.toHaveBeenCalled();
  });
});
