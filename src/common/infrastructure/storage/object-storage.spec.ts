import { Test } from '@nestjs/testing';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  OBJECT_STORAGE,
  type IObjectStorage,
} from '../../application/storage/object-storage.interface.js';
import { ObjectStorageError } from '../../application/storage/object-storage.error.js';
import { readObjectStorageConfig } from './object-storage.config.js';
import { ObjectStorageModule } from './object-storage.module.js';
import { S3ObjectStorage } from './s3-object-storage.js';

vi.mock('@aws-sdk/s3-request-presigner', () => ({ getSignedUrl: vi.fn() }));

const environment = {
  AWS_ENDPOINT_URL_S3: 'https://storage.example.test',
  AWS_ACCESS_KEY_ID: 'test-key',
  AWS_SECRET_ACCESS_KEY: 'test-secret',
  AWS_REGION: 'us-east-1',
  S3_BUCKET: 'assets',
};

function setup() {
  const client = new S3Client({
    endpoint: environment.AWS_ENDPOINT_URL_S3,
    region: environment.AWS_REGION,
    credentials: { accessKeyId: 'test-key', secretAccessKey: 'test-secret' },
    forcePathStyle: true,
  });
  const send = vi.spyOn(client, 'send').mockResolvedValue(undefined);
  const storage: IObjectStorage = new S3ObjectStorage(client, 'assets');
  return { client, send, storage };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.mocked(getSignedUrl).mockReset();
});

describe('Object storage configuration', () => {
  it('preserves the configured endpoint, credentials, region and bucket', () => {
    expect(readObjectStorageConfig(environment)).toEqual({
      endpoint: environment.AWS_ENDPOINT_URL_S3,
      accessKeyId: environment.AWS_ACCESS_KEY_ID,
      secretAccessKey: environment.AWS_SECRET_ACCESS_KEY,
      region: 'us-east-1',
      bucket: 'assets',
    });
  });

  it.each(Object.keys(environment))(
    'rejects missing, empty or blank %s without disclosing values',
    (key) => {
      for (const value of [undefined, '', '  ']) {
        expect(() =>
          readObjectStorageConfig({ ...environment, [key]: value }),
        ).toThrow(key);
        try {
          readObjectStorageConfig({ ...environment, [key]: value });
        } catch (error) {
          expect((error as Error).message).not.toContain('test-secret');
          expect((error as Error).message).not.toContain('test-key');
        }
      }
    },
  );

  it.each(['not-a-url', 'ftp://storage.example.test', 'https://'])(
    'rejects invalid endpoint %s',
    (endpoint) => {
      expect(() =>
        readObjectStorageConfig({
          ...environment,
          AWS_ENDPOINT_URL_S3: endpoint,
        }),
      ).toThrow('AWS_ENDPOINT_URL_S3');
    },
  );

  it('reports all invalid variable names together', () => {
    const read = () => readObjectStorageConfig({});
    for (const name of Object.keys(environment)) expect(read).toThrow(name);
  });
});

describe('ObjectStorageModule', () => {
  it('resolves one storage instance with explicit settings without network operations', async () => {
    for (const [key, value] of Object.entries(environment))
      vi.stubEnv(key, value);
    const send = vi.spyOn(S3Client.prototype, 'send');
    const destroy = vi.spyOn(S3Client.prototype, 'destroy');
    const module = await Test.createTestingModule({
      imports: [ObjectStorageModule],
    }).compile();
    try {
      const storage = module.get<IObjectStorage>(OBJECT_STORAGE);
      expect(storage).toBe(module.get(OBJECT_STORAGE));
      expect(send).not.toHaveBeenCalled();
      expect(getSignedUrl).not.toHaveBeenCalled();
      vi.mocked(getSignedUrl).mockResolvedValue(
        'https://storage.example.test/signed',
      );
      await storage.getReadUrl('example.webp', 3600);
      const [client] = vi.mocked(getSignedUrl).mock.calls[0];
      expect(await client.config.region()).toBe('us-east-1');
      expect(await client.config.credentials()).toMatchObject({
        accessKeyId: 'test-key',
        secretAccessKey: 'test-secret',
      });
      expect(await client.config.endpoint!()).toMatchObject({
        hostname: 'storage.example.test',
        protocol: 'https:',
      });
      expect(client.config.forcePathStyle).toBe(true);
    } finally {
      await module.close();
    }
    expect(destroy).toHaveBeenCalledOnce();
  });

  it('does not require S3 configuration when not imported', async () => {
    for (const key of Object.keys(environment)) vi.stubEnv(key, undefined);
    const module = await Test.createTestingModule({}).compile();
    await module.close();
  });

  it('rejects an imported module with missing configuration before calling S3', async () => {
    for (const key of Object.keys(environment)) vi.stubEnv(key, undefined);
    const send = vi.spyOn(S3Client.prototype, 'send');
    await expect(
      Test.createTestingModule({ imports: [ObjectStorageModule] }).compile(),
    ).rejects.toThrow('AWS_ENDPOINT_URL_S3');
    expect(send).not.toHaveBeenCalled();
  });
});

