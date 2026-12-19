import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { LoginInput, SignupInput } from '@cm/validation';
import type { UserRole } from '@cm/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { EMAIL_PUSH_PROVIDER } from '../../adapters/tokens';
import type { EmailPushProvider } from '../../adapters/email/email-push-provider.interface';
import {
  generateOpaqueToken,
  hashOpaqueToken,
  hashPassword,
  verifyPassword,
} from '../../common/utils/crypto';
import { serializeUser } from '../../common/serializers/user.serializer';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';

export interface SessionMeta {
  ipAddress?: string;
  userAgent?: string;
}

export interface AuthResponse {
  token: string;
  expiresAt: Date;
  user: ReturnType<typeof serializeUser>;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    @Inject(EMAIL_PUSH_PROVIDER) private readonly emailProvider: EmailPushProvider,
  ) {}

  async signup(input: SignupInput, meta: SessionMeta): Promise<AuthResponse> {
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    const role: UserRole = input.role;

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        profile: {
          create: {
            fullName: input.fullName,
            phone: input.phone ?? null,
          },
        },
        roles: {
          create: [{ role }],
        },
        settings: {
          create: {},
        },
      },
      include: { profile: true, roles: true },
    });

    const session = await this.createSession(user.id, meta);
    return { token: session.token, expiresAt: session.expiresAt, user: serializeUser(user) };
  }

  async login(input: LoginInput, meta: SessionMeta): Promise<AuthResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      include: { profile: true, roles: true },
    });

    const invalid = new UnauthorizedException('Invalid email or password');
    if (!user) throw invalid;

    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) throw invalid;
    if (user.status !== 'ACTIVE') throw new UnauthorizedException('Account is not active');

    const session = await this.createSession(user.id, meta);
    return { token: session.token, expiresAt: session.expiresAt, user: serializeUser(user) };
  }

  async logout(user: AuthenticatedUser): Promise<{ message: string }> {
    await this.prisma.session.updateMany({
      where: { id: user.sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { message: 'Signed out' };
  }

  async getMe(userId: string): Promise<ReturnType<typeof serializeUser>> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true, roles: true },
    });
    if (!user) throw new UnauthorizedException('Account not found');
    return serializeUser(user);
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user && user.status === 'ACTIVE') {
      const rawToken = generateOpaqueToken();
      const ttlMinutes = this.config.get<number>('PASSWORD_RESET_TTL_MINUTES', 30);
      const expiresAt = new Date(Date.now() + ttlMinutes * 60_000);

      await this.prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash: hashOpaqueToken(rawToken), expiresAt },
      });

      const webUrl = this.config.get<string>('APP_WEB_URL', 'http://localhost:3000');
      const resetUrl = `${webUrl}/reset-password?token=${rawToken}`;
      await this.emailProvider.sendEmail({
        to: user.email,
        subject: 'Reset your Construction Marketplace password',
        text: `Use the following link to reset your password (valid for ${ttlMinutes} minutes): ${resetUrl}`,
      });
    }

    return {
      message: 'If an account exists for that email, a password reset link has been sent.',
    };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashOpaqueToken(token) },
    });
    const now = new Date();

    if (!record || record.usedAt !== null || record.expiresAt.getTime() <= now.getTime()) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    const passwordHash = await hashPassword(newPassword);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      this.prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: now },
      }),
      this.prisma.session.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);

    return { message: 'Password has been reset. Please sign in with your new password.' };
  }

  private async createSession(
    userId: string,
    meta: SessionMeta,
  ): Promise<{ token: string; expiresAt: Date }> {
    const token = generateOpaqueToken();
    const ttlHours = this.config.get<number>('SESSION_TTL_HOURS', 168);
    const expiresAt = new Date(Date.now() + ttlHours * 3_600_000);

    await this.prisma.session.create({
      data: {
        userId,
        tokenHash: hashOpaqueToken(token),
        expiresAt,
        ipAddress: meta.ipAddress || null,
        userAgent: meta.userAgent ? meta.userAgent.slice(0, 512) : null,
      },
    });

    return { token, expiresAt };
  }
}
