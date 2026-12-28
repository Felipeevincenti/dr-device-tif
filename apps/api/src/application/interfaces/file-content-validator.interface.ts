export const FILE_CONTENT_VALIDATOR = Symbol('FILE_CONTENT_VALIDATOR');

export interface FileContentValidator {
  validate(bytes: Buffer, mimeType: string): Promise<boolean>;
}
