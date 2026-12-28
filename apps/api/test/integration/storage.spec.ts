import { Test } from '@nestjs/testing';
import sharp from 'sharp';
import { DeleteAssetUseCase } from '../../src/application/use-cases/storage/delete-asset.use-case';
import { GetAssetUrlUseCase } from '../../src/application/use-cases/storage/get-asset-url.use-case';
import { UploadAssetUseCase } from '../../src/application/use-cases/storage/upload-asset.use-case';
import type { StoredAsset } from '../../src/domain/entities/stored-asset.entity';
import { StoragePurpose } from '../../src/domain/enums/storage-purpose.enum';
import { StorageResourceType } from '../../src/domain/enums/storage-resource-type.enum';
import { TypeOrmAssetRepository } from '../../src/infrastructure/persistence/typeorm/repositories/asset.repository';
import { CloudinaryStorageClient } from '../../src/infrastructure/services/cloudinary.client';
import { StorageModule } from '../../src/presentation/http/modules/storage.module';

describe('StorageModule with mocked Cloudinary adapter', () => {
  it('uploads, resolves, and deletes an asset via separate use cases', async () => {
    const assets = new Map<string, StoredAsset>();
    const client = {
      upload: jest.fn().mockResolvedValue({
        assetId: 'cloudinary-asset-id',
        publicId: 'dr-device/orders/file',
        resourceType: StorageResourceType.IMAGE,
        secureUrl: 'https://res.cloudinary.com/demo/image/upload/file.png',
      }),
      destroy: jest.fn().mockResolvedValue(undefined),
    };
    const repository = {
      save: jest.fn(async (asset: StoredAsset) => {
        assets.set(asset.assetId, asset);
        return asset;
      }),
      findById: jest.fn(async (id: string) => assets.get(id) ?? null),
      findAll: jest.fn(async () => Array.from(assets.values())),
      delete: jest.fn(async (id: string) => {
        assets.delete(id);
      }),
    };
    const moduleRef = await Test.createTestingModule({ imports: [StorageModule] })
      .overrideProvider(CloudinaryStorageClient)
      .useValue(client)
      .overrideProvider(TypeOrmAssetRepository)
      .useValue(repository)
      .compile();

    const uploadAsset = moduleRef.get(UploadAssetUseCase);
    const getAssetUrl = moduleRef.get(GetAssetUrlUseCase);
    const deleteAsset = moduleRef.get(DeleteAssetUseCase);
    const bytes = await sharp({
      create: { width: 1, height: 1, channels: 3, background: 'white' },
    })
      .png()
      .toBuffer();

    const id = await uploadAsset.execute({ bytes, mimeType: 'image/png' }, StoragePurpose.ORDER);
    expect(id).toBe('cloudinary-asset-id');
    await expect(getAssetUrl.execute(id)).resolves.toBe(
      'https://res.cloudinary.com/demo/image/upload/file.png',
    );
    await deleteAsset.execute(id);
    expect(client.destroy).toHaveBeenCalledWith('dr-device/orders/file', StorageResourceType.IMAGE);
    await expect(getAssetUrl.execute(id)).rejects.toMatchObject({ code: 'ASSET_NOT_FOUND' });
    await moduleRef.close();
  });
});
