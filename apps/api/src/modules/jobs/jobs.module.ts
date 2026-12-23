import { Module } from '@nestjs/common';
import { InternalJobsController } from './internal-jobs.controller';
import { MeetingJobsService } from './meeting-jobs.service';

@Module({
  controllers: [InternalJobsController],
  providers: [MeetingJobsService],
})
export class JobsModule {}
