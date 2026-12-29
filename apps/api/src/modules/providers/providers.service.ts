import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@cm/database';
import { roundRatingAverage } from '@cm/shared';
import type { ProviderSearchInput, UpdateProviderProfileInput } from '@cm/validation';
import { PrismaService } from '../../prisma/prisma.service';
import { OrganizationsService } from '../organizations/organizations.service';
import { buildRatingSummary } from '../../common/utils/rating';

const EMPTY_RATING = { average: null as number | null, count: 0 };

const publicProviderInclude = {
  organization: { select: { id: true, name: true, slug: true, status: true } },
  location: {
    select: {
      id: true,
      slug: true,
      country: true,
      province: true,
      city: true,
      area: true,
      latitude: true,
      longitude: true,
    },
  },
  specialties: {
    select: { specialty: { select: { id: true, name: true, slug: true } } },
  },
  _count: {
    select: {
      projects: { where: { status: 'PUBLISHED' } },
      reviews: { where: { status: 'PUBLISHED' } },
    },
  },
  projects: {
    where: { status: 'PUBLISHED' },
    select: { title: true, completedAt: true },
  },
} satisfies Prisma.ProviderProfileInclude;

type ProviderRecord = Prisma.ProviderProfileGetPayload<{ include: typeof publicProviderInclude }>;

function completedProjectsCount(projects: { completedAt: Date | null }[]): number {
  return projects.filter((project) => project.completedAt !== null).length;
}

