import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreateReportInput, PaginationInput } from '@cm/validation';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: AuthenticatedUser, input: CreateReportInput) {
    await this.assertTargetAccessible(user.userId, input.targetType, input.targetId);

    const report = await this.prisma.report.create({
      data: {
        reporterUserId: user.userId,
        targetType: input.targetType,
        targetId: input.targetId,
        reason: input.reason,
        details: input.details ?? null,
        status: 'OPEN',
      },
    });
    return this.serialize(report);
  }

  async listMine(userId: string, query: PaginationInput) {
    const where = { reporterUserId: userId };
    const skip = (query.page - 1) * query.pageSize;
    const [rows, total] = await Promise.all([
      this.prisma.report.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.pageSize,
      }),
      this.prisma.report.count({ where }),
    ]);
    return {
      items: rows.map((row) => this.serialize(row)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  private async assertTargetAccessible(
    userId: string,
    targetType: CreateReportInput['targetType'],
    targetId: string,
  ): Promise<void> {
    switch (targetType) {
      case 'MESSAGE': {
        const message = await this.prisma.message.findUnique({
          where: { id: targetId },
          select: { conversationId: true },
        });
        if (!message) throw new NotFoundException('Reported message not found');
        await this.assertConversationMember(
          userId,
          message.conversationId,
          'You cannot report this message',
        );
        return;
      }
      case 'CONVERSATION': {
        const conversation = await this.prisma.conversation.findUnique({
          where: { id: targetId },
          select: { id: true },
        });
        if (!conversation) throw new NotFoundException('Reported conversation not found');
        await this.assertConversationMember(
          userId,
          conversation.id,
          'You cannot report this conversation',
        );
        return;
      }
      case 'PROVIDER': {
        const provider = await this.prisma.providerProfile.findUnique({
          where: { id: targetId },
          select: { id: true, organization: { select: { status: true } } },
        });
        if (!provider || provider.organization.status !== 'ACTIVE') {
          throw new NotFoundException('Reported builder not found');
        }
        return;
      }
      case 'REVIEW': {
        const review = await this.prisma.review.findUnique({
          where: { id: targetId },
          select: { id: true },
        });
        if (!review) throw new NotFoundException('Reported review not found');
        return;
      }
      case 'USER': {
        if (targetId === userId) throw new BadRequestException('You cannot report yourself');
        const target = await this.prisma.user.findUnique({
          where: { id: targetId },
          select: { id: true },
        });
        if (!target) throw new NotFoundException('Reported user not found');
        return;
      }
    }
  }

  private async assertConversationMember(
    userId: string,
    conversationId: string,
    message: string,
  ): Promise<void> {
    const membership = await this.prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
      select: { id: true },
    });
    if (!membership) throw new ForbiddenException(message);
  }

  private serialize(report: {
    id: string;
    targetType: string;
    targetId: string;
    reason: string;
    details: string | null;
    status: string;
    resolutionNote: string | null;
    createdAt: Date;
    resolvedAt: Date | null;
  }) {
    return {
      id: report.id,
      targetType: report.targetType,
      targetId: report.targetId,
      reason: report.reason,
      details: report.details,
      status: report.status,
      resolutionNote: report.resolutionNote,
      createdAt: report.createdAt,
      resolvedAt: report.resolvedAt,
    };
  }
}