describe('S3ObjectStorage public contract', () => {
  it('uploads exact bytes and content type to the configured bucket, returning the key after confirmation', async () => {
    const { storage, send, client } = setup();
    const body = new Uint8Array([0, 255, 3]);
    let confirm!: (value: object) => void;
    send.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          confirm = resolve;
        }),
    );
    const completed = vi.fn();
    const upload = storage
      .upload({ key: 'images/new.webp', body, contentType: 'image/webp' })
      .then(completed);
    expect(completed).not.toHaveBeenCalled();
    expect(send.mock.calls[0][0]).toBeInstanceOf(PutObjectCommand);
    expect(send.mock.calls[0][0].input).toEqual({
      Bucket: 'assets',
      Key: 'images/new.webp',
      Body: body,
      ContentType: 'image/webp',
    });
    confirm({});
    await upload;
    expect(completed).toHaveBeenCalledWith('images/new.webp');
    client.destroy();
  });

  it('deletes the exact key and accepts repeated successful deletes of an absent object', async () => {
    const { storage, send, client } = setup();
    await expect(storage.delete('images/old.webp')).resolves.toBeUndefined();
    await expect(storage.delete('images/old.webp')).resolves.toBeUndefined();
    expect(send).toHaveBeenCalledTimes(2);
    for (const [command] of send.mock.calls) {
      expect(command).toBeInstanceOf(DeleteObjectCommand);
      expect(command.input).toEqual({
        Bucket: 'assets',
        Key: 'images/old.webp',
      });
    }
    client.destroy();
  });

  it.each([1, 3600, 604800])(
    'signs a read with explicit lifetime %s without fetching or checking the object',
    async (expiresIn) => {
      const { storage, send, client } = setup();
      vi.mocked(getSignedUrl).mockResolvedValue(
        'https://storage.example.test/signed',
      );
      await expect(
        storage.getReadUrl('images/photo.webp', expiresIn),
      ).resolves.toBe('https://storage.example.test/signed');
      expect(getSignedUrl).toHaveBeenCalledWith(
        client,
        expect.any(GetObjectCommand),
        { expiresIn },
      );
      expect(vi.mocked(getSignedUrl).mock.calls[0][1].input).toEqual({
        Bucket: 'assets',
        Key: 'images/photo.webp',
      });
      expect(send).not.toHaveBeenCalled();
      client.destroy();
    },
  );

  it.each([0, -1, 604801, 1.5, NaN, Infinity])(
    'rejects invalid lifetime %s before signing',
    async (expiresIn) => {
      const { storage, send, client } = setup();
      await expect(storage.getReadUrl('photo.webp', expiresIn)).rejects.toThrow(
        RangeError,
      );
      expect(getSignedUrl).not.toHaveBeenCalled();
      expect(send).not.toHaveBeenCalled();
      client.destroy();
    },
  );

  it.each(['upload', 'delete', 'getReadUrl'] as const)(
    'encapsulates %s failures, keeping the cause private and never returning success',
    async (operation) => {
      const { storage, send, client } = setup();
      const cause = new Error(
        'test-secret https://storage.example.test/?X-Amz-Signature=secret',
      );
      send.mockRejectedValue(cause);
      vi.mocked(getSignedUrl).mockRejectedValue(cause);
      const result =
        operation === 'upload'
          ? storage.upload({
              key: 'photo.webp',
              body: new Uint8Array([1]),
              contentType: 'image/webp',
            })
          : operation === 'delete'
            ? storage.delete('photo.webp')
            : storage.getReadUrl('photo.webp', 3600);
      await expect(result).rejects.toBeInstanceOf(ObjectStorageError);
      await expect(result).rejects.toMatchObject({ operation, cause });
      await expect(result).rejects.toThrow(
        `Object storage ${operation} failed`,
      );
      await result.catch((error: ObjectStorageError) => {
        expect(error.message).not.toContain('test-secret');
        expect(error.message).not.toContain('Signature');
        expect(JSON.stringify(error)).not.toContain('test-secret');
      });
      client.destroy();
    },
  );
});
