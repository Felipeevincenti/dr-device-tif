import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { BinaryFileContentValidator } from '../../src/infrastructure/services/file-content-validator.service';

describe('BinaryFileContentValidator', () => {
  const validator = new BinaryFileContentValidator();
  let png: Buffer;
  let pdf: Buffer;

  beforeAll(async () => {
    png = await sharp({
      create: { width: 1, height: 1, channels: 3, background: 'white' },
    })
      .png()
      .toBuffer();
    const document = await PDFDocument.create();
    document.addPage();
    pdf = Buffer.from(await document.save());
  });

  it('accepts valid PNG, high-resolution JPEG, and PDF content', async () => {
    const photo = await sharp({
      create: { width: 6000, height: 4000, channels: 3, background: 'white' },
    })
      .jpeg()
      .toBuffer();
    expect(photo.length).toBeLessThanOrEqual(10 * 1024 * 1024);

    await expect(validator.validate(png, 'image/png')).resolves.toBe(true);
    await expect(validator.validate(photo, 'image/jpeg')).resolves.toBe(true);
    await expect(validator.validate(pdf, 'application/pdf')).resolves.toBe(true);
  });

  it('rejects content that does not match its MIME type', async () => {
    await expect(validator.validate(pdf, 'image/png')).resolves.toBe(false);
    await expect(validator.validate(png, 'application/pdf')).resolves.toBe(false);
  });

  it('rejects truncated image and PDF content', async () => {
    await expect(validator.validate(png.subarray(0, 16), 'image/png')).resolves.toBe(false);
    await expect(validator.validate(pdf.subarray(0, 16), 'application/pdf')).resolves.toBe(false);
  });
});
