import { StoredAsset } from '../../src/domain/entities/stored-asset.entity';
import { StoragePurpose } from '../../src/domain/enums/storage-purpose.enum';
import { StorageResourceType } from '../../src/domain/enums/storage-resource-type.enum';
import { StorageError } from '../../src/domain/errors/storage.error';
import type { AssetRepository } from '../../src/domain/repositories/asset.repository';
import type { FileContentValidator } from '../../src/application/interfaces/file-content-validator.interface';
import type { StorageProvider } from '../../src/application/interfaces/storage-provider.interface';
import { DeleteAssetUseCase } from '../../src/application/use-cases/storage/delete-asset.use-case';
import { GetAssetUrlUseCase } from '../../src/application/use-cases/storage/get-asset-url.use-case';
import { UploadAssetUseCase } from '../../src/application/use-cases/storage/upload-asset.use-case';

const validPngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const validPdfBytes = Buffer.from('%PDF-1.7');

function setup() {
  const provider: jest.Mocked<StorageProvider> = {
    upload: jest.fn().mockResolvedValue({
      assetId: 'cloud-asset-1',
      publicId: 'orders/one',
      resourceType: StorageResourceType.IMAGE,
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
  const validator: jest.Mocked<FileContentValidator> = {
    validate: jest.fn().mockResolvedValue(true),
  };
  return {
    upload: new UploadAssetUseCase(provider, repository, validator),
    get: new GetAssetUrlUseCase(repository),
    remove: new DeleteAssetUseCase(provider, repository),
    provider,
    repository,
    validator,
  };
}

describe('Storage use cases', () => {
  it('rejects PDF for orders without calling validator or provider', async () => {
    const { upload, provider, validator } = setup();
    await expect(
      upload.execute({ bytes: validPdfBytes, mimeType: 'application/pdf' }, StoragePurpose.ORDER),
    ).rejects.toMatchObject({ code: 'INVALID_FILE_TYPE' });
    expect(validator.validate).not.toHaveBeenCalled();
    expect(provider.upload).not.toHaveBeenCalled();
  });

  it('rejects invalid file content reported by the validator', async () => {
    const { upload, provider, validator } = setup();
    validator.validate.mockResolvedValue(false);
    await expect(
      upload.execute({ bytes: validPngBytes, mimeType: 'image/png' }, StoragePurpose.ORDER),
    ).rejects.toMatchObject({ code: 'INVALID_FILE_TYPE' });
    expect(provider.upload).not.toHaveBeenCalled();
  });

  it('rejects files larger than 10 MiB before validation or upload', async () => {
    const { upload, provider, validator } = setup();
    await expect(
      upload.execute(
        { bytes: Buffer.alloc(10 * 1024 * 1024 + 1), mimeType: 'image/png' },
        StoragePurpose.ORDER,
      ),
    ).rejects.toMatchObject({ code: 'FILE_TOO_LARGE' });
    expect(validator.validate).not.toHaveBeenCalled();
    expect(provider.upload).not.toHaveBeenCalled();
  });

  it('returns asset_id and persists metadata on upload', async () => {
    const { upload, repository } = setup();
    await expect(
      upload.execute({ bytes: validPngBytes, mimeType: 'image/png' }, StoragePurpose.ORDER),
    ).resolves.toBe('cloud-asset-1');
    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        assetId: 'cloud-asset-1',
        resourceType: StorageResourceType.IMAGE,
        purpose: StoragePurpose.ORDER,
      }),
    );
  });

  it('allows PDFs for certifications', async () => {
    const { upload, provider } = setup();
    provider.upload.mockResolvedValue({
      assetId: 'cloud-asset-pdf',
      publicId: 'certs/one',
      resourceType: StorageResourceType.RAW,
      secureUrl: 'https://res.cloudinary.com/demo/raw/upload/certs/one.pdf',
    });
    await expect(
      upload.execute(
        { bytes: validPdfBytes, mimeType: 'application/pdf' },
        StoragePurpose.CERTIFICATION,
      ),
    ).resolves.toBe('cloud-asset-pdf');
    expect(provider.upload).toHaveBeenCalledWith(
      validPdfBytes,
      StoragePurpose.CERTIFICATION,
      'application/pdf',
    );
  });

  it('rejects provider responses with non-HTTPS URL or invalid resourceType', async () => {
    const { upload, provider, repository } = setup();
    provider.upload.mockResolvedValue({
      assetId: 'cloud-asset-1',
      publicId: 'orders/one',
      resourceType: 'video' as StorageResourceType,
      secureUrl: 'https://res.cloudinary.com/demo/video/upload/orders/one.mp4',
    });
    await expect(
      upload.execute({ bytes: validPngBytes, mimeType: 'image/png' }, StoragePurpose.ORDER),
    ).rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE' });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('wraps provider errors without saving metadata', async () => {
    const { upload, provider, repository } = setup();
    provider.upload.mockRejectedValue(new Error('secret details'));
    await expect(
      upload.execute({ bytes: validPngBytes, mimeType: 'image/png' }, StoragePurpose.ORDER),
    ).rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE' });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('compensates a failed database save by destroying remote asset', async () => {
    const { upload, provider, repository } = setup();
    repository.save.mockRejectedValue(new Error('database failed'));
    await expect(
      upload.execute({ bytes: validPngBytes, mimeType: 'image/png' }, StoragePurpose.ORDER),
    ).rejects.toBeInstanceOf(StorageError);
    expect(provider.destroy).toHaveBeenCalledWith('orders/one', StorageResourceType.IMAGE);
  });

  it('resolves asset URL or throws ASSET_NOT_FOUND', async () => {
    const { get, repository } = setup();
    await expect(get.execute('missing')).rejects.toMatchObject({ code: 'ASSET_NOT_FOUND' });

    repository.findById.mockResolvedValue(
      StoredAsset.reconstitute({
        assetId: 'cloud-asset-1',
        publicId: 'orders/one',
        resourceType: StorageResourceType.IMAGE,
        secureUrl: 'https://res.cloudinary.com/demo/image/upload/orders/one.png',
        purpose: StoragePurpose.ORDER,
        orderId: null,
        certificationId: null,
      }),
    );
    await expect(get.execute('cloud-asset-1')).resolves.toBe(
      'https://res.cloudinary.com/demo/image/upload/orders/one.png',
    );
  });

  it('rejects deleting an asset that is in use by an order or certification', async () => {
    const { remove, provider, repository } = setup();
    repository.findById.mockResolvedValue(
      StoredAsset.reconstitute({
        assetId: 'cloud-asset-1',
        publicId: 'orders/one',
        resourceType: StorageResourceType.IMAGE,
        secureUrl: 'https://res.cloudinary.com/demo/image/upload/orders/one.png',
        purpose: StoragePurpose.ORDER,
        orderId: 'order-1',
        certificationId: null,
      }),
    );
    await expect(remove.execute('cloud-asset-1')).rejects.toMatchObject({ code: 'ASSET_IN_USE' });
    expect(provider.destroy).not.toHaveBeenCalled();
  });

  it('destroys remote asset before deleting metadata', async () => {
    const { remove, provider, repository } = setup();
    repository.findById.mockResolvedValue(
      StoredAsset.reconstitute({
        assetId: 'cloud-asset-1',
        publicId: 'orders/one',
        resourceType: StorageResourceType.IMAGE,
        secureUrl: 'https://res.cloudinary.com/demo/image/upload/orders/one.png',
        purpose: StoragePurpose.ORDER,
        orderId: null,
        certificationId: null,
      }),
    );
    await remove.execute('cloud-asset-1');
    expect(provider.destroy).toHaveBeenCalledWith('orders/one', StorageResourceType.IMAGE);
    expect(repository.delete).toHaveBeenCalledWith('cloud-asset-1');
  });
});
