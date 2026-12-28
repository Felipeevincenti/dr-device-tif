import { Injectable } from '@nestjs/common';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import type { FileContentValidator } from '../../application/interfaces/file-content-validator.interface';

function matchesSignature(bytes: Buffer, mimeType: string): boolean {
  if (mimeType === 'image/jpeg') {
    return bytes.length >= 3 && bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  }
  if (mimeType === 'image/png') {
    return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  }
  if (mimeType === 'image/webp') {
    return (
      bytes.length >= 12 &&
      bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WEBP'
    );
  }
  if (mimeType === 'application/pdf') {
    return bytes.length >= 5 && bytes.toString('ascii', 0, 5) === '%PDF-';
  }
  return false;
}

@Injectable()
export class BinaryFileContentValidator implements FileContentValidator {
  async validate(bytes: Buffer, mimeType: string): Promise<boolean> {
    if (!matchesSignature(bytes, mimeType)) return false;
    try {
      if (mimeType === 'application/pdf') {
        if (!bytes.subarray(-32).toString('latin1').trimEnd().endsWith('%%EOF')) return false;
        const document = await PDFDocument.load(bytes, {
          throwOnInvalidObject: true,
          updateMetadata: false,
        });
        return document.getPageCount() > 0;
      }
      const expected = new Map([
        ['image/jpeg', 'jpeg'],
        ['image/png', 'png'],
        ['image/webp', 'webp'],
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
}
