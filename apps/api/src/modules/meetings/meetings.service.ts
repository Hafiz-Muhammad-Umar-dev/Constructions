import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@cm/database';
import {
  DEFAULT_TIMEZONE,
  InvalidMeetingTransitionError,
  assertMeetingTransition,
  isMeetingStatus,
  type MeetingStatus,
} from '@cm/shared';
import type {
  AddMeetingSlotsInput,
  ConfirmMeetingInput,
  CreateMeetingInput,
  MeetingListQueryInput,
} from '@cm/validation';
import { VIDEO_PROVIDER } from '../../adapters/tokens';
import type { VideoProvider } from '../../adapters/video/video-provider.interface';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { ConversationsService } from '../messaging/conversations.service';

const meetingInclude = {
  customer: {
    select: {
      id: true,
      email: true,
      profile: { select: { fullName: true, avatarUrl: true } },
    },
  },
  providerProfile: {
    select: {
      id: true,
      displayName: true,
      verificationStatus: true,
      organization: { select: { id: true, name: true, slug: true } },
    },
  },
  participants: {
    orderBy: { createdAt: 'asc' },
    select: {
      userId: true,
      role: true,
      joinedAt: true,
      leftAt: true,
      user: {
        select: {
          id: true,
          email: true,
          profile: { select: { fullName: true, avatarUrl: true } },
        },
      },
    },
  },
  slots: {
    orderBy: { startAt: 'asc' },
    select: { id: true, startAt: true, endAt: true, status: true },
  },
  events: {
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      fromStatus: true,
      toStatus: true,
      actorId: true,
      reason: true,
      metadataJson: true,
      createdAt: true,
      actor: { select: { id: true, email: true, profile: { select: { fullName: true } } } },
    },
  },
} satisfies Prisma.MeetingInclude;

type MeetingRecord = Prisma.MeetingGetPayload<{ include: typeof meetingInclude }>;

