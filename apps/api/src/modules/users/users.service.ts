import { Injectable, NotFoundException } from '@nestjs/common';
import type { UpdateUserProfileInput, UpdateUserSettingsInput } from '@cm/validation';
import { PrismaService } from '../../prisma/prisma.service';
import { serializeUser } from '../../common/serializers/user.serializer';

function parseJsonObject(value: string | null | undefined): Record<string, unknown> | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true, roles: true, settings: true },
    });
    if (!user) throw new NotFoundException('User not found');

    return {
      ...serializeUser(user),
      settings: {
        notificationPreferences: parseJsonObject(user.settings?.notificationPreferences),
      },
    };
  }

  async updateMe(userId: string, input: UpdateUserProfileInput) {
    const data: {
      fullName?: string;
      phone?: string | null;
      locale?: string;
      avatarUrl?: string | null;
    } = {};

    if (input.fullName !== undefined) data.fullName = input.fullName;
    if (input.phone !== undefined) data.phone = input.phone;
    if (input.locale !== undefined) data.locale = input.locale;
    if (input.avatarUrl !== undefined) data.avatarUrl = input.avatarUrl;

    await this.prisma.userProfile.update({ where: { userId }, data });
    return this.getMe(userId);
  }

  async updateSettings(userId: string, input: UpdateUserSettingsInput) {
    if (input.locale !== undefined) {
      await this.prisma.userProfile.update({
        where: { userId },
        data: { locale: input.locale },
      });
    }

    if (input.notificationsEnabled !== undefined) {
      const existing = await this.prisma.userSettings.findUnique({ where: { userId } });
      const current = parseJsonObject(existing?.notificationPreferences) ?? {};
      const next = { ...current, notificationsEnabled: input.notificationsEnabled };
      const serialized = JSON.stringify(next);

      await this.prisma.userSettings.upsert({
        where: { userId },
        update: { notificationPreferences: serialized },
        create: { userId, notificationPreferences: serialized },
      });
    }

    return this.getMe(userId);
  }
}
