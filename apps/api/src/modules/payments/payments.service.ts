import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@cm/database';
import type {
  CreatePaymentIntentInput,
  PaymentTransactionListQueryInput,
  RefundTransactionInput,
} from '@cm/validation';
import { PAYMENT_GATEWAY } from '../../adapters/tokens';
import type {
  ParsedWebhookEvent,
  PaymentGateway,
} from '../../adapters/payment/payment-gateway.interface';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';

const transactionInclude = {
  policy: {
    select: {
      id: true,
      name: true,
      feeType: true,
      feeValue: true,
      currency: true,
      trigger: true,
      scope: true,
    },
  },
  meeting: { select: { id: true, title: true, status: true, providerProfileId: true } },
  refunds: {
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      amount: true,
      currency: true,
      status: true,
      reason: true,
      gatewayReference: true,
      createdAt: true,
      updatedAt: true,
    },
  },
} satisfies Prisma.PaymentTransactionInclude;

type TransactionRecord = Prisma.PaymentTransactionGetPayload<{
  include: typeof transactionInclude;
}>;

function parseMetadata(value: string | null): Record<string, unknown> {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function resolveWebhookStatus(
  event: ParsedWebhookEvent,
): 'PENDING' | 'REQUIRES_ACTION' | 'SUCCEEDED' | 'FAILED' | null {
  const explicit = event.status?.toUpperCase();
  if (
    explicit === 'PENDING' ||
    explicit === 'REQUIRES_ACTION' ||
    explicit === 'SUCCEEDED' ||
    explicit === 'FAILED'
  ) {
    return explicit;
  }
  const type = event.type.toLowerCase();
  if (/(succeeded|success|paid|completed|captured)/.test(type)) return 'SUCCEEDED';
  if (/(failed|failure|declined|cancelled|canceled)/.test(type)) return 'FAILED';
  return null;
}

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}

  async listActivePolicies() {
    const now = new Date();
    const rows = await this.prisma.paymentPolicy.findMany({
      where: {
        active: true,
        scope: 'PLATFORM_SERVICE_FEE',
        AND: [
          { OR: [{ effectiveFrom: null }, { effectiveFrom: { lte: now } }] },
          { OR: [{ effectiveTo: null }, { effectiveTo: { gte: now } }] },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((policy) => ({
      id: policy.id,
      name: policy.name,
      description: policy.description,
      trigger: policy.trigger,
      feeType: policy.feeType,
      feeValue: policy.feeValue,
      currency: policy.currency,
    }));
  }

  async createIntent(user: AuthenticatedUser, input: CreatePaymentIntentInput) {
    const idempotencyKey = input.idempotencyKey ?? randomUUID();
    const existing = await this.prisma.paymentTransaction.findUnique({
      where: { idempotencyKey },
      include: transactionInclude,
    });
    if (existing) {
      if (existing.userId !== user.userId) {
        throw new ConflictException('Idempotency key already used');
      }
      return this.serialize(existing);
    }

    const now = new Date();
    const policy = input.policyId
      ? await this.prisma.paymentPolicy.findUnique({ where: { id: input.policyId } })
      : await this.prisma.paymentPolicy.findFirst({
          where: {
            active: true,
            scope: 'PLATFORM_SERVICE_FEE',
            AND: [
              { OR: [{ effectiveFrom: null }, { effectiveFrom: { lte: now } }] },
              { OR: [{ effectiveTo: null }, { effectiveTo: { gte: now } }] },
            ],
          },
          orderBy: { createdAt: 'desc' },
        });
    if (!policy) throw new BadRequestException('No active payment policy is configured');
    if (
      !policy.active ||
      policy.scope !== 'PLATFORM_SERVICE_FEE' ||
      (policy.effectiveFrom && policy.effectiveFrom.getTime() > now.getTime()) ||
      (policy.effectiveTo && policy.effectiveTo.getTime() < now.getTime())
    ) {
      throw new BadRequestException('Payment policy is not active');
    }

    let amount: number;
    if (policy.feeType === 'FIXED') {
      amount = policy.feeValue;
    } else if (policy.feeType === 'PERCENTAGE') {
      if (!input.baseAmount) {
        throw new BadRequestException('baseAmount is required for percentage fee policies');
      }
      amount = Math.round((input.baseAmount * policy.feeValue) / 10000);
    } else {
      throw new BadRequestException('Unsupported fee type');
    }
    if (amount <= 0) {
      throw new BadRequestException('Computed fee amount must be positive');
    }

    let meetingId: string | null = null;
    let providerProfileId: string | null = null;
    if (input.meetingId) {
      const meeting = await this.prisma.meeting.findUnique({
        where: { id: input.meetingId },
        select: {
          id: true,
          providerProfileId: true,
          participants: { where: { userId: user.userId }, select: { id: true } },
        },
      });
      if (!meeting) throw new NotFoundException('Meeting not found');
      if (meeting.participants.length === 0) {
        throw new ForbiddenException('You are not a participant in this meeting');
      }
      meetingId = meeting.id;
      providerProfileId = meeting.providerProfileId;
    }

    const result = await this.gateway.createPaymentIntent({
      amount,
      currency: policy.currency,
      idempotencyKey,
      metadata: { userId: user.userId, policyId: policy.id, ...(meetingId ? { meetingId } : {}) },
    });

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const transaction = await tx.paymentTransaction.create({
          data: {
            idempotencyKey,
            gateway: this.gateway.provider,
            gatewayReference: result.gatewayReference,
            purpose: 'PLATFORM_SERVICE_FEE',
            status: result.status,
            amount,
            currency: policy.currency,
            meetingId,
            userId: user.userId,
            providerProfileId,
            policyId: policy.id,
            metadataJson: JSON.stringify({
              redirectUrl: result.redirectUrl ?? null,
              baseAmount: input.baseAmount ?? null,
            }),
          },
          include: transactionInclude,
        });
        if (result.status === 'SUCCEEDED') {
          await this.createChargeLedgerEntry(
            tx,
            transaction.id,
            amount,
            policy.currency,
            `Platform service fee (${policy.name})`,
          );
          await tx.notification.create({
            data: {
              userId: user.userId,
              type: 'PAYMENT_STATUS',
              title: 'Payment received',
              body: 'Your platform fee payment was received',
              dataJson: JSON.stringify({ transactionId: transaction.id, status: 'SUCCEEDED' }),
            },
          });
        }
        return transaction;
      });
      return { ...this.serialize(created), redirectUrl: result.redirectUrl ?? null };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const raced = await this.prisma.paymentTransaction.findUnique({
          where: { idempotencyKey },
          include: transactionInclude,
        });
        if (raced && raced.userId === user.userId) return this.serialize(raced);
        throw new ConflictException('Idempotency key already used');
      }
      throw error;
    }
  }

  async listMine(userId: string, query: PaymentTransactionListQueryInput) {
    const where: Prisma.PaymentTransactionWhereInput = {
      userId,
      ...(query.status ? { status: query.status } : {}),
    };
    return this.list(where, query);
  }

  async listAllForAdmin(
    adminUserId: string,
    query: PaymentTransactionListQueryInput,
    ipAddress: string,
  ) {
    const where: Prisma.PaymentTransactionWhereInput = query.status ? { status: query.status } : {};
    const result = await this.list(where, query);
    await this.prisma.adminAction.create({
      data: {
        adminUserId,
        action: 'VIEW_PAYMENT_TRANSACTIONS',
        entityType: 'PAYMENT_TRANSACTION_LIST',
        metadataJson: JSON.stringify({
          status: query.status ?? null,
          page: query.page,
          pageSize: query.pageSize,
        }),
        ipAddress: ipAddress || null,
      },
    });
    return result;
  }

  async refundTransaction(
    admin: AuthenticatedUser,
    transactionId: string,
    input: RefundTransactionInput,
    ipAddress: string,
  ) {
    const transaction = await this.prisma.paymentTransaction.findUnique({
      where: { id: transactionId },
      include: { refunds: { select: { amount: true, status: true } } },
    });
    if (!transaction) throw new NotFoundException('Payment transaction not found');
    if (!transaction.gatewayReference) {
      throw new BadRequestException('Transaction has no gateway reference');
    }
    if (transaction.status !== 'SUCCEEDED' && transaction.status !== 'PARTIALLY_REFUNDED') {
      throw new BadRequestException('Only successful payments can be refunded');
    }

    const alreadyRefunded = transaction.refunds
      .filter((refund) => refund.status !== 'FAILED')
      .reduce((sum, refund) => sum + refund.amount, 0);
    const remaining = transaction.amount - alreadyRefunded;
    if (remaining <= 0) throw new BadRequestException('Nothing left to refund');
    const refundAmount = input.amount ?? remaining;
    if (refundAmount > remaining) {
      throw new BadRequestException('Refund amount exceeds the remaining transaction amount');
    }

    const result = await this.gateway.refund({
      gatewayReference: transaction.gatewayReference,
      amount: refundAmount,
      currency: transaction.currency,
      idempotencyKey: `refund_${transaction.id}_${randomUUID()}`,
      reason: input.reason ?? undefined,
    });

    await this.prisma.$transaction(async (tx) => {
      const refund = await tx.refund.create({
        data: {
          transactionId: transaction.id,
          amount: refundAmount,
          currency: transaction.currency,
          status: result.status,
          reason: input.reason ?? null,
          gatewayReference: result.gatewayReference,
        },
      });
      if (result.status === 'SUCCEEDED') {
        await tx.financialLedger.create({
          data: {
            transactionId: transaction.id,
            refundId: refund.id,
            entryType: 'REFUND',
            account: 'PLATFORM_FEE_REVENUE',
            amount: refundAmount,
            currency: transaction.currency,
            description: input.reason ?? `Refund for transaction ${transaction.id}`,
          },
        });
        const totalRefunded = alreadyRefunded + refundAmount;
        await tx.paymentTransaction.update({
          where: { id: transaction.id },
          data: {
            status: totalRefunded >= transaction.amount ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
          },
        });
      }
      await tx.adminAction.create({
        data: {
          adminUserId: admin.userId,
          action: 'REFUND_PAYMENT_TRANSACTION',
          entityType: 'PAYMENT_TRANSACTION',
          entityId: transaction.id,
          metadataJson: JSON.stringify({
            refundId: refund.id,
            amount: refundAmount,
            status: result.status,
          }),
          ipAddress: ipAddress || null,
        },
      });
    });

    const refreshed = await this.prisma.paymentTransaction.findUnique({
      where: { id: transaction.id },
      include: transactionInclude,
    });
    if (!refreshed) throw new NotFoundException('Payment transaction not found');
    return this.serialize(refreshed);
  }

  async handleWebhook(rawBody: string, signatureHeader: string | undefined) {
    if (!rawBody) throw new BadRequestException('Missing webhook body');
    if (!this.gateway.verifyWebhookSignature({ rawBody, signatureHeader })) {
      throw new UnauthorizedException('Invalid webhook signature');
    }
    const event = this.gateway.parseWebhookEvent(rawBody);
    if (!event) throw new BadRequestException('Invalid webhook payload');
    return this.processWebhookEvent(event);
  }

  private async processWebhookEvent(event: ParsedWebhookEvent) {
    if (!event.gatewayReference) return { received: true, processed: false };
    const transaction = await this.prisma.paymentTransaction.findFirst({
      where: { gatewayReference: event.gatewayReference },
      orderBy: { createdAt: 'desc' },
    });
    if (!transaction) return { received: true, processed: false };

    const metadata = parseMetadata(transaction.metadataJson);
    const processedEvents = Array.isArray(metadata.processedWebhookEvents)
      ? metadata.processedWebhookEvents.filter((item): item is string => typeof item === 'string')
      : [];
    if (processedEvents.includes(event.eventId)) {
      return { received: true, processed: false, duplicate: true };
    }

    const nextStatus = resolveWebhookStatus(event);
    const nextMetadata = {
      ...metadata,
      processedWebhookEvents: [...processedEvents, event.eventId].slice(-50),
    };

    await this.prisma.$transaction(async (tx) => {
      const current = await tx.paymentTransaction.findUnique({
        where: { id: transaction.id },
        select: { status: true, amount: true, currency: true, userId: true },
      });
      if (!current) return;

      const isFinalized =
        current.status === 'SUCCEEDED' ||
        current.status === 'PARTIALLY_REFUNDED' ||
        current.status === 'REFUNDED';

      if (nextStatus === 'SUCCEEDED' && !isFinalized) {
        await tx.paymentTransaction.update({
          where: { id: transaction.id },
          data: { status: 'SUCCEEDED', metadataJson: JSON.stringify(nextMetadata) },
        });
        await this.createChargeLedgerEntry(
          tx,
          transaction.id,
          current.amount,
          current.currency,
          'Platform service fee payment',
        );
        if (current.userId) {
          await tx.notification.create({
            data: {
              userId: current.userId,
              type: 'PAYMENT_STATUS',
              title: 'Payment received',
              body: 'Your platform fee payment was received',
              dataJson: JSON.stringify({ transactionId: transaction.id, status: 'SUCCEEDED' }),
            },
          });
        }
      } else if (nextStatus === 'FAILED' && !isFinalized) {
        await tx.paymentTransaction.update({
          where: { id: transaction.id },
          data: { status: 'FAILED', metadataJson: JSON.stringify(nextMetadata) },
        });
        if (current.userId) {
          await tx.notification.create({
            data: {
              userId: current.userId,
              type: 'PAYMENT_STATUS',
              title: 'Payment failed',
              body: 'Your platform fee payment failed',
              dataJson: JSON.stringify({ transactionId: transaction.id, status: 'FAILED' }),
            },
          });
        }
      } else {
        await tx.paymentTransaction.update({
          where: { id: transaction.id },
          data: { metadataJson: JSON.stringify(nextMetadata) },
        });
      }
    });

    return { received: true, processed: nextStatus !== null, status: nextStatus };
  }

  private async list(
    where: Prisma.PaymentTransactionWhereInput,
    query: PaymentTransactionListQueryInput,
  ) {
    const skip = (query.page - 1) * query.pageSize;
    const [rows, total] = await Promise.all([
      this.prisma.paymentTransaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.pageSize,
        include: transactionInclude,
      }),
      this.prisma.paymentTransaction.count({ where }),
    ]);
    return {
      items: rows.map((row) => this.serialize(row)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  private async createChargeLedgerEntry(
    tx: Prisma.TransactionClient,
    transactionId: string,
    amount: number,
    currency: string,
    description: string,
  ) {
    const existing = await tx.financialLedger.findFirst({
      where: { transactionId, entryType: 'CHARGE' },
      select: { id: true },
    });
    if (existing) return;
    await tx.financialLedger.create({
      data: {
        transactionId,
        entryType: 'CHARGE',
        account: 'PLATFORM_FEE_REVENUE',
        amount,
        currency,
        description,
      },
    });
  }

  private serialize(transaction: TransactionRecord) {
    const refundedAmount = transaction.refunds
      .filter((refund) => refund.status !== 'FAILED')
      .reduce((sum, refund) => sum + refund.amount, 0);
    return {
      id: transaction.id,
      idempotencyKey: transaction.idempotencyKey,
      gateway: transaction.gateway,
      gatewayReference: transaction.gatewayReference,
      purpose: transaction.purpose,
      status: transaction.status,
      amount: transaction.amount,
      currency: transaction.currency,
      meetingId: transaction.meetingId,
      policyId: transaction.policyId,
      userId: transaction.userId,
      organizationId: transaction.organizationId,
      providerProfileId: transaction.providerProfileId,
      metadataJson: transaction.metadataJson,
      createdAt: transaction.createdAt,
      updatedAt: transaction.updatedAt,
      refundedAmount,
      policy: transaction.policy,
      meeting: transaction.meeting,
      refunds: transaction.refunds,
    };
  }
}
