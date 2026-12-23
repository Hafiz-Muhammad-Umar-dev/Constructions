import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@cm/database';
import {
  settingKeySchema,
  type CreatePaymentPolicyInput,
  type UpdatePaymentPolicyInput,
  type UpsertPlatformSettingInput,
} from '@cm/validation';
import { PrismaService } from '../../prisma/prisma.service';
import { AdminAuditService } from './admin-audit.service';

@Injectable()
export class AdminSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AdminAuditService,
  ) {}

  async listPaymentPolicies(adminUserId: string, ipAddress: string) {
    const items = await this.prisma.paymentPolicy.findMany({
      orderBy: [{ active: 'desc' }, { createdAt: 'desc' }],
    });
    await this.audit.log({
      adminUserId,
      action: 'VIEW_PAYMENT_POLICIES',
      entityType: 'PAYMENT_POLICY_LIST',
      ipAddress,
    });
    return { items };
  }

  async createPaymentPolicy(
    adminUserId: string,
    input: CreatePaymentPolicyInput,
    ipAddress: string,
  ) {
    const policy = await this.prisma.paymentPolicy.create({
      data: {
        name: input.name,
        description: input.description ?? null,
        scope: input.scope,
        trigger: input.trigger,
        feeType: input.feeType,
        feeValue: input.feeValue,
        currency: input.currency,
        active: input.active,
        effectiveFrom: input.effectiveFrom ?? null,
        effectiveTo: input.effectiveTo ?? null,
      },
    });
    await this.audit.log({
      adminUserId,
      action: 'CREATE_PAYMENT_POLICY',
      entityType: 'PAYMENT_POLICY',
      entityId: policy.id,
      metadata: { name: policy.name },
      ipAddress,
    });
    return policy;
  }

  async updatePaymentPolicy(
    adminUserId: string,
    policyId: string,
    input: UpdatePaymentPolicyInput,
    ipAddress: string,
  ) {
    const existing = await this.prisma.paymentPolicy.findUnique({ where: { id: policyId } });
    if (!existing) throw new NotFoundException('Payment policy not found');

    const nextFrom =
      input.effectiveFrom !== undefined ? input.effectiveFrom : existing.effectiveFrom;
    const nextTo = input.effectiveTo !== undefined ? input.effectiveTo : existing.effectiveTo;
    if (nextFrom && nextTo && nextTo.getTime() <= nextFrom.getTime()) {
      throw new BadRequestException('Effective end must be after effective start');
    }

    const data: Prisma.PaymentPolicyUpdateInput = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.description !== undefined) data.description = input.description;
    if (input.scope !== undefined) data.scope = input.scope;
    if (input.trigger !== undefined) data.trigger = input.trigger;
    if (input.feeType !== undefined) data.feeType = input.feeType;
    if (input.feeValue !== undefined) data.feeValue = input.feeValue;
    if (input.currency !== undefined) data.currency = input.currency;
    if (input.active !== undefined) data.active = input.active;
    if (input.effectiveFrom !== undefined) data.effectiveFrom = input.effectiveFrom;
    if (input.effectiveTo !== undefined) data.effectiveTo = input.effectiveTo;

    const policy = await this.prisma.paymentPolicy.update({ where: { id: policyId }, data });
    await this.audit.log({
      adminUserId,
      action: 'UPDATE_PAYMENT_POLICY',
      entityType: 'PAYMENT_POLICY',
      entityId: policyId,
      metadata: { fields: Object.keys(data) },
      ipAddress,
    });
    return policy;
  }

  async deletePaymentPolicy(adminUserId: string, policyId: string, ipAddress: string) {
    const existing = await this.prisma.paymentPolicy.findUnique({
      where: { id: policyId },
      select: { id: true, name: true },
    });
    if (!existing) throw new NotFoundException('Payment policy not found');

    await this.prisma.paymentPolicy.delete({ where: { id: policyId } });
    await this.audit.log({
      adminUserId,
      action: 'DELETE_PAYMENT_POLICY',
      entityType: 'PAYMENT_POLICY',
      entityId: policyId,
      metadata: { name: existing.name },
      ipAddress,
    });
    return { message: 'Payment policy deleted' };
  }

  async listPlatformSettings(adminUserId: string, ipAddress: string) {
    const rows = await this.prisma.platformSetting.findMany({
      orderBy: { key: 'asc' },
      include: { updatedBy: { select: { id: true, email: true } } },
    });
    await this.audit.log({
      adminUserId,
      action: 'VIEW_PLATFORM_SETTINGS',
      entityType: 'PLATFORM_SETTING_LIST',
      ipAddress,
    });
    return {
      items: rows.map((row) => ({
        id: row.id,
        key: row.key,
        value: row.value,
        description: row.description,
        updatedByUserId: row.updatedByUserId,
        updatedBy: row.updatedBy ? { id: row.updatedBy.id, email: row.updatedBy.email } : null,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      })),
    };
  }

  async upsertPlatformSetting(
    adminUserId: string,
    key: string,
    input: UpsertPlatformSettingInput,
    ipAddress: string,
  ) {
    const parsedKey = settingKeySchema.safeParse(key);
    if (!parsedKey.success) {
      throw new BadRequestException(
        'Setting key must use lowercase letters, numbers, dots, underscores or hyphens',
      );
    }
    const normalizedKey = parsedKey.data;

    const setting = await this.prisma.platformSetting.upsert({
      where: { key: normalizedKey },
      update: {
        value: input.value,
        ...(input.description !== undefined ? { description: input.description } : {}),
        updatedByUserId: adminUserId,
      },
      create: {
        key: normalizedKey,
        value: input.value,
        description: input.description ?? null,
        updatedByUserId: adminUserId,
      },
    });
    await this.audit.log({
      adminUserId,
      action: 'UPSERT_PLATFORM_SETTING',
      entityType: 'PLATFORM_SETTING',
      entityId: setting.id,
      metadata: { key: setting.key },
      ipAddress,
    });
    return setting;
  }
}
