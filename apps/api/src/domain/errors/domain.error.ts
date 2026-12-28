export type DomainErrorCategory =
  | 'VALIDATION'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UNAVAILABLE';

export abstract class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly category: DomainErrorCategory,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
