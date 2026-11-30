export const OBJECT_STORAGE = Symbol('OBJECT_STORAGE');

export interface IObjectStorage {
  upload(input: {
    key: string;
    body: Uint8Array;
    contentType: string;
  }): Promise<string>;
  delete(key: string): Promise<void>;
  getReadUrl(key: string, expiresIn: number): Promise<string>;
}