@Injectable()
export class ProvidersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationsService: OrganizationsService,
  ) {}

  async search(input: ProviderSearchInput) {
    const where: Prisma.ProviderProfileWhereInput = {
      organization: { status: 'ACTIVE' },
      ...(input.verifiedOnly ? { verificationStatus: 'VERIFIED' } : {}),
      ...(input.specialty
        ? { specialties: { some: { specialty: { slug: input.specialty } } } }
        : {}),
      ...(input.city || input.area
        ? {
            location: {
              ...(input.city ? { city: input.city } : {}),
              ...(input.area ? { area: input.area } : {}),
            },
          }
        : {}),
    };

    const providers = await this.prisma.providerProfile.findMany({
      where,
      include: publicProviderInclude,
    });

    const searched = input.q
      ? providers.filter((provider) => this.matchesQuery(provider, input.q as string))
      : providers;
    const sorted = this.sortProviders(searched, input.sort);

    const skip = (input.page - 1) * input.pageSize;
    const pageRecords = sorted.slice(skip, skip + input.pageSize);
    const ratings = await this.getRatingSummaries(pageRecords.map((provider) => provider.id));

    return {
      items: pageRecords.map((provider) =>
        this.serializeProvider(provider, ratings.get(provider.id) ?? EMPTY_RATING),
      ),
      total: sorted.length,
      page: input.page,
      pageSize: input.pageSize,
    };
  }

  async getPublicDetail(id: string) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { id },
      include: {
        organization: {
          select: { id: true, name: true, slug: true, description: true, status: true },
        },
        location: {
          select: {
            id: true,
            slug: true,
            country: true,
            province: true,
            city: true,
            area: true,
            latitude: true,
            longitude: true,
          },
        },
        specialties: {
          select: { specialty: { select: { id: true, name: true, slug: true } } },
        },
        projects: {
          where: { status: 'PUBLISHED' },
          orderBy: { createdAt: 'desc' },
          include: {
            category: { select: { id: true, name: true, slug: true } },
            location: {
              select: { id: true, city: true, province: true, area: true, slug: true },
            },
            media: { orderBy: { sortOrder: 'asc' } },
          },
        },
        reviews: {
          where: { status: 'PUBLISHED' },
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            author: {
              select: {
                id: true,
                profile: { select: { fullName: true, avatarUrl: true } },
              },
            },
          },
        },
      },
    });

    if (!provider || provider.organization.status !== 'ACTIVE') {
      throw new NotFoundException('Builder not found');
    }

    const ratingGroups = await this.prisma.review.groupBy({
      by: ['rating'],
      where: { providerProfileId: id, status: 'PUBLISHED' },
      _count: { rating: true },
    });
    const rating = buildRatingSummary(
      ratingGroups.map((group) => ({
        rating: group.rating,
        count: group._count.rating,
      })),
    );

    return {
      id: provider.id,
      organizationId: provider.organizationId,
      displayName: provider.displayName,
      headline: provider.headline,
      bio: provider.bio,
      verificationStatus: provider.verificationStatus,
      yearsOfExperience: provider.yearsOfExperience,
      completedProjectsCount: completedProjectsCount(provider.projects),
      createdAt: provider.createdAt,
      updatedAt: provider.updatedAt,
      organization: {
        id: provider.organization.id,
        name: provider.organization.name,
        slug: provider.organization.slug,
        description: provider.organization.description,
      },
      location: provider.location,
      specialties: provider.specialties.map((entry) => entry.specialty),
      publishedProjectsCount: provider.projects.length,
      rating,
      projects: provider.projects,
      reviews: provider.reviews.map((review) => ({
        id: review.id,
        rating: review.rating,
        comment: review.comment,
        meetingId: review.meetingId,
        createdAt: review.createdAt,
        updatedAt: review.updatedAt,
        author: {
          id: review.author.id,
          fullName: review.author.profile?.fullName ?? 'Customer',
          avatarUrl: review.author.profile?.avatarUrl ?? null,
        },
      })),
    };
  }

  async listMine(userId: string) {
    const profiles = await this.prisma.providerProfile.findMany({
      where: { organization: { members: { some: { userId } } } },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
            status: true,
            members: { where: { userId }, select: { role: true } },
          },
        },
        location: {
          select: {
            id: true,
            slug: true,
            country: true,
            province: true,
            city: true,
            area: true,
            latitude: true,
            longitude: true,
          },
        },
        specialties: {
          select: { specialty: { select: { id: true, name: true, slug: true } } },
        },
        _count: {
          select: {
            reviews: { where: { status: 'PUBLISHED' } },
          },
        },
        projects: {
          where: { status: 'PUBLISHED' },
          select: { completedAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const ratings = await this.getRatingSummaries(profiles.map((profile) => profile.id));

    return profiles.map((profile) => {
      const role = profile.organization.members[0]?.role ?? null;
      const rating = ratings.get(profile.id) ?? EMPTY_RATING;
      return {
        id: profile.id,
        organizationId: profile.organizationId,
        displayName: profile.displayName,
        headline: profile.headline,
        bio: profile.bio,
        verificationStatus: profile.verificationStatus,
        yearsOfExperience: profile.yearsOfExperience,
        completedProjectsCount: completedProjectsCount(profile.projects),
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt,
        organization: {
          id: profile.organization.id,
          name: profile.organization.name,
          slug: profile.organization.slug,
          status: profile.organization.status,
        },
        location: profile.location,
        specialties: profile.specialties.map((entry) => entry.specialty),
        publishedProjectsCount: profile.projects.length,
        rating: { average: rating.average, count: rating.count },
        myRole: role,
        canManage: role === 'OWNER' || role === 'ADMIN',
      };
    });
  }

  async update(userId: string, id: string, input: UpdateProviderProfileInput) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { id },
      select: {
        id: true,
        organizationId: true,
        organization: { select: { status: true } },
      },
    });
    if (!provider) throw new NotFoundException('Builder not found');

    await this.organizationsService.assertOrganizationRole(provider.organizationId, userId, [
      'OWNER',
      'ADMIN',
    ]);
    if (provider.organization.status !== 'ACTIVE') {
      throw new ForbiddenException('Organization is not active');
    }

    if (input.locationId !== undefined && input.locationId !== null) {
      const location = await this.prisma.location.findUnique({
        where: { id: input.locationId },
        select: { id: true },
      });
      if (!location) throw new BadRequestException('Location not found');
    }

    if (input.specialtyIds !== undefined) {
      const count = await this.prisma.specialty.count({
        where: { id: { in: input.specialtyIds } },
      });
      if (count !== input.specialtyIds.length) {
        throw new BadRequestException('One or more specialties are invalid');
      }
    }

    const data: Prisma.ProviderProfileUncheckedUpdateInput = {};
    if (input.displayName !== undefined) data.displayName = input.displayName;
    if (input.headline !== undefined) data.headline = input.headline;
    if (input.bio !== undefined) data.bio = input.bio;
    if (input.yearsOfExperience !== undefined) data.yearsOfExperience = input.yearsOfExperience;
    if (input.locationId !== undefined) data.locationId = input.locationId;
    if (input.specialtyIds !== undefined) {
      data.specialties = {
        deleteMany: {},
        ...(input.specialtyIds.length > 0
          ? { create: input.specialtyIds.map((specialtyId) => ({ specialtyId })) }
          : {}),
      };
    }

    await this.prisma.providerProfile.update({ where: { id }, data });
    return this.getPublicDetail(id);
  }

  async getRatingSummaries(ids: string[]) {
    const summaries = new Map<string, { average: number | null; count: number }>();
    if (ids.length === 0) return summaries;

    const groups = await this.prisma.review.groupBy({
      by: ['providerProfileId'],
      where: { providerProfileId: { in: ids }, status: 'PUBLISHED' },
      _avg: { rating: true },
      _count: { rating: true },
    });

    for (const group of groups) {
      const average = group._avg.rating;
      summaries.set(group.providerProfileId, {
        average: average === null ? null : roundRatingAverage(average),
        count: group._count.rating,
      });
    }
    return summaries;
  }

  async getSummariesByIds(ids: string[]) {
    if (ids.length === 0) return [];
    const profiles = await this.prisma.providerProfile.findMany({
      where: { id: { in: ids }, organization: { status: 'ACTIVE' } },
      include: publicProviderInclude,
    });
    const ratings = await this.getRatingSummaries(profiles.map((profile) => profile.id));
    const byId = new Map(
      profiles.map((profile) => [
        profile.id,
        this.serializeProvider(profile, ratings.get(profile.id) ?? EMPTY_RATING),
      ]),
    );
    return ids.flatMap((id) => {
      const summary = byId.get(id);
      return summary ? [summary] : [];
    });
  }

  private serializeProvider(
    provider: ProviderRecord,
    rating: { average: number | null; count: number },
  ) {
    return {
      id: provider.id,
      organizationId: provider.organizationId,
      displayName: provider.displayName,
      headline: provider.headline,
      bio: provider.bio,
      verificationStatus: provider.verificationStatus,
      yearsOfExperience: provider.yearsOfExperience,
      completedProjectsCount: completedProjectsCount(provider.projects),
      createdAt: provider.createdAt,
      updatedAt: provider.updatedAt,
      organization: {
        id: provider.organization.id,
        name: provider.organization.name,
        slug: provider.organization.slug,
      },
      location: provider.location,
      specialties: provider.specialties.map((entry) => entry.specialty),
      publishedProjectsCount: provider._count.projects,
      rating: { average: rating.average, count: rating.count },
    };
  }

  private matchesQuery(provider: ProviderRecord, query: string): boolean {
    const needle = query.toLowerCase();
    const haystack: Array<string | null> = [
      provider.displayName,
      provider.headline,
      provider.bio,
      provider.organization.name,
      ...provider.specialties.map((entry) => entry.specialty.name),
      ...provider.projects.map((project) => project.title),
    ];
    return haystack.some((value) => value?.toLowerCase().includes(needle));
  }

  private sortProviders(
    providers: ProviderRecord[],
    sort: ProviderSearchInput['sort'],
  ): ProviderRecord[] {
    const sorted = [...providers];
    switch (sort) {
      case 'experience':
        sorted.sort(
          (a, b) =>
            (b.yearsOfExperience ?? -1) - (a.yearsOfExperience ?? -1) ||
            completedProjectsCount(b.projects) - completedProjectsCount(a.projects) ||
            b.createdAt.getTime() - a.createdAt.getTime(),
        );
        break;
      case 'projects':
        sorted.sort(
          (a, b) =>
            completedProjectsCount(b.projects) - completedProjectsCount(a.projects) ||
            b.createdAt.getTime() - a.createdAt.getTime(),
        );
        break;
      default:
        sorted.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
    return sorted;
  }
}
