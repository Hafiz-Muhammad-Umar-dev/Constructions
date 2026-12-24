import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import {
  createReviewSchema,
  reviewListQuerySchema,
  updateReviewSchema,
  type CreateReviewInput,
  type ReviewListQueryInput,
  type UpdateReviewInput,
} from '@cm/validation';
import { ReviewsService } from './reviews.service';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/request.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';

@Roles('CUSTOMER')
@Controller()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Public()
  @Get('providers/:providerProfileId/reviews')
  listForProvider(
    @Param('providerProfileId') providerProfileId: string,
    @Query(new ZodValidationPipe(reviewListQuerySchema)) query: ReviewListQueryInput,
  ) {
    return this.reviewsService.listForProvider(providerProfileId, query);
  }

  @Post('providers/:providerProfileId/reviews')
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('providerProfileId') providerProfileId: string,
    @Body(new ZodValidationPipe(createReviewSchema)) body: CreateReviewInput,
  ) {
    return this.reviewsService.create(user, providerProfileId, body);
  }

  @Get('reviews/mine')
  listMine(@CurrentUser() user: AuthenticatedUser) {
    return this.reviewsService.listMine(user.userId);
  }

  @Patch('reviews/:id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateReviewSchema)) body: UpdateReviewInput,
  ) {
    return this.reviewsService.update(user.userId, id, body);
  }

  @Delete('reviews/:id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.reviewsService.remove(user, id);
  }
}
