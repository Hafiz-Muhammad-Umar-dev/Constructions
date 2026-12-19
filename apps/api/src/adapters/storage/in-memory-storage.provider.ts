import { Injectable } from '@nestjs/common';
import type {
  PutObjectInput,
  PutObjectResult,
  StorageProvider,
} from './storage-provider.interface';

interface StoredObject {
  body: Buffer;
  contentType: string;
}

/**
 * Development-only in-memory storage. Real uploads will use an S3-compatible
 * provider (MinIO locally) in the portfolio/files phase.
 */
@Injectable()
export class InMemoryStorageProvider implements StorageProvider {
  readonly provider = 'local';
  private readonly objects = new Map<string, StoredObject>();

  async putObject(input: PutObjectInput): Promise<PutObjectResult> {
    this.objects.set(input.key, { body: input.body, contentType: input.contentType });
    return {
      key: input.key,
      url: `local://${input.key}`,
      sizeBytes: input.body.byteLength,
    };
  }

  async getSignedUrl(key: string, expiresInSeconds = 300): Promise<string> {
    return `local://${key}?expires=${expiresInSeconds}`;
  }

  async deleteObject(key: string): Promise<void> {
    this.objects.delete(key);
  }
}
