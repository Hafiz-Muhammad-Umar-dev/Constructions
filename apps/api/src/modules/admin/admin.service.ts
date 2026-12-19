import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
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
}
