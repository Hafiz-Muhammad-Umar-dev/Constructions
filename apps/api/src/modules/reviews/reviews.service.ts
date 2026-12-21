import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@cm/database';
import type { CreateReviewInput, ReviewListQueryInput, UpdateReviewInput } from '@cm/validation';
import { PrismaService } from '../../prisma/prisma.service';
import { buildRatingSummary } from '../../common/utils/rating';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';

const reviewAuthorInclude = {
  author: {
    select: { id: true, profile: { select: { fullName: true, avatarUrl: true } } },
  },
} satisfies Prisma.ReviewInclude;

type ReviewWithAuthor = Prisma.ReviewGetPayload<{ include: typeof reviewAuthorInclude }>;

function serializeReview(review: {
  id: string;
  authorUserId: string;
  providerProfileId: string;
  meetingId: string | null;
  rating: number;
  comment: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  author?: ReviewWithAuthor['author'] | null;
}) {
  return {
    id: review.id,
    authorUserId: review.authorUserId,
    providerProfileId: review.providerProfileId,
    meetingId: review.meetingId,
    rating: review.rating,
    comment: review.comment,
    status: review.status,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
    ...(review.author
      ? {
          author: {
            id: review.author.id,
            fullName: review.author.profile?.fullName ?? 'Customer',
            avatarUrl: review.author.profile?.avatarUrl ?? null,
          },
        }
      : {}),
  };
}

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForProvider(providerProfileId: string, query: ReviewListQueryInput) {
    await this.assertActiveProvider(providerProfileId);

    const where: Prisma.ReviewWhereInput = {
      providerProfileId,
      status: 'PUBLISHED',
    };
    const skip = (query.page - 1) * query.pageSize;

    const [rows, total, groups] = await Promise.all([
      this.prisma.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.pageSize,
        include: reviewAuthorInclude,
      }),
      this.prisma.review.count({ where }),
      this.prisma.review.groupBy({
        by: ['rating'],
        where,
        _count: { rating: true },
      }),
    ]);

    const summary = buildRatingSummary(
      groups.map((group) => ({ rating: group.rating, count: group._count.rating })),
    );

    return {
      items: rows.map((review) => serializeReview(review)),
      total,
      page: query.page,
      pageSize: query.pageSize,
      summary,
    };
  }

  async create(user: AuthenticatedUser, providerProfileId: string, input: CreateReviewInput) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { id: providerProfileId },
      select: {
        id: true,
        organizationId: true,
        organization: {
          select: {
            status: true,
            ownerId: true,
            members: { where: { userId: user.userId }, select: { id: true } },
          },
        },
      },
    });
    if (!provider || provider.organization.status !== 'ACTIVE') {
      throw new NotFoundException('Builder not found');
    }
    if (provider.organization.ownerId === user.userId || provider.organization.members.length > 0) {
      throw new ForbiddenException('You cannot review your own organization');
    }

    if (input.meetingId) {
      const meeting = await this.prisma.meeting.findUnique({
        where: { id: input.meetingId },
        select: { customerUserId: true, providerProfileId: true, status: true },
      });
      if (!meeting) throw new NotFoundException('Meeting not found');
      if (meeting.customerUserId !== user.userId) {
        throw new ForbiddenException('You can only review meetings you attended');
      }
      if (meeting.providerProfileId !== providerProfileId) {
        throw new BadRequestException('Meeting does not belong to this builder');
      }
      if (meeting.status !== 'COMPLETED') {
        throw new BadRequestException('Only completed meetings can be reviewed');
      }
    }

    try {
      const review = await this.prisma.review.create({
        data: {
          authorUserId: user.userId,
          providerProfileId,
          meetingId: input.meetingId ?? null,
          rating: input.rating,
          comment: input.comment ?? null,
          status: 'PUBLISHED',
        },
        include: reviewAuthorInclude,
      });
      return serializeReview(review);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('You have already reviewed this builder');
      }
      throw error;
    }
  }

  async update(userId: string, reviewId: string, input: UpdateReviewInput) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
      select: { id: true, authorUserId: true },
    });
    if (!review) throw new NotFoundException('Review not found');
    if (review.authorUserId !== userId) {
      throw new ForbiddenException('You can only edit your own review');
    }

    const data: Prisma.ReviewUpdateInput = {};
    if (input.rating !== undefined) data.rating = input.rating;
    if (input.comment !== undefined) data.comment = input.comment;

    const updated = await this.prisma.review.update({
      where: { id: review.id },
      data,
      include: reviewAuthorInclude,
    });
    return serializeReview(updated);
  }

  async remove(user: AuthenticatedUser, reviewId: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
      select: { id: true, authorUserId: true },
    });
    if (!review) throw new NotFoundException('Review not found');
    if (review.authorUserId !== user.userId && !user.roles.includes('ADMIN')) {
      throw new ForbiddenException('You can only delete your own review');
    }

    await this.prisma.review.delete({ where: { id: review.id } });
    return { message: 'Review deleted' };
  }

  async listMine(userId: string) {
    const reviews = await this.prisma.review.findMany({
      where: { authorUserId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        providerProfile: {
          select: {
            id: true,
            displayName: true,
            organization: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });
    return reviews.map((review) => ({
      ...serializeReview(review),
      providerProfile: review.providerProfile,
    }));
  }

  private async assertActiveProvider(providerProfileId: string): Promise<void> {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { id: providerProfileId },
      select: { id: true, organization: { select: { status: true } } },
    });
    if (!provider || provider.organization.status !== 'ACTIVE') {
      throw new NotFoundException('Builder not found');
    }
  }
}
