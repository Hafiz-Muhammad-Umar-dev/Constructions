import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  EMAIL_PUSH_PROVIDER,
  IDENTITY_VERIFIER,
  PAYMENT_GATEWAY,
  STORAGE_PROVIDER,
  VIDEO_PROVIDER,
} from './tokens';
import { MockPaymentGateway } from './payment/mock-payment-gateway';
import { MockVideoProvider } from './video/mock-video-provider';
import { ManualReviewVerifier } from './identity/manual-review-verifier';
import { InMemoryStorageProvider } from './storage/in-memory-storage.provider';
import { MockEmailPushProvider } from './email/mock-email-push-provider';

/**
 * Binds adapter interfaces to concrete implementations based on configuration.
 * Only mock/manual implementations exist until providers are selected.
 */
@Global()
@Module({
  providers: [
    {
      provide: PAYMENT_GATEWAY,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const provider = config.get<string>('PAYMENT_PROVIDER', 'mock');
        if (provider !== 'mock') {
          throw new Error(`Unsupported PAYMENT_PROVIDER "${provider}". Only "mock" is available.`);
        }
        return new MockPaymentGateway(
          config.get<string>('PAYMENT_WEBHOOK_SECRET', 'dev-webhook-secret'),
        );
      },
    },
    {
      provide: VIDEO_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const provider = config.get<string>('VIDEO_PROVIDER', 'mock');
        if (provider !== 'mock') {
          throw new Error(`Unsupported VIDEO_PROVIDER "${provider}". Only "mock" is available.`);
        }
        return new MockVideoProvider();
      },
    },
    {
      provide: IDENTITY_VERIFIER,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const provider = config.get<string>('IDENTITY_VERIFIER', 'manual');
        if (provider !== 'manual') {
          throw new Error(
            `Unsupported IDENTITY_VERIFIER "${provider}". Only "manual" is available.`,
          );
        }
        return new ManualReviewVerifier();
      },
    },
    {
      provide: STORAGE_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const provider = config.get<string>('STORAGE_PROVIDER', 'local');
        if (provider !== 'local') {
          throw new Error(`Unsupported STORAGE_PROVIDER "${provider}". Only "local" is available.`);
        }
        return new InMemoryStorageProvider();
      },
    },
    {
      provide: EMAIL_PUSH_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const provider = config.get<string>('EMAIL_PROVIDER', 'mock');
        if (provider !== 'mock') {
          throw new Error(`Unsupported EMAIL_PROVIDER "${provider}". Only "mock" is available.`);
        }
        return new MockEmailPushProvider();
      },
    },
  ],
  exports: [
    PAYMENT_GATEWAY,
    VIDEO_PROVIDER,
    IDENTITY_VERIFIER,
    STORAGE_PROVIDER,
    EMAIL_PUSH_PROVIDER,
  ],
})
export class AdaptersModule {}
