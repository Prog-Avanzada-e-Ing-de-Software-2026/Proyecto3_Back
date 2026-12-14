export class ObjectStorageError extends Error {
  constructor(
    readonly operation: 'upload' | 'delete' | 'getReadUrl',
    cause: unknown,
  ) {
    super(`Object storage ${operation} failed`, { cause });
    this.name = 'ObjectStorageError';
  }
}
