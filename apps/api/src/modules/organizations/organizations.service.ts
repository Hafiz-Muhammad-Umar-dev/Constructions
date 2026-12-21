import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { OrganizationMemberRole } from '@cm/shared';
import type {
  AddOrganizationMemberInput,
  CreateOrganizationInput,
  UpdateOrganizationInput,
} from '@cm/validation';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: AuthenticatedUser, input: CreateOrganizationInput) {
    let slug = input.slug ?? slugify(input.name);
    if (!slug) slug = `org-${randomBytes(3).toString('hex')}`;

    const existing = await this.prisma.organization.findUnique({ where: { slug } });
    if (existing) {
      if (input.slug) throw new ConflictException('That organization slug is already taken');
      slug = `${slug}-${randomBytes(2).toString('hex')}`;
    }

    const isBuilder = user.roles.includes('BUILDER');

    return this.prisma.organization.create({
      data: {
        name: input.name,
        slug,
        description: input.description ?? null,
        ownerId: user.userId,
        members: {
          create: [{ userId: user.userId, role: 'OWNER' }],
        },
        ...(isBuilder ? { providerProfile: { create: { displayName: input.name } } } : {}),
      },
      include: { members: true, providerProfile: true },
    });
  }

  async listForUser(userId: string) {
    return this.prisma.organization.findMany({
      where: { members: { some: { userId } } },
      include: {
        members: { include: { user: { select: { id: true, email: true } } } },
        providerProfile: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getOne(userId: string, organizationId: string) {
    const membership = await this.getMembershipOrThrow(organizationId, userId);
    const organization = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                profile: { select: { fullName: true, phone: true } },
              },
            },
          },
        },
        providerProfile: true,
        projects: { select: { id: true, title: true, status: true } },
      },
    });
    if (!organization) throw new NotFoundException('Organization not found');
    return { ...organization, myRole: membership.role };
  }

  async update(userId: string, organizationId: string, input: UpdateOrganizationInput) {
    await this.requireRole(organizationId, userId, ['OWNER', 'ADMIN']);

    const data: { name?: string; description?: string | null } = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.description !== undefined) data.description = input.description;

    return this.prisma.organization.update({
      where: { id: organizationId },
      data,
      include: { providerProfile: true },
    });
  }

  async addMember(
    user: AuthenticatedUser,
    organizationId: string,
    input: AddOrganizationMemberInput,
  ) {
    const actorMembership = await this.requireRole(organizationId, user.userId, ['OWNER', 'ADMIN']);

    if (input.role === 'ADMIN' && actorMembership.role !== 'OWNER') {
      throw new ForbiddenException('Only organization owners can grant the admin role');
    }

    const targetUser = await this.prisma.user.findUnique({ where: { id: input.userId } });
    if (!targetUser) throw new NotFoundException('User not found');

    return this.prisma.organizationMember.upsert({
      where: { organizationId_userId: { organizationId, userId: input.userId } },
      update: { role: input.role },
      create: { organizationId, userId: input.userId, role: input.role },
    });
  }

  async removeMember(userId: string, organizationId: string, targetUserId: string) {
    const actorMembership = await this.requireRole(organizationId, userId, ['OWNER', 'ADMIN']);

    const targetMembership = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId, userId: targetUserId } },
    });
    if (!targetMembership) throw new NotFoundException('Member not found');

    if (targetMembership.role === 'OWNER') {
      throw new BadRequestException('The organization owner cannot be removed');
    }
    if (actorMembership.role === 'ADMIN' && targetMembership.role === 'ADMIN') {
      throw new ForbiddenException('Admins cannot remove other admins');
    }

    await this.prisma.organizationMember.delete({ where: { id: targetMembership.id } });
    return { message: 'Member removed' };
  }

  async assertOrganizationRole(
    organizationId: string,
    userId: string,
    allowed: OrganizationMemberRole[],
  ) {
    return this.requireRole(organizationId, userId, allowed);
  }

  private async requireRole(
    organizationId: string,
    userId: string,
    allowed: OrganizationMemberRole[],
  ) {
    const membership = await this.getMembershipOrThrow(organizationId, userId);
    if (!allowed.includes(membership.role as OrganizationMemberRole)) {
      throw new ForbiddenException('You do not have permission to perform this action');
    }
    return membership;
  }

  private async getMembershipOrThrow(organizationId: string, userId: string) {
    const membership = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId, userId } },
    });
    if (!membership) {
      throw new ForbiddenException('You are not a member of this organization');
    }
    return membership;
  }
}
