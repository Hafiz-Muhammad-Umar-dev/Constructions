import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@cm/database';
import type { PaginationInput } from '@cm/validation';
import { PrismaService } from '../../prisma/prisma.service';

const conversationInclude = {
  providerProfile: {
    select: {
      id: true,
      displayName: true,
      verificationStatus: true,
      organization: {
        select: {
          id: true,
          name: true,
          slug: true,
          ownerId: true,
          members: { select: { userId: true } },
        },
      },
    },
  },
  members: {
    select: {
      userId: true,
      lastReadAt: true,
      user: {
        select: {
          id: true,
          email: true,
          profile: { select: { fullName: true, avatarUrl: true } },
        },
      },
    },
  },
  messages: {
    orderBy: { createdAt: 'desc' },
    take: 1,
    select: { id: true, body: true, senderId: true, createdAt: true, deletedAt: true },
  },
} satisfies Prisma.ConversationInclude;

type ConversationRecord = Prisma.ConversationGetPayload<{ include: typeof conversationInclude }>;

@Injectable()
export class ConversationsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrCreate(userId: string, providerProfileId: string) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { id: providerProfileId },
      select: {
        id: true,
        organization: {
          select: {
            status: true,
            ownerId: true,
            members: { select: { userId: true } },
          },
        },
      },
    });
    if (!provider || provider.organization.status !== 'ACTIVE') {
      throw new NotFoundException('Builder not found');
    }
    if (
      provider.organization.ownerId === userId ||
      provider.organization.members.some((member) => member.userId === userId)
    ) {
      throw new ForbiddenException('You cannot start a conversation with your own organization');
    }

    const existing = await this.prisma.conversation.findFirst({
      where: {
        type: 'DIRECT',
        providerProfileId,
        members: { some: { userId } },
      },
      include: conversationInclude,
      orderBy: { createdAt: 'asc' },
    });
    if (existing) {
      return this.serialize(existing, userId);
    }

    const participantIds = new Set<string>([userId]);
    if (provider.organization.ownerId) participantIds.add(provider.organization.ownerId);
    for (const member of provider.organization.members) participantIds.add(member.userId);

    const created = await this.prisma.conversation.create({
      data: {
        type: 'DIRECT',
        providerProfileId,
        members: { create: [...participantIds].map((memberId) => ({ userId: memberId })) },
      },
      include: conversationInclude,
    });
    return this.serialize(created, userId);
  }

  async list(userId: string, query: PaginationInput) {
    const where: Prisma.ConversationWhereInput = { members: { some: { userId } } };
    const skip = (query.page - 1) * query.pageSize;

    const [rows, total] = await Promise.all([
      this.prisma.conversation.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: query.pageSize,
        include: conversationInclude,
      }),
      this.prisma.conversation.count({ where }),
    ]);

    const items = await Promise.all(rows.map((row) => this.serialize(row, userId)));
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async getForMember(userId: string, conversationId: string) {
    await this.assertMembership(conversationId, userId);
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: conversationInclude,
    });
    if (!conversation) throw new NotFoundException('Conversation not found');
    return this.serialize(conversation, userId);
  }

  async markRead(userId: string, conversationId: string) {
    await this.assertMembership(conversationId, userId);
    const lastReadAt = new Date();
    await this.prisma.conversationMember.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { lastReadAt },
    });
    return { conversationId, lastReadAt };
  }

  async assertMembership(conversationId: string, userId: string) {
    const membership = await this.prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
      select: { id: true, lastReadAt: true },
    });
    if (!membership) {
      const conversation = await this.prisma.conversation.findUnique({
        where: { id: conversationId },
        select: { id: true },
      });
      if (!conversation) throw new NotFoundException('Conversation not found');
      throw new ForbiddenException('You are not a member of this conversation');
    }
    return membership;
  }

  private async serialize(conversation: ConversationRecord, userId: string) {
    const membership = conversation.members.find((member) => member.userId === userId);
    const lastReadAt = membership?.lastReadAt ?? null;
    const unreadCount = await this.prisma.message.count({
      where: {
        conversationId: conversation.id,
        senderId: { not: userId },
        deletedAt: null,
        ...(lastReadAt ? { createdAt: { gt: lastReadAt } } : {}),
      },
    });

    const provider = conversation.providerProfile;
    const providerOrganization = provider?.organization ?? null;
    const isProviderMember =
      providerOrganization !== null &&
      (providerOrganization.ownerId === userId ||
        providerOrganization.members.some((member) => member.userId === userId));

    const memberName = (member: ConversationRecord['members'][number]) =>
      member.user.profile?.fullName ?? member.user.email;

    const others = conversation.members.filter((member) => member.userId !== userId);
    const customerMembers = others.filter(
      (member) =>
        !providerOrganization ||
        (providerOrganization.ownerId !== member.userId &&
          !providerOrganization.members.some((orgMember) => orgMember.userId === member.userId)),
    );

    let displayTitle: string;
    let displaySubtitle: string | null = null;
    if (isProviderMember) {
      displayTitle =
        customerMembers.length > 0 ? customerMembers.map(memberName).join(', ') : 'Customer';
    } else {
      displayTitle =
        provider?.displayName ??
        (others.length > 0 ? others.map(memberName).join(', ') : 'Conversation');
      displaySubtitle = providerOrganization?.name ?? null;
    }

    const lastMessageRow = conversation.messages[0];
    const lastMessage = lastMessageRow
      ? {
          id: lastMessageRow.id,
          senderId: lastMessageRow.senderId,
          body: lastMessageRow.deletedAt ? null : lastMessageRow.body,
          createdAt: lastMessageRow.createdAt,
          deleted: lastMessageRow.deletedAt !== null,
        }
      : null;

    return {
      id: conversation.id,
      type: conversation.type,
      providerProfileId: conversation.providerProfileId,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
      displayTitle,
      displaySubtitle,
      provider: provider
        ? {
            id: provider.id,
            displayName: provider.displayName,
            verificationStatus: provider.verificationStatus,
            organization: providerOrganization
              ? {
                  id: providerOrganization.id,
                  name: providerOrganization.name,
                  slug: providerOrganization.slug,
                }
              : null,
          }
        : null,
      members: conversation.members.map((member) => ({
        userId: member.userId,
        fullName: memberName(member),
        avatarUrl: member.user.profile?.avatarUrl ?? null,
      })),
      lastReadAt,
      unreadCount,
      lastMessage,
    };
  }
}
