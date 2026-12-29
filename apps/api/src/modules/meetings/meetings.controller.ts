import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  addMeetingSlotsSchema,
  confirmMeetingSchema,
  createMeetingSchema,
  meetingListQuerySchema,
  meetingReasonSchema,
  type AddMeetingSlotsInput,
  type ConfirmMeetingInput,
  type CreateMeetingInput,
  type MeetingListQueryInput,
  type MeetingReasonInput,
} from '@cm/validation';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/request.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { MeetingsService } from './meetings.service';

@Roles('CUSTOMER', 'BUILDER')
@Controller('meetings')
export class MeetingsController {
  constructor(private readonly meetingsService: MeetingsService) {}

  @Roles('CUSTOMER')
  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createMeetingSchema)) body: CreateMeetingInput,
  ) {
    return this.meetingsService.create(user, body);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(meetingListQuerySchema)) query: MeetingListQueryInput,
  ) {
    return this.meetingsService.list(user.userId, query);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.meetingsService.getForParticipant(user.userId, id);
  }

  @Post(':id/slots')
  addSlots(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(addMeetingSlotsSchema)) body: AddMeetingSlotsInput,
  ) {
    return this.meetingsService.addSlots(user.userId, id, body);
  }

  @Post(':id/accept')
  accept(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.meetingsService.accept(user.userId, id);
  }

  @Post(':id/reject')
  reject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(meetingReasonSchema)) body: MeetingReasonInput,
  ) {
    return this.meetingsService.reject(user.userId, id, body.reason ?? null);
  }

  @Post(':id/confirm')
  confirm(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(confirmMeetingSchema)) body: ConfirmMeetingInput,
  ) {
    return this.meetingsService.confirm(user.userId, id, body);
  }

  @Post(':id/cancel')
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(meetingReasonSchema)) body: MeetingReasonInput,
  ) {
    return this.meetingsService.cancel(user.userId, id, body.reason ?? null);
  }

  @Post(':id/join')
  join(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.meetingsService.join(user.userId, id);
  }

  @Post(':id/complete')
  complete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.meetingsService.complete(user.userId, id);
  }

  @Post(':id/no-show')
  markNoShow(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(meetingReasonSchema)) body: MeetingReasonInput,
  ) {
    return this.meetingsService.markNoShow(user.userId, id, body.reason ?? null);
  }
}
