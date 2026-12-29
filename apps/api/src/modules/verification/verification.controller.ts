import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import {
  submitVerificationSchema,
  verificationListQuerySchema,
  type SubmitVerificationInput,
  type VerificationListQueryInput,
} from '@cm/validation';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/request.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { VerificationService } from './verification.service';

@Roles('BUILDER')
@Controller('verifications')
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Post()
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(submitVerificationSchema)) body: SubmitVerificationInput,
  ) {
    return this.verificationService.submit(user, body);
  }

  @Get('mine')
  listMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(verificationListQuerySchema))
    query: VerificationListQueryInput,
  ) {
    return this.verificationService.listMine(user.userId, query);
  }
}
