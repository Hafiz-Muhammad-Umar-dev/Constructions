import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import {
  paginationSchema,
  reportListQuerySchema,
  updateReportSchema,
  type PaginationInput,
  type ReportListQueryInput,
  type UpdateReportInput,
} from '@cm/validation';
import { Roles } from '../../common/decorators/roles.decorator';
import { ClientIp, CurrentUser } from '../../common/decorators/request.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { AdminService } from './admin.service';
import { updateUserStatusSchema, type UpdateUserStatusInput } from './dto/update-user-status.dto';

@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('users')
  listUsers(
    @CurrentUser() admin: AuthenticatedUser,
    @Query(new ZodValidationPipe(paginationSchema)) query: PaginationInput,
    @ClientIp() ipAddress: string,
  ) {
    return this.adminService.listUsers(admin.userId, query.page, query.pageSize, ipAddress);
  }

  @Get('users/:id')
  getUser(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @ClientIp() ipAddress: string,
  ) {
    return this.adminService.getUser(admin.userId, id, ipAddress);
  }

  @Patch('users/:id/status')
  updateUserStatus(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateUserStatusSchema)) body: UpdateUserStatusInput,
    @ClientIp() ipAddress: string,
  ) {
    return this.adminService.updateUserStatus(admin.userId, id, body.status, ipAddress);
  }

  @Get('audit-logs')
  listAuditLogs(
    @CurrentUser() admin: AuthenticatedUser,
    @Query(new ZodValidationPipe(paginationSchema)) query: PaginationInput,
    @ClientIp() ipAddress: string,
  ) {
    return this.adminService.listAuditLogs(admin.userId, query.page, query.pageSize, ipAddress);
  }

  @Get('reports')
  listReports(
    @CurrentUser() admin: AuthenticatedUser,
    @Query(new ZodValidationPipe(reportListQuerySchema)) query: ReportListQueryInput,
    @ClientIp() ipAddress: string,
  ) {
    return this.adminService.listReports(admin.userId, query, ipAddress);
  }

  @Patch('reports/:id')
  updateReport(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateReportSchema)) body: UpdateReportInput,
    @ClientIp() ipAddress: string,
  ) {
    return this.adminService.updateReport(admin.userId, id, body, ipAddress);
  }

  @Get('moderation-events')
  listModerationEvents(
    @CurrentUser() admin: AuthenticatedUser,
    @Query(new ZodValidationPipe(paginationSchema)) query: PaginationInput,
    @ClientIp() ipAddress: string,
  ) {
    return this.adminService.listModerationEvents(
      admin.userId,
      query.page,
      query.pageSize,
      ipAddress,
    );
  }
}
