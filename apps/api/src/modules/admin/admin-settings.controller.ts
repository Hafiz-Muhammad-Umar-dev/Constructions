import { Body, Controller, Delete, Get, Param, Patch, Post, Put } from '@nestjs/common';
import {
  createPaymentPolicySchema,
  updatePaymentPolicySchema,
  upsertPlatformSettingSchema,
  type CreatePaymentPolicyInput,
  type UpdatePaymentPolicyInput,
  type UpsertPlatformSettingInput,
} from '@cm/validation';
import { Roles } from '../../common/decorators/roles.decorator';
import { ClientIp, CurrentUser } from '../../common/decorators/request.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { AdminSettingsService } from './admin-settings.service';

@Roles('ADMIN')
@Controller('admin')
export class AdminSettingsController {
  constructor(private readonly settingsService: AdminSettingsService) {}

  @Get('payment-policies')
  listPaymentPolicies(@CurrentUser() admin: AuthenticatedUser, @ClientIp() ipAddress: string) {
    return this.settingsService.listPaymentPolicies(admin.userId, ipAddress);
  }

  @Post('payment-policies')
  createPaymentPolicy(
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(createPaymentPolicySchema)) body: CreatePaymentPolicyInput,
    @ClientIp() ipAddress: string,
  ) {
    return this.settingsService.createPaymentPolicy(admin.userId, body, ipAddress);
  }

  @Patch('payment-policies/:id')
  updatePaymentPolicy(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updatePaymentPolicySchema)) body: UpdatePaymentPolicyInput,
    @ClientIp() ipAddress: string,
  ) {
    return this.settingsService.updatePaymentPolicy(admin.userId, id, body, ipAddress);
  }

  @Delete('payment-policies/:id')
  deletePaymentPolicy(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @ClientIp() ipAddress: string,
  ) {
    return this.settingsService.deletePaymentPolicy(admin.userId, id, ipAddress);
  }

  @Get('settings')
  listPlatformSettings(@CurrentUser() admin: AuthenticatedUser, @ClientIp() ipAddress: string) {
    return this.settingsService.listPlatformSettings(admin.userId, ipAddress);
  }

  @Put('settings/:key')
  upsertPlatformSetting(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('key') key: string,
    @Body(new ZodValidationPipe(upsertPlatformSettingSchema)) body: UpsertPlatformSettingInput,
    @ClientIp() ipAddress: string,
  ) {
    return this.settingsService.upsertPlatformSetting(admin.userId, key, body, ipAddress);
  }
}
