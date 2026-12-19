import { Injectable, Logger } from '@nestjs/common';
import type { EmailMessage, EmailPushProvider, PushMessage } from './email-push-provider.interface';

@Injectable()
export class MockEmailPushProvider implements EmailPushProvider {
  readonly provider = 'mock';
  private readonly logger = new Logger(MockEmailPushProvider.name);

  async sendEmail(message: EmailMessage): Promise<void> {
    this.logger.log(`[email:mock] to=${message.to} subject="${message.subject}"`);
  }

  async sendPush(message: PushMessage): Promise<void> {
    this.logger.log(`[push:mock] user=${message.userId} title="${message.title}"`);
  }
}
