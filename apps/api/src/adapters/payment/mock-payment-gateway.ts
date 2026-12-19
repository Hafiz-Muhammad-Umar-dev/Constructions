import { createHmac } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type {
  CreatePaymentIntentInput,
  ParsedWebhookEvent,
  PaymentGateway,
  PaymentIntentResult,
  RefundInput,
  RefundResult,
  WebhookVerificationInput,
} from './payment-gateway.interface';
import { safeStringEquals } from '../../common/utils/crypto';

/**
 * Deterministic in-memory mock. No real money movement.
 * Used until a payment gateway is chosen (open decision).
 */
@Injectable()
export class MockPaymentGateway implements PaymentGateway {
  readonly provider = 'mock';

  constructor(private readonly webhookSecret: string) {}

  async createPaymentIntent(input: CreatePaymentIntentInput): Promise<PaymentIntentResult> {
    return {
      gatewayReference: `mock_intent_${input.idempotencyKey}`,
      status: 'PENDING',
      redirectUrl: null,
    };
  }

  async refund(input: RefundInput): Promise<RefundResult> {
    return {
      gatewayReference: `mock_refund_${input.idempotencyKey}`,
      status: 'SUCCEEDED',
    };
  }

  verifyWebhookSignature(input: WebhookVerificationInput): boolean {
    if (!input.signatureHeader) return false;
    const expected = createHmac('sha256', this.webhookSecret).update(input.rawBody).digest('hex');
    const provided = input.signatureHeader.replace(/^sha256=/, '');
    return safeStringEquals(provided, expected);
  }

  parseWebhookEvent(rawBody: string): ParsedWebhookEvent | null {
    try {
      const parsed = JSON.parse(rawBody) as Record<string, unknown>;
      if (typeof parsed.eventId !== 'string' || typeof parsed.type !== 'string') return null;
      return {
        eventId: parsed.eventId,
        type: parsed.type,
        gatewayReference:
          typeof parsed.gatewayReference === 'string' ? parsed.gatewayReference : undefined,
        status: typeof parsed.status === 'string' ? parsed.status : undefined,
      };
    } catch {
      return null;
    }
  }
}
