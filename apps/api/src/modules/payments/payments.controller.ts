import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Query,
  Req,
  type RawBodyRequest,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  createPaymentIntentSchema,
  paymentTransactionListQuerySchema,
  type CreatePaymentIntentInput,
  type PaymentTransactionListQueryInput,
} from '@cm/validation';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/request.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PaymentsService } from './payments.service';

@Roles('CUSTOMER')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('policies')
  listActivePolicies() {
    return this.paymentsService.listActivePolicies();
  }

  @Post('intents')
  createIntent(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createPaymentIntentSchema)) body: CreatePaymentIntentInput,
  ) {
    return this.paymentsService.createIntent(user, body);
  }

  @Get('transactions/mine')
  listMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(paymentTransactionListQuerySchema))
    query: PaymentTransactionListQueryInput,
  ) {
    return this.paymentsService.listMine(user.userId, query);
  }

  @Public()
  @Post('webhook')
  webhook(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-payment-signature') signature?: string,
  ) {
    const rawBody = request.rawBody?.toString('utf8') ?? '';
    return this.paymentsService.handleWebhook(rawBody, signature);
  }
}
