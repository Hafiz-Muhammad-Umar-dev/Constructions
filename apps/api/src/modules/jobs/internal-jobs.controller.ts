import { Controller, Get, Headers, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Public } from '../../common/decorators/public.decorator';
import { safeStringEquals } from '../../common/utils/crypto';
import { MeetingJobsService } from './meeting-jobs.service';

@Injectable()
@Public()
@Controller('internal/cron')
export class InternalJobsController {
  constructor(
    private readonly meetingJobs: MeetingJobsService,
    private readonly config: ConfigService,
  ) {}

  @Get('meeting-sweep')
  sweep(@Headers('authorization') authorization?: string) {
    this.assertAuthorized(authorization);
    return this.meetingJobs.sweepExpiredMeetings();
  }

  @Get('meeting-reminders')
  reminders(@Headers('authorization') authorization?: string) {
    this.assertAuthorized(authorization);
    return this.meetingJobs.sendMeetingReminders();
  }

  private assertAuthorized(authorization?: string): void {
    const secret = this.config.get<string>('CRON_SECRET') ?? process.env.CRON_SECRET;
    if (!secret) throw new UnauthorizedException('Cron secret is not configured');
    const expected = `Bearer ${secret}`;
    if (!authorization || !safeStringEquals(authorization, expected)) {
      throw new UnauthorizedException('Invalid cron authorization');
    }
  }
}
