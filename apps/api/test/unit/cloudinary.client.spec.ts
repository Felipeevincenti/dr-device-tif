import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorageClient } from '../../src/infrastructure/services/cloudinary.client';
import { StoragePurpose } from '../../src/domain/enums/storage-purpose.enum';
import { StorageResourceType } from '../../src/domain/enums/storage-resource-type.enum';

jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: { upload: jest.fn(), destroy: jest.fn() },
  },
}));

const upload = cloudinary.uploader.upload as jest.Mock;
const destroy = cloudinary.uploader.destroy as jest.Mock;
const credentials = {
  CLOUDINARY_CLOUD_NAME: 'demo',
  CLOUDINARY_API_KEY: 'key',
  CLOUDINARY_API_SECRET: 'secret',
};

describe('CloudinaryStorageClient', () => {
  const previous = { ...process.env };

  beforeEach(() => {
    Object.assign(process.env, credentials);
    jest.clearAllMocks();
  });

  afterAll(() => { process.env = previous; });

  it('uses raw resources for PDFs and returns Cloudinary identifiers', async () => {
    upload.mockResolvedValue({ asset_id: 'asset-1', public_id: 'cert/file.pdf', resource_type: 'raw', secure_url: 'https://example.test/file.pdf' });
    const result = await new CloudinaryStorageClient().upload(Buffer.from('%PDF-'), StoragePurpose.CERTIFICATION, 'application/pdf');
    expect(result.assetId).toBe('asset-1');
    expect(upload).toHaveBeenCalledWith(expect.any(Buffer), expect.objectContaining({ resource_type: 'raw', folder: 'dr-device/certifications' }));
  });

  it('does not call the SDK with missing credentials', async () => {
    delete process.env.CLOUDINARY_API_SECRET;
    await expect(new CloudinaryStorageClient().upload(Buffer.from('image'), StoragePurpose.ORDER, 'image/png'))
      .rejects.toThrow('Cloudinary credentials are missing');
    expect(upload).not.toHaveBeenCalled();
  });

  it('uses stored public_id and resource type for deletion', async () => {
    destroy.mockResolvedValue({ result: 'ok' });
    await new CloudinaryStorageClient().destroy('cert/file.pdf', StorageResourceType.RAW);
    expect(destroy).toHaveBeenCalledWith('cert/file.pdf', { resource_type: 'raw', invalidate: true });
  });

  it('rejects unsupported resource_type returned by Cloudinary', async () => {
    upload.mockResolvedValue({ asset_id: 'asset-2', public_id: 'clip.mp4', resource_type: 'video', secure_url: 'https://example.test/clip.mp4' });
    await expect(new CloudinaryStorageClient().upload(Buffer.from('video'), StoragePurpose.ORDER, 'image/png'))
      .rejects.toThrow('Unsupported Cloudinary resource type');
  });
});
