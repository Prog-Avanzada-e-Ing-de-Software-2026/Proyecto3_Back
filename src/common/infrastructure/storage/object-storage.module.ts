import { Module } from '@nestjs/common';
import { S3Client } from '@aws-sdk/client-s3';
import { OBJECT_STORAGE } from '../../application/storage/object-storage.interface.js';
import { readObjectStorageConfig } from './object-storage.config.js';
import { S3ObjectStorage } from './s3-object-storage.js';

@Module({
  providers: [
    {
      provide: OBJECT_STORAGE,
      useFactory: () => {
        const config = readObjectStorageConfig();
        return new S3ObjectStorage(
          new S3Client({
            endpoint: config.endpoint,
            region: config.region,
            credentials: {
              accessKeyId: config.accessKeyId,
              secretAccessKey: config.secretAccessKey,
            },
            forcePathStyle: true,
          }),
          config.bucket,
        );
      },
    },
  ],
  exports: [OBJECT_STORAGE],
})
export class ObjectStorageModule {}