@Injectable()
export class MeetingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly conversationsService: ConversationsService,
    @Inject(VIDEO_PROVIDER) private readonly video: VideoProvider,
  ) {}

  async create(user: AuthenticatedUser, input: CreateMeetingInput) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { id: input.providerProfileId },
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
      provider.organization.ownerId === user.userId ||
      provider.organization.members.some((member) => member.userId === user.userId)
    ) {
      throw new ForbiddenException('You cannot request a meeting with your own organization');
    }

    const conversation = await this.conversationsService.getOrCreate(user.userId, provider.id);

    const providerParticipantIds = new Set<string>();
    if (provider.organization.ownerId) providerParticipantIds.add(provider.organization.ownerId);
    for (const member of provider.organization.members) providerParticipantIds.add(member.userId);
    providerParticipantIds.delete(user.userId);

    const meeting = await this.prisma.meeting.create({
      data: {
        title: input.title ?? null,
        status: 'REQUESTED',
        customerUserId: user.userId,
        providerProfileId: provider.id,
        conversationId: conversation.id,
        scheduledStartAt: input.scheduledStartAt ?? null,
        scheduledEndAt: input.scheduledEndAt ?? null,
        timezone: DEFAULT_TIMEZONE,
        participants: {
          create: [
            { userId: user.userId, role: 'CUSTOMER' },
            ...[...providerParticipantIds].map((userId) => ({ userId, role: 'PROVIDER' })),
          ],
        },
        ...(input.slots && input.slots.length > 0
          ? {
              slots: {
                create: input.slots.map((slot) => ({
                  startAt: slot.startAt,
                  endAt: slot.endAt,
                  status: 'PROPOSED',
                })),
              },
            }
          : {}),
        events: {
          create: [{ fromStatus: null, toStatus: 'REQUESTED', actorId: user.userId, reason: null }],
        },
      },
      include: meetingInclude,
    });
    return this.serialize(meeting, user.userId);
  }

  async list(userId: string, query: MeetingListQueryInput) {
    const where: Prisma.MeetingWhereInput = {
      participants: { some: { userId } },
      ...(query.status ? { status: query.status } : {}),
    };
    const skip = (query.page - 1) * query.pageSize;
    const [rows, total] = await Promise.all([
      this.prisma.meeting.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: query.pageSize,
        include: meetingInclude,
      }),
      this.prisma.meeting.count({ where }),
    ]);

    return {
      items: rows.map((row) => this.serialize(row, userId)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async getForParticipant(userId: string, meetingId: string) {
    const meeting = await this.findMeeting(meetingId);
    this.requireParticipant(meeting, userId);
    return this.serialize(meeting, userId);
  }

  async addSlots(userId: string, meetingId: string, input: AddMeetingSlotsInput) {
    const meeting = await this.findMeeting(meetingId);
    this.requireParticipant(meeting, userId);
    if (meeting.status !== 'REQUESTED' && meeting.status !== 'ACCEPTED') {
      throw new BadRequestException('Slots can only be proposed before confirmation');
    }
    if (meeting.slots.length + input.slots.length > 10) {
      throw new BadRequestException('A meeting can have at most 10 proposed slots');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.meetingSlot.createMany({
        data: input.slots.map((slot) => ({
          meetingId: meeting.id,
          startAt: slot.startAt,
          endAt: slot.endAt,
          status: 'PROPOSED',
        })),
      });
      await tx.meetingEvent.create({
        data: {
          meetingId: meeting.id,
          fromStatus: meeting.status,
          toStatus: null,
          actorId: userId,
          reason: 'SLOTS_ADDED',
          metadataJson: JSON.stringify({ count: input.slots.length }),
        },
      });
      await this.notifyParticipants(
        tx,
        meeting,
        userId,
        'New meeting slots proposed',
        'New slots were proposed for your meeting',
        { meetingId: meeting.id, status: meeting.status },
      );
    });

    return this.getForParticipant(userId, meetingId);
  }

  async accept(userId: string, meetingId: string) {
    const meeting = await this.findMeeting(meetingId);
    this.requireProviderParticipant(meeting, userId);
    await this.transitionStatus(meeting, 'ACCEPTED', userId, 'ACCEPTED');
    return this.getForParticipant(userId, meetingId);
  }

  async reject(userId: string, meetingId: string, reason?: string | null) {
    const meeting = await this.findMeeting(meetingId);
    this.requireProviderParticipant(meeting, userId);
    await this.transitionStatus(meeting, 'REJECTED', userId, reason ?? null);
    return this.getForParticipant(userId, meetingId);
  }

  async confirm(userId: string, meetingId: string, input: ConfirmMeetingInput) {
    const meeting = await this.findMeeting(meetingId);
    this.requireProviderParticipant(meeting, userId);

    let scheduledStartAt = meeting.scheduledStartAt;
    let scheduledEndAt = meeting.scheduledEndAt;
    let selectedSlotId: string | null = null;
    let declineSlots = false;

    if (input.slotId) {
      const slot = meeting.slots.find((item) => item.id === input.slotId);
      if (!slot) throw new NotFoundException('Slot not found');
      if (slot.status !== 'PROPOSED') {
        throw new BadRequestException('Slot is no longer available');
      }
      scheduledStartAt = slot.startAt;
      scheduledEndAt = slot.endAt;
      selectedSlotId = slot.id;
      declineSlots = true;
    } else if (input.scheduledStartAt && input.scheduledEndAt) {
      scheduledStartAt = input.scheduledStartAt;
      scheduledEndAt = input.scheduledEndAt;
      declineSlots = meeting.slots.some((slot) => slot.status === 'PROPOSED');
    } else if (!scheduledStartAt || !scheduledEndAt) {
      if (meeting.slots.some((slot) => slot.status === 'PROPOSED')) {
        throw new BadRequestException('Select a proposed slot to confirm the meeting');
      }
      throw new BadRequestException('A scheduled time is required to confirm the meeting');
    }

    const from = this.requireStatus(meeting.status);
    this.assertTransition(from, 'CONFIRMED');

    const room = meeting.videoRoomId
      ? null
      : await this.video.createRoom({ meetingId: meeting.id });
    const videoRoomId = meeting.videoRoomId ?? room?.roomId ?? null;

    await this.prisma.$transaction(async (tx) => {
      await tx.meeting.update({
        where: { id: meeting.id },
        data: {
          status: 'CONFIRMED',
          scheduledStartAt,
          scheduledEndAt,
          ...(videoRoomId ? { videoRoomId } : {}),
        },
      });
      if (selectedSlotId) {
        await tx.meetingSlot.update({
          where: { id: selectedSlotId },
          data: { status: 'CONFIRMED' },
        });
        await tx.meetingSlot.updateMany({
          where: { meetingId: meeting.id, id: { not: selectedSlotId }, status: 'PROPOSED' },
          data: { status: 'DECLINED' },
        });
      } else if (declineSlots) {
        await tx.meetingSlot.updateMany({
          where: { meetingId: meeting.id, status: 'PROPOSED' },
          data: { status: 'DECLINED' },
        });
      }
      await tx.meetingEvent.create({
        data: {
          meetingId: meeting.id,
          fromStatus: from,
          toStatus: 'CONFIRMED',
          actorId: userId,
          reason: selectedSlotId ? 'SLOT_CONFIRMED' : null,
          metadataJson: JSON.stringify({ slotId: selectedSlotId, roomId: videoRoomId }),
        },
      });
      await this.notifyParticipants(
        tx,
        meeting,
        userId,
        'Meeting confirmed',
        'Your meeting has been confirmed',
        { meetingId: meeting.id, status: 'CONFIRMED' },
      );
    });

    return this.getForParticipant(userId, meetingId);
  }

  async cancel(userId: string, meetingId: string, reason?: string | null) {
    const meeting = await this.findMeeting(meetingId);
    this.requireParticipant(meeting, userId);
    await this.transitionStatus(meeting, 'CANCELLED', userId, reason ?? null);
    if (meeting.videoRoomId) await this.endRoomSafely(meeting.videoRoomId);
    return this.getForParticipant(userId, meetingId);
  }

  async join(userId: string, meetingId: string) {
    const meeting = await this.findMeeting(meetingId);
    this.requireParticipant(meeting, userId);
    const from = this.requireStatus(meeting.status);
    if (from !== 'CONFIRMED' && from !== 'LIVE') {
      throw new BadRequestException('Meeting is not open to join');
    }
    if (from === 'CONFIRMED') {
      await this.transitionStatus(meeting, 'LIVE', userId, 'JOINED');
    }

    let roomId = meeting.videoRoomId;
    if (!roomId) {
      const room = await this.video.createRoom({ meetingId: meeting.id });
      roomId = room.roomId;
      await this.prisma.meeting.update({
        where: { id: meeting.id },
        data: { videoRoomId: roomId },
      });
    }
    const joinUrl = await this.video.getJoinUrl(roomId, userId);
    await this.prisma.meetingParticipant.updateMany({
      where: { meetingId: meeting.id, userId, joinedAt: null },
      data: { joinedAt: new Date() },
    });

    const refreshed = await this.findMeeting(meetingId);
    return { meeting: this.serialize(refreshed, userId), joinUrl, roomId };
  }

  async complete(userId: string, meetingId: string) {
    const meeting = await this.findMeeting(meetingId);
    this.requireProviderParticipant(meeting, userId);
    await this.transitionStatus(meeting, 'COMPLETED', userId, 'COMPLETED');
    if (meeting.videoRoomId) await this.endRoomSafely(meeting.videoRoomId);
    await this.prisma.meetingParticipant.updateMany({
      where: { meetingId: meeting.id, leftAt: null },
      data: { leftAt: new Date() },
    });
    return this.getForParticipant(userId, meetingId);
  }

  async markNoShow(userId: string, meetingId: string, reason?: string | null) {
    const meeting = await this.findMeeting(meetingId);
    this.requireProviderParticipant(meeting, userId);
    await this.transitionStatus(meeting, 'NO_SHOW', userId, reason ?? null);
    if (meeting.videoRoomId) await this.endRoomSafely(meeting.videoRoomId);
    return this.getForParticipant(userId, meetingId);
  }

  private async findMeeting(meetingId: string): Promise<MeetingRecord> {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id: meetingId },
      include: meetingInclude,
    });
    if (!meeting) throw new NotFoundException('Meeting not found');
    return meeting;
  }

  private requireParticipant(meeting: MeetingRecord, userId: string) {
    const participant = meeting.participants.find((item) => item.userId === userId);
    if (!participant) {
      throw new ForbiddenException('You are not a participant in this meeting');
    }
    return participant;
  }

  private requireProviderParticipant(meeting: MeetingRecord, userId: string) {
    const participant = this.requireParticipant(meeting, userId);
    if (participant.role !== 'PROVIDER') {
      throw new ForbiddenException('Only the builder can perform this action');
    }
    return participant;
  }

  private requireStatus(status: string): MeetingStatus {
    if (!isMeetingStatus(status)) {
      throw new BadRequestException('Invalid meeting status');
    }
    return status;
  }

  private assertTransition(from: MeetingStatus, to: MeetingStatus): void {
    try {
      assertMeetingTransition(from, to);
    } catch (error) {
      if (error instanceof InvalidMeetingTransitionError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  private async transitionStatus(
    meeting: MeetingRecord,
    to: MeetingStatus,
    actorId: string,
    reason: string | null,
  ): Promise<void> {
    const from = this.requireStatus(meeting.status);
    this.assertTransition(from, to);

    await this.prisma.$transaction(async (tx) => {
      await tx.meeting.update({
        where: { id: meeting.id },
        data: { status: to },
      });
      await tx.meetingEvent.create({
        data: {
          meetingId: meeting.id,
          fromStatus: from,
          toStatus: to,
          actorId,
          reason,
        },
      });
      await this.notifyParticipants(
        tx,
        meeting,
        actorId,
        `Meeting ${to.toLowerCase()}`,
        `Meeting status changed to ${to}`,
        { meetingId: meeting.id, status: to },
      );
    });
  }

  private async notifyParticipants(
    tx: Prisma.TransactionClient,
    meeting: MeetingRecord,
    actorId: string,
    title: string,
    body: string,
    data: Record<string, unknown>,
  ): Promise<void> {
    const recipients = meeting.participants
      .filter((participant) => participant.userId !== actorId)
      .map((participant) => participant.userId);
    if (recipients.length === 0) return;
    await tx.notification.createMany({
      data: recipients.map((userId) => ({
        userId,
        type: 'MEETING_STATUS',
        title,
        body,
        dataJson: JSON.stringify(data),
      })),
    });
  }

  private async endRoomSafely(roomId: string): Promise<void> {
    try {
      await this.video.endRoom(roomId);
    } catch {
      /* cleanup failures should not block meeting transitions */
    }
  }

  private serialize(meeting: MeetingRecord, userId: string) {
    const customer = meeting.customer;
    const provider = meeting.providerProfile;
    return {
      id: meeting.id,
      title: meeting.title,
      status: meeting.status,
      customerUserId: meeting.customerUserId,
      providerProfileId: meeting.providerProfileId,
      conversationId: meeting.conversationId,
      scheduledStartAt: meeting.scheduledStartAt,
      scheduledEndAt: meeting.scheduledEndAt,
      timezone: meeting.timezone,
      createdAt: meeting.createdAt,
      updatedAt: meeting.updatedAt,
      myRole: meeting.participants.find((item) => item.userId === userId)?.role ?? null,
      customer: {
        id: customer.id,
        email: customer.email,
        fullName: customer.profile?.fullName ?? customer.email,
        avatarUrl: customer.profile?.avatarUrl ?? null,
      },
      provider: {
        id: provider.id,
        displayName: provider.displayName,
        verificationStatus: provider.verificationStatus,
        organization: {
          id: provider.organization.id,
          name: provider.organization.name,
          slug: provider.organization.slug,
        },
      },
      participants: meeting.participants.map((participant) => ({
        userId: participant.userId,
        role: participant.role,
        fullName: participant.user.profile?.fullName ?? participant.user.email,
        email: participant.user.email,
        joinedAt: participant.joinedAt,
        leftAt: participant.leftAt,
      })),
      slots: meeting.slots.map((slot) => ({
        id: slot.id,
        startAt: slot.startAt,
        endAt: slot.endAt,
        status: slot.status,
      })),
      events: meeting.events.map((event) => ({
        id: event.id,
        fromStatus: event.fromStatus,
        toStatus: event.toStatus,
        actorId: event.actorId,
        actorName: event.actor ? (event.actor.profile?.fullName ?? event.actor.email) : null,
        reason: event.reason,
        metadataJson: event.metadataJson,
        createdAt: event.createdAt,
      })),
      canJoin: meeting.status === 'CONFIRMED' || meeting.status === 'LIVE',
      hasRoom: Boolean(meeting.videoRoomId),
    };
  }
}
