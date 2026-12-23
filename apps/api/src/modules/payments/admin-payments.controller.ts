import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  paymentTransactionListQuerySchema,
  refundTransactionSchema,
  type PaymentTransactionListQueryInput,
  type RefundTransactionInput,
} from '@cm/validation';
import { Roles } from '../../common/decorators/roles.decorator';
import { ClientIp, CurrentUser } from '../../common/decorators/request.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PaymentsService } from './payments.service';

@Roles('ADMIN')
@Controller('admin/payments')
export class AdminPaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('transactions')
  listTransactions(
    @CurrentUser() admin: AuthenticatedUser,
    @Query(new ZodValidationPipe(paymentTransactionListQuerySchema))
    query: PaymentTransactionListQueryInput,
    @ClientIp() ipAddress: string,
  ) {
    return this.paymentsService.listAllForAdmin(admin.userId, query, ipAddress);
  }

  @Post('transactions/:id/refund')
  refundTransaction(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(refundTransactionSchema)) body: RefundTransactionInput,
    @ClientIp() ipAddress: string,
  ) {
    return this.paymentsService.refundTransaction(admin, id, body, ipAddress);
  }
}
