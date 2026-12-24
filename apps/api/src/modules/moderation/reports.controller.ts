import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import {
  createReportSchema,
  paginationSchema,
  type CreateReportInput,
  type PaginationInput,
} from '@cm/validation';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/request.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { ReportsService } from './reports.service';

@Roles('CUSTOMER', 'BUILDER')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createReportSchema)) body: CreateReportInput,
  ) {
    return this.reportsService.create(user, body);
  }

  @Get('mine')
  listMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(paginationSchema)) query: PaginationInput,
  ) {
    return this.reportsService.listMine(user.userId, query);
  }
}
