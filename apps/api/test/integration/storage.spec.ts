import { Test } from '@nestjs/testing';
import { StorageService } from '../../src/application/use-cases/storage.service';
import { StoragePurpose } from '../../src/domain/enums/storage-purpose.enum';
import type { StoredAsset } from '../../src/domain/entities/stored-asset.entity';
import { TypeOrmAssetRepository } from '../../src/infrastructure/persistence/typeorm/repositories/asset.repository';
import { CloudinaryStorageClient } from '../../src/infrastructure/services/cloudinary.client';
import { StorageModule } from '../../src/presentation/http/modules/storage.module';
import sharp from 'sharp';

describe('StorageModule with mocked Cloudinary adapter', () => {
  it('uploads, resolves, and deletes an asset by Cloudinary asset_id', async () => {
    const assets = new Map<string, StoredAsset>();
    const client = {
      upload: jest.fn().mockResolvedValue({
        assetId: 'cloudinary-asset-id', publicId: 'dr-device/orders/file',
        resourceType: 'image', secureUrl: 'https://res.cloudinary.com/demo/image/upload/file.png',
      }),
      destroy: jest.fn().mockResolvedValue(undefined),
    };
    const repository = {
      save: jest.fn(async (asset: StoredAsset) => { assets.set(asset.assetId, asset); return asset; }),
      findById: jest.fn(async (id: string) => assets.get(id) ?? null),
      findAll: jest.fn(async () => Array.from(assets.values())),
      delete: jest.fn(async (id: string) => { assets.delete(id); }),
    };
    const moduleRef = await Test.createTestingModule({ imports: [StorageModule] })
      .overrideProvider(CloudinaryStorageClient).useValue(client)
      .overrideProvider(TypeOrmAssetRepository).useValue(repository)
      .compile();
    const service = moduleRef.get(StorageService);
    const bytes = await sharp({ create: { width: 1, height: 1, channels: 3, background: 'white' } }).png().toBuffer();

    const id = await service.upload({ bytes, mimeType: 'image/png' }, StoragePurpose.ORDER);
    expect(id).toBe('cloudinary-asset-id');
    await expect(service.get(id)).resolves.toBe('https://res.cloudinary.com/demo/image/upload/file.png');
    await service.delete(id);
    expect(client.destroy).toHaveBeenCalledWith('dr-device/orders/file', 'image');
    await expect(service.get(id)).rejects.toMatchObject({ code: 'ASSET_NOT_FOUND' });
    await moduleRef.close();
  });
});
