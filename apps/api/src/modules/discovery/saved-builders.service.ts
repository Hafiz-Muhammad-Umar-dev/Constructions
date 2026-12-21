import { Injectable, NotFoundException } from '@nestjs/common';
import type { PaginationInput } from '@cm/validation';
import { PrismaService } from '../../prisma/prisma.service';
import { ProvidersService } from '../providers/providers.service';

@Injectable()
export class SavedBuildersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly providersService: ProvidersService,
  ) {}

  async list(userId: string, query: PaginationInput) {
    const where = { customerUserId: userId };
    const skip = (query.page - 1) * query.pageSize;

    const [rows, total] = await Promise.all([
      this.prisma.savedBuilder.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.pageSize,
        select: { providerProfileId: true, createdAt: true },
      }),
      this.prisma.savedBuilder.count({ where }),
    ]);

    const summaries = await this.providersService.getSummariesByIds(
      rows.map((row) => row.providerProfileId),
    );
    const byId = new Map(summaries.map((summary) => [summary.id, summary]));

    const items = rows.flatMap((row) => {
      const provider = byId.get(row.providerProfileId);
      return provider ? [{ savedAt: row.createdAt, provider }] : [];
    });

    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async check(userId: string, providerProfileId: string) {
    const existing = await this.prisma.savedBuilder.findUnique({
      where: {
        customerUserId_providerProfileId: { customerUserId: userId, providerProfileId },
      },
      select: { id: true },
    });
    return { saved: Boolean(existing) };
  }

  async add(userId: string, providerProfileId: string) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { id: providerProfileId },
      select: { id: true, organization: { select: { status: true } } },
    });
    if (!provider || provider.organization.status !== 'ACTIVE') {
      throw new NotFoundException('Builder not found');
    }

    await this.prisma.savedBuilder.upsert({
      where: {
        customerUserId_providerProfileId: { customerUserId: userId, providerProfileId },
      },
      update: {},
      create: { customerUserId: userId, providerProfileId },
    });
    return { saved: true };
  }

  async remove(userId: string, providerProfileId: string) {
    await this.prisma.savedBuilder.deleteMany({
      where: { customerUserId: userId, providerProfileId },
    });
    return { saved: false };
  }
}
