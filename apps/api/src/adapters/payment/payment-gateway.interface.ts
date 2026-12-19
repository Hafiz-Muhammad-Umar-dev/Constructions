export interface CreatePaymentIntentInput {
  amount: number;
  currency: string;
  idempotencyKey: string;
  metadata?: Record<string, string>;
}

export interface PaymentIntentResult {
  gatewayReference: string;
  status: 'PENDING' | 'REQUIRES_ACTION' | 'SUCCEEDED' | 'FAILED';
  redirectUrl?: string | null;
}

export interface RefundInput {
  gatewayReference: string;
  amount: number;
  currency: string;
  idempotencyKey: string;
  reason?: string;
}

export interface RefundResult {
  gatewayReference: string;
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED';
}

export interface WebhookVerificationInput {
  rawBody: string;
  signatureHeader?: string;
}

export interface ParsedWebhookEvent {
  eventId: string;
  type: string;
  gatewayReference?: string;
  status?: string;
}

export interface PaymentGateway {
  readonly provider: string;
  createPaymentIntent(input: CreatePaymentIntentInput): Promise<PaymentIntentResult>;
  refund(input: RefundInput): Promise<RefundResult>;
  verifyWebhookSignature(input: WebhookVerificationInput): boolean;
  parseWebhookEvent(rawBody: string): ParsedWebhookEvent | null;
}
