import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@cm/database';
import {
  InvalidProjectStatusTransitionError,
  assertProjectStatusTransition,
  isProjectStatus,
} from '@cm/shared';
import type {
  CreateProjectInput,
  ProjectMediaInput,
  ProjectListQueryInput,
  UpdateProjectInput,
} from '@cm/validation';
import { PrismaService } from '../../prisma/prisma.service';
import { OrganizationsService } from '../organizations/organizations.service';

const projectInclude = {
  category: { select: { id: true, name: true, slug: true } },
  location: {
    select: {
      id: true,
      slug: true,
      country: true,
      province: true,
      city: true,
      area: true,
    },
  },
  media: { orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.ProjectInclude;

function toMediaRows(media: ProjectMediaInput[]) {
  return media.map((item, index) => ({
    mediaType: item.mediaType,
    url: item.url,
    caption: item.caption ?? null,
    sortOrder: item.sortOrder ?? index,
  }));
}

@Injectable()
export class PortfolioService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationsService: OrganizationsService,
  ) {}

  async listPublished(providerProfileId: string, query: ProjectListQueryInput) {
    const provider = await this.getActiveProvider(providerProfileId);
    const where: Prisma.ProjectWhereInput = {
      organizationId: provider.organizationId,
      status: 'PUBLISHED',
    };
    const skip = (query.page - 1) * query.pageSize;

    const [items, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.pageSize,
        include: projectInclude,
      }),
      this.prisma.project.count({ where }),
    ]);

    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async listManage(userId: string, providerProfileId: string) {
    const provider = await this.getManageableProvider(userId, providerProfileId);
    const items = await this.prisma.project.findMany({
      where: { organizationId: provider.organizationId },
      orderBy: { updatedAt: 'desc' },
      include: projectInclude,
    });
    return { items };
  }

  async create(userId: string, providerProfileId: string, input: CreateProjectInput) {
    const provider = await this.getManageableProvider(userId, providerProfileId);
    await this.assertCategory(input.categoryId);
    await this.assertLocation(input.locationId);

    const data: Prisma.ProjectUncheckedCreateInput = {
      organizationId: provider.organizationId,
      providerProfileId: provider.id,
      title: input.title,
      description: input.description ?? null,
      categoryId: input.categoryId ?? null,
      locationId: input.locationId ?? null,
      status: input.status,
      budgetMinPaisa: input.budgetMinPaisa ?? null,
      budgetMaxPaisa: input.budgetMaxPaisa ?? null,
      completedAt: input.completedAt ?? null,
    };
    if (input.media.length > 0) {
      data.media = { create: toMediaRows(input.media) };
    }

    return this.prisma.project.create({ data, include: projectInclude });
  }

  async update(
    userId: string,
    providerProfileId: string,
    projectId: string,
    input: UpdateProjectInput,
  ) {
    const provider = await this.getManageableProvider(userId, providerProfileId);
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId: provider.organizationId },
      select: {
        id: true,
        status: true,
        budgetMinPaisa: true,
        budgetMaxPaisa: true,
      },
    });
    if (!project) throw new NotFoundException('Project not found');

    await this.assertCategory(input.categoryId);
    await this.assertLocation(input.locationId);

    const nextMin =
      input.budgetMinPaisa !== undefined ? input.budgetMinPaisa : project.budgetMinPaisa;
    const nextMax =
      input.budgetMaxPaisa !== undefined ? input.budgetMaxPaisa : project.budgetMaxPaisa;
    if (typeof nextMin === 'number' && typeof nextMax === 'number' && nextMin > nextMax) {
      throw new BadRequestException(
        'Maximum budget must be greater than or equal to the minimum budget',
      );
    }

    if (input.status !== undefined && input.status !== project.status) {
      const from = isProjectStatus(project.status) ? project.status : 'DRAFT';
      try {
        assertProjectStatusTransition(from, input.status);
      } catch (error) {
        if (error instanceof InvalidProjectStatusTransitionError) {
          throw new BadRequestException(error.message);
        }
        throw error;
      }
    }

    const data: Prisma.ProjectUncheckedUpdateInput = {};
    if (input.title !== undefined) data.title = input.title;
    if (input.description !== undefined) data.description = input.description;
    if (input.categoryId !== undefined) data.categoryId = input.categoryId;
    if (input.locationId !== undefined) data.locationId = input.locationId;
    if (input.budgetMinPaisa !== undefined) data.budgetMinPaisa = input.budgetMinPaisa;
    if (input.budgetMaxPaisa !== undefined) data.budgetMaxPaisa = input.budgetMaxPaisa;
    if (input.completedAt !== undefined) data.completedAt = input.completedAt;
    if (input.status !== undefined) data.status = input.status;
    if (input.media !== undefined) {
      data.media = {
        deleteMany: {},
        ...(input.media.length > 0 ? { create: toMediaRows(input.media) } : {}),
      };
    }

    return this.prisma.project.update({
      where: { id: project.id },
      data,
      include: projectInclude,
    });
  }

  async remove(userId: string, providerProfileId: string, projectId: string) {
    const provider = await this.getManageableProvider(userId, providerProfileId);
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId: provider.organizationId },
      select: { id: true },
    });
    if (!project) throw new NotFoundException('Project not found');

    await this.prisma.project.delete({ where: { id: project.id } });
    return { message: 'Project deleted' };
  }

  private async assertCategory(categoryId: string | null | undefined): Promise<void> {
    if (!categoryId) return;
    const category = await this.prisma.projectCategory.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!category) throw new BadRequestException('Project category not found');
  }

  private async assertLocation(locationId: string | null | undefined): Promise<void> {
    if (!locationId) return;
    const location = await this.prisma.location.findUnique({
      where: { id: locationId },
      select: { id: true },
    });
    if (!location) throw new BadRequestException('Location not found');
  }

  private async getActiveProvider(providerProfileId: string) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { id: providerProfileId },
      select: {
        id: true,
        organizationId: true,
        organization: { select: { status: true } },
      },
    });
    if (!provider || provider.organization.status !== 'ACTIVE') {
      throw new NotFoundException('Builder not found');
    }
    return provider;
  }

  private async getManageableProvider(userId: string, providerProfileId: string) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { id: providerProfileId },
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
    return provider;
  }
}
