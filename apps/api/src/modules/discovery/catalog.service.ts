import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async locations() {
    const rows = await this.prisma.location.findMany({
      select: {
        id: true,
        slug: true,
        country: true,
        province: true,
        city: true,
        area: true,
      },
    });
    return [...rows].sort(
      (a, b) =>
        a.city.localeCompare(b.city) ||
        (a.area ?? '').localeCompare(b.area ?? '') ||
        a.slug.localeCompare(b.slug),
    );
  }

  async specialties() {
    return this.prisma.specialty.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { name: 'asc' },
    });
  }

  async projectCategories() {
    return this.prisma.projectCategory.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { name: 'asc' },
    });
  }
}
