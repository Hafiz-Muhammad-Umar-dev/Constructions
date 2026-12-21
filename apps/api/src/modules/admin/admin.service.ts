import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { ReportListQueryInput, UpdateReportInput } from '@cm/validation';
import { PrismaService } from '../../prisma/prisma.service';
import { AdminAuditService } from './admin-audit.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AdminAuditService,
  ) {}

  async listUsers(adminUserId: string, page: number, pageSize: number, ipAddress: string) {
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          email: true,
          status: true,
          emailVerifiedAt: true,
          createdAt: true,
          profile: { select: { fullName: true, phone: true, locale: true } },
          roles: { select: { role: true } },
        },
      }),
      this.prisma.user.count(),
    ]);

    await this.audit.log({
      adminUserId,
      action: 'VIEW_USER_LIST',
      entityType: 'USER_LIST',
      metadata: { page, pageSize },
      ipAddress,
    });

    return {
      items: items.map((user) => ({ ...user, roles: user.roles.map((r) => r.role) })),
      total,
      page,
      pageSize,
    };
  }

  async getUser(adminUserId: string, targetUserId: string, ipAddress: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        email: true,
        status: true,
        emailVerifiedAt: true,
        createdAt: true,
        updatedAt: true,
        profile: true,
        roles: { select: { role: true } },
        memberships: {
          include: {
            organization: { select: { id: true, name: true, slug: true, status: true } },
          },
        },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    await this.audit.log({
      adminUserId,
      action: 'VIEW_USER',
      entityType: 'USER',
      entityId: targetUserId,
      ipAddress,
    });

    return { ...user, roles: user.roles.map((r) => r.role) };
  }

  async updateUserStatus(
    adminUserId: string,
    targetUserId: string,
    status: 'ACTIVE' | 'SUSPENDED',
    ipAddress: string,
  ) {
    if (adminUserId === targetUserId) {
      throw new BadRequestException('Admins cannot change their own status');
    }

    const target = await this.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!target) throw new NotFoundException('User not found');

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: targetUserId }, data: { status } });
      if (status === 'SUSPENDED') {
        await tx.session.updateMany({
          where: { userId: targetUserId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      await tx.adminAction.create({
        data: {
          adminUserId,
          action: 'UPDATE_USER_STATUS',
          entityType: 'USER',
          entityId: targetUserId,
          metadataJson: JSON.stringify({ from: target.status, to: status }),
          ipAddress: ipAddress || null,
        },
      });
    });

    return { id: targetUserId, status };
  }

  async listAuditLogs(adminUserId: string, page: number, pageSize: number, ipAddress: string) {
    await this.audit.log({
      adminUserId,
      action: 'VIEW_AUDIT_LOGS',
      entityType: 'ADMIN_ACTION_LIST',
      metadata: { page, pageSize },
      ipAddress,
    });
    return this.audit.list(page, pageSize);
  }

  async listReports(adminUserId: string, query: ReportListQueryInput, ipAddress: string) {
    const where = query.status ? { status: query.status } : {};
    const skip = (query.page - 1) * query.pageSize;
    const [rows, total] = await Promise.all([
      this.prisma.report.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.pageSize,
        include: {
          reporter: {
            select: { id: true, email: true, profile: { select: { fullName: true } } },
          },
          reviewedBy: { select: { id: true, email: true } },
        },
      }),
      this.prisma.report.count({ where }),
    ]);

    await this.audit.log({
      adminUserId,
      action: 'VIEW_REPORT_LIST',
      entityType: 'REPORT_LIST',
      metadata: { status: query.status ?? null, page: query.page, pageSize: query.pageSize },
      ipAddress,
    });

    return {
      items: rows.map((report) => ({
        id: report.id,
        targetType: report.targetType,
        targetId: report.targetId,
        reason: report.reason,
        details: report.details,
        status: report.status,
        resolutionNote: report.resolutionNote,
        createdAt: report.createdAt,
        resolvedAt: report.resolvedAt,
        reporter: {
          id: report.reporter.id,
          email: report.reporter.email,
          fullName: report.reporter.profile?.fullName ?? report.reporter.email,
        },
        reviewedBy: report.reviewedBy
          ? { id: report.reviewedBy.id, email: report.reviewedBy.email }
          : null,
      })),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async updateReport(
    adminUserId: string,
    reportId: string,
    input: UpdateReportInput,
    ipAddress: string,
  ) {
    const existing = await this.prisma.report.findUnique({
      where: { id: reportId },
      select: { id: true, status: true },
    });
    if (!existing) throw new NotFoundException('Report not found');
    if (existing.status !== 'OPEN') throw new BadRequestException('Report is already closed');

    return this.prisma.$transaction(async (tx) => {
      const report = await tx.report.update({
        where: { id: reportId },
        data: {
          status: input.status,
          reviewedByUserId: adminUserId,
          resolutionNote: input.resolutionNote ?? null,
          resolvedAt: new Date(),
        },
        select: {
          id: true,
          targetType: true,
          targetId: true,
          reason: true,
          details: true,
          status: true,
          resolutionNote: true,
          createdAt: true,
          resolvedAt: true,
        },
      });
      await tx.adminAction.create({
        data: {
          adminUserId,
          action: 'UPDATE_REPORT',
          entityType: 'REPORT',
          entityId: reportId,
          metadataJson: JSON.stringify({ from: existing.status, to: input.status }),
          ipAddress: ipAddress || null,
        },
      });
      return report;
    });
  }

  async listModerationEvents(
    adminUserId: string,
    page: number,
    pageSize: number,
    ipAddress: string,
  ) {
    const skip = (page - 1) * pageSize;
    const [items, total] = await Promise.all([
      this.prisma.moderationEvent.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        include: {
          actor: {
            select: { id: true, email: true, profile: { select: { fullName: true } } },
          },
          message: {
            select: {
              id: true,
              conversationId: true,
              senderId: true,
              body: true,
              deletedAt: true,
              createdAt: true,
            },
          },
        },
      }),
      this.prisma.moderationEvent.count(),
    ]);

    await this.audit.log({
      adminUserId,
      action: 'VIEW_MODERATION_EVENTS',
      entityType: 'MODERATION_EVENT_LIST',
      metadata: { page, pageSize },
      ipAddress,
    });

    return { items, total, page, pageSize };
  }
}
