import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import {
  reviewVerificationSchema,
  verificationListQuerySchema,
  type ReviewVerificationInput,
  type VerificationListQueryInput,
} from '@cm/validation';
import { Roles } from '../../common/decorators/roles.decorator';
import { ClientIp, CurrentUser } from '../../common/decorators/request.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { VerificationService } from './verification.service';

@Roles('ADMIN')
@Controller('admin/verifications')
export class AdminVerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Get()
  list(
    @Query(new ZodValidationPipe(verificationListQuerySchema))
    query: VerificationListQueryInput,
  ) {
    return this.verificationService.listForAdmin(query);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.verificationService.getForAdmin(id);
  }

  @Patch(':id')
  review(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(reviewVerificationSchema)) body: ReviewVerificationInput,
    @ClientIp() ipAddress: string,
  ) {
    return this.verificationService.review(admin, id, body, ipAddress);
  }
}
