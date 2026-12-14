import { S3Client } from '@aws-sdk/client-s3';
import { describe, expect, it, vi } from 'vitest';
import { S3ObjectStorage } from './s3-object-storage.js';

describe('S3ObjectStorage real read URL signing', () => {
  it.each([1, 3600, 604800])(
    'signs the encoded key and explicit expiry %s offline',
    async (expiresIn) => {
      const handle = vi.fn(() => {
        throw new Error('Signing must not use the network');
      });
      const storage = new S3ObjectStorage(
        new S3Client({
          endpoint: 'https://storage.example.test',
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'offline-key',
            secretAccessKey: 'offline-secret',
          },
          forcePathStyle: true,
          requestHandler: { handle },
        }),
        'assets',
      );
      try {
        const key = 'images/á + photo.webp';
        const url = new URL(await storage.getReadUrl(key, expiresIn));
        expect(url.origin).toBe('https://storage.example.test');
        expect(decodeURIComponent(url.pathname)).toBe(`/assets/${key}`);
        expect(url.searchParams.get('X-Amz-Expires')).toBe(String(expiresIn));
        expect(url.searchParams.get('X-Amz-Credential')).toMatch(
          /^offline-key\/\d{8}\/us-east-1\/s3\/aws4_request$/,
        );
        expect(url.searchParams.get('X-Amz-Algorithm')).toBe(
          'AWS4-HMAC-SHA256',
        );
        expect(url.searchParams.get('X-Amz-Signature')).toMatch(
          /^[0-9a-f]{64}$/,
        );
        expect(url.toString()).not.toContain('offline-secret');
        expect(handle).not.toHaveBeenCalled();
      } finally {
        storage.onModuleDestroy();
      }
    },
  );
});
