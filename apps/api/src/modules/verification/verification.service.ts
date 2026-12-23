import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@cm/database';
import { providerVerificationStatusForCase } from '@cm/shared';
import type {
  ReviewVerificationInput,
  SubmitVerificationInput,
  VerificationListQueryInput,
} from '@cm/validation';
import { IDENTITY_VERIFIER } from '../../adapters/tokens';
import type { IdentityVerifier } from '../../adapters/identity/identity-verifier.interface';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { OrganizationsService } from '../organizations/organizations.service';

const verificationInclude = {
  organization: { select: { id: true, name: true, slug: true } },
  providerProfile: { select: { id: true, displayName: true, verificationStatus: true } },
  submittedBy: {
    select: { id: true, email: true, profile: { select: { fullName: true } } },
  },
  reviewedBy: {
    select: { id: true, email: true, profile: { select: { fullName: true } } },
  },
} satisfies Prisma.VerificationCaseInclude;

type VerificationRecord = Prisma.VerificationCaseGetPayload<{
  include: typeof verificationInclude;
}>;

@Injectable()
export class VerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationsService: OrganizationsService,
    @Inject(IDENTITY_VERIFIER) private readonly verifier: IdentityVerifier,
  ) {}

  async submit(user: AuthenticatedUser, input: SubmitVerificationInput) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { id: input.providerProfileId },
      select: {
        id: true,
        organizationId: true,
        verificationStatus: true,
        organization: { select: { id: true, name: true, status: true } },
      },
    });
    if (!provider) throw new NotFoundException('Builder profile not found');

    await this.organizationsService.assertOrganizationRole(provider.organizationId, user.userId, [
      'OWNER',
      'ADMIN',
    ]);
    if (provider.organization.status !== 'ACTIVE') {
      throw new BadRequestException('Organization is not active');
    }
    if (provider.verificationStatus === 'VERIFIED') {
      throw new BadRequestException('This builder is already verified');
    }

    const pending = await this.prisma.verificationCase.findFirst({
      where: { providerProfileId: provider.id, status: 'PENDING' },
      select: { id: true },
    });
    if (pending) {
      throw new ConflictException('A verification case is already pending for this builder');
    }

    const created = await this.prisma.verificationCase.create({
      data: {
        organizationId: provider.organizationId,
        providerProfileId: provider.id,
        submittedByUserId: user.userId,
        providerName: input.providerName ?? provider.organization.name,
        providerReference: input.providerReference ?? null,
        status: 'PENDING',
      },
      include: verificationInclude,
    });

    await this.prisma.providerProfile.update({
      where: { id: provider.id },
      data: { verificationStatus: 'PENDING' },
    });

    const result = await this.verifier.submit({
      caseId: created.id,
      providerName: created.providerName ?? provider.organization.name,
      providerReference: created.providerReference ?? undefined,
    });

    if (result.status !== 'PENDING' || result.providerReference !== undefined) {
      await this.prisma.verificationCase.update({
        where: { id: created.id },
        data: {
          ...(result.status !== 'PENDING'
            ? {
                status: result.status,
                reviewedAt: new Date(),
                reviewerNote: result.note ?? null,
              }
            : {}),
          ...(result.providerReference !== undefined
            ? { providerReference: result.providerReference }
            : {}),
        },
      });
      if (result.status !== 'PENDING') {
        await this.prisma.providerProfile.update({
          where: { id: provider.id },
          data: { verificationStatus: providerVerificationStatusForCase(result.status) },
        });
      }
    }

    return this.serialize(await this.findCase(created.id));
  }

  async listMine(userId: string, query: VerificationListQueryInput) {
    const where: Prisma.VerificationCaseWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      OR: [
        { submittedByUserId: userId },
        { organization: { ownerId: userId } },
        { organization: { members: { some: { userId } } } },
      ],
    };
    return this.list(where, query);
  }

  async listForAdmin(query: VerificationListQueryInput) {
    const where: Prisma.VerificationCaseWhereInput = query.status ? { status: query.status } : {};
    return this.list(where, query);
  }

  async getForAdmin(caseId: string) {
    return this.serialize(await this.findCase(caseId));
  }

  async review(
    admin: AuthenticatedUser,
    caseId: string,
    input: ReviewVerificationInput,
    ipAddress: string,
  ) {
    const existing = await this.prisma.verificationCase.findUnique({
      where: { id: caseId },
      select: {
        id: true,
        status: true,
        organizationId: true,
        providerProfileId: true,
        submittedByUserId: true,
      },
    });
    if (!existing) throw new NotFoundException('Verification case not found');
    if (existing.status !== 'PENDING') {
      throw new BadRequestException('Verification case has already been reviewed');
    }

    const reviewedAt = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.verificationCase.update({
        where: { id: caseId },
        data: {
          status: input.decision,
          reviewedByUserId: admin.userId,
          reviewerNote: input.reviewerNote ?? null,
          reviewedAt,
        },
      });
      if (existing.providerProfileId) {
        await tx.providerProfile.update({
          where: { id: existing.providerProfileId },
          data: { verificationStatus: providerVerificationStatusForCase(input.decision) },
        });
      }
      await tx.adminAction.create({
        data: {
          adminUserId: admin.userId,
          action: 'REVIEW_VERIFICATION_CASE',
          entityType: 'VERIFICATION_CASE',
          entityId: caseId,
          metadataJson: JSON.stringify({
            decision: input.decision,
            organizationId: existing.organizationId,
            providerProfileId: existing.providerProfileId,
          }),
          ipAddress: ipAddress || null,
        },
      });
      await tx.notification.create({
        data: {
          userId: existing.submittedByUserId,
          type: 'VERIFICATION_STATUS',
          title: input.decision === 'APPROVED' ? 'Verification approved' : 'Verification rejected',
          body:
            input.reviewerNote ??
            (input.decision === 'APPROVED'
              ? 'Your verification case was approved'
              : 'Your verification case was rejected'),
          dataJson: JSON.stringify({ verificationCaseId: caseId, status: input.decision }),
        },
      });
    });

    return this.serialize(await this.findCase(caseId));
  }

  private async list(where: Prisma.VerificationCaseWhereInput, query: VerificationListQueryInput) {
    const skip = (query.page - 1) * query.pageSize;
    const [rows, total] = await Promise.all([
      this.prisma.verificationCase.findMany({
        where,
        orderBy: { submittedAt: 'desc' },
        skip,
        take: query.pageSize,
        include: verificationInclude,
      }),
      this.prisma.verificationCase.count({ where }),
    ]);

    return {
      items: rows.map((row) => this.serialize(row)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  private async findCase(caseId: string): Promise<VerificationRecord> {
    const record = await this.prisma.verificationCase.findUnique({
      where: { id: caseId },
      include: verificationInclude,
    });
    if (!record) throw new NotFoundException('Verification case not found');
    return record;
  }

  private serialize(record: VerificationRecord) {
    return {
      id: record.id,
      status: record.status,
      organizationId: record.organizationId,
      providerProfileId: record.providerProfileId,
      providerName: record.providerName,
      providerReference: record.providerReference,
      reviewerNote: record.reviewerNote,
      submittedAt: record.submittedAt,
      reviewedAt: record.reviewedAt,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      organization: record.organization,
      providerProfile: record.providerProfile,
      submittedBy: {
        id: record.submittedBy.id,
        email: record.submittedBy.email,
        fullName: record.submittedBy.profile?.fullName ?? record.submittedBy.email,
      },
      reviewedBy: record.reviewedBy
        ? {
            id: record.reviewedBy.id,
            email: record.reviewedBy.email,
            fullName: record.reviewedBy.profile?.fullName ?? record.reviewedBy.email,
          }
        : null,
    };
  }
}
