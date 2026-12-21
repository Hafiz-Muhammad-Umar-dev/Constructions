import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@cm/database';
import { MESSAGE_ATTACHMENT_MAX_BYTES, screenMessageBody } from '@cm/shared';
import type { EditMessageInput, MessageListQueryInput, SendMessageInput } from '@cm/validation';
import { STORAGE_PROVIDER } from '../../adapters/tokens';
import type { StorageProvider } from '../../adapters/storage/storage-provider.interface';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { ConversationsService } from './conversations.service';

const messageInclude = {
  sender: {
    select: {
      id: true,
      email: true,
      profile: { select: { fullName: true, avatarUrl: true } },
    },
  },
  attachments: {
    select: { id: true, fileName: true, mimeType: true, sizeBytes: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.MessageInclude;

type MessageRecord = Prisma.MessageGetPayload<{ include: typeof messageInclude }>;

@Injectable()
export class MessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly conversationsService: ConversationsService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  async list(userId: string, conversationId: string, query: MessageListQueryInput) {
    await this.conversationsService.assertMembership(conversationId, userId);

    const cursor = query.before
      ? await this.prisma.message.findFirst({
          where: { id: query.before, conversationId },
          select: { createdAt: true },
        })
      : null;
    if (query.before && !cursor) {
      throw new BadRequestException('Invalid message cursor');
    }

    const rows = await this.prisma.message.findMany({
      where: {
        conversationId,
        ...(cursor ? { createdAt: { lt: cursor.createdAt } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: query.limit + 1,
      include: messageInclude,
    });

    const hasMore = rows.length > query.limit;
    const items = rows
      .slice(0, query.limit)
      .reverse()
      .map((row) => this.serialize(row));
    return { items, hasMore };
  }

  async send(user: AuthenticatedUser, conversationId: string, input: SendMessageInput) {
    await this.conversationsService.assertMembership(conversationId, user.userId);

    const storedAttachments = await Promise.all(
      input.attachments.map(async (attachment) => {
        const buffer = Buffer.from(attachment.dataBase64, 'base64');
        if (buffer.byteLength === 0) {
          throw new BadRequestException('Attachment is empty');
        }
        if (buffer.byteLength > MESSAGE_ATTACHMENT_MAX_BYTES) {
          throw new BadRequestException('Attachment exceeds the 5 MB limit');
        }
        const safeName = attachment.fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
        const stored = await this.storage.putObject({
          key: `messages/${conversationId}/${randomUUID()}-${safeName}`,
          body: buffer,
          contentType: attachment.mimeType,
        });
        return {
          storageKey: stored.key,
          fileName: attachment.fileName,
          mimeType: attachment.mimeType,
          sizeBytes: stored.sizeBytes,
        };
      }),
    );

    const message = await this.prisma.message.create({
      data: {
        conversationId,
        senderId: user.userId,
        body: input.body,
        ...(storedAttachments.length > 0 ? { attachments: { create: storedAttachments } } : {}),
      },
      include: messageInclude,
    });

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    const matches = await this.recordModerationEvents(
      conversationId,
      message.id,
      user.userId,
      input.body,
    );

    return { ...this.serialize(message), moderationFlagged: matches.length > 0 };
  }

  async edit(userId: string, messageId: string, input: EditMessageInput) {
    const existing = await this.prisma.message.findUnique({
      where: { id: messageId },
      select: { id: true, conversationId: true, senderId: true, deletedAt: true },
    });
    if (!existing) throw new NotFoundException('Message not found');
    if (existing.senderId !== userId) {
      throw new ForbiddenException('You can only edit your own messages');
    }
    if (existing.deletedAt) {
      throw new BadRequestException('Deleted messages cannot be edited');
    }

    const updated = await this.prisma.message.update({
      where: { id: messageId },
      data: { body: input.body, editedAt: new Date() },
      include: messageInclude,
    });

    const matches = await this.recordModerationEvents(
      existing.conversationId,
      existing.id,
      userId,
      input.body,
    );

    return { ...this.serialize(updated), moderationFlagged: matches.length > 0 };
  }

  async remove(user: AuthenticatedUser, messageId: string) {
    const existing = await this.prisma.message.findUnique({
      where: { id: messageId },
      select: { id: true, senderId: true, deletedAt: true },
    });
    if (!existing) throw new NotFoundException('Message not found');
    if (existing.senderId !== user.userId && !user.roles.includes('ADMIN')) {
      throw new ForbiddenException('You can only delete your own messages');
    }
    if (!existing.deletedAt) {
      await this.prisma.message.update({
        where: { id: messageId },
        data: { deletedAt: new Date() },
      });
    }
    return { message: 'Message deleted' };
  }

  private async recordModerationEvents(
    conversationId: string,
    messageId: string,
    actorId: string,
    body: string,
  ) {
    const matches = screenMessageBody(body);
    if (matches.length === 0) return matches;
    await this.prisma.moderationEvent.createMany({
      data: matches.map((match) => ({
        conversationId,
        messageId,
        actorId,
        eventType: match.eventType,
        severity: match.severity,
        matchedPattern: match.label,
        metadataJson: JSON.stringify({ matchedText: match.matchedText }),
      })),
    });
    return matches;
  }

  private serialize(message: MessageRecord) {
    return {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      body: message.deletedAt ? null : message.body,
      createdAt: message.createdAt,
      editedAt: message.editedAt,
      deletedAt: message.deletedAt,
      deleted: message.deletedAt !== null,
      sender: {
        id: message.sender.id,
        fullName: message.sender.profile?.fullName ?? message.sender.email,
        avatarUrl: message.sender.profile?.avatarUrl ?? null,
      },
      attachments: message.attachments.map((attachment) => ({
        id: attachment.id,
        fileName: attachment.fileName,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.sizeBytes,
        createdAt: attachment.createdAt,
      })),
    };
  }
}
