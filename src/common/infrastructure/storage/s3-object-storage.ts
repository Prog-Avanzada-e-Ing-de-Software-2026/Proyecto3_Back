import type { OnModuleDestroy } from '@nestjs/common';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import type { IObjectStorage } from '../../application/storage/object-storage.interface.js';
import { ObjectStorageError } from '../../application/storage/object-storage.error.js';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export class S3ObjectStorage implements IObjectStorage, OnModuleDestroy {
  constructor(
    private readonly client: S3Client,
    private readonly bucket: string,
  ) {}

  async upload(input: {
    key: string;
    body: Uint8Array;
    contentType: string;
  }): Promise<string> {
    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: input.key,
          Body: input.body,
          ContentType: input.contentType,
        }),
      );
      return input.key;
    } catch (cause) {
      throw new ObjectStorageError('upload', cause);
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
      );
    } catch (cause) {
      throw new ObjectStorageError('delete', cause);
    }
  }

  async getReadUrl(key: string, expiresIn: number): Promise<string> {
    if (!Number.isInteger(expiresIn) || expiresIn < 1 || expiresIn > 604800) {
      throw new RangeError(
        'expiresIn must be an integer between 1 and 604800 seconds',
      );
    }
    try {
      return await getSignedUrl(
        this.client,
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
        { expiresIn },
      );
    } catch (cause) {
      throw new ObjectStorageError('getReadUrl', cause);
    }
  }

  // Método requerido por nest para cerrar la conexión con el servicio S3
  onModuleDestroy(): void {
    this.client.destroy();
  }
}
