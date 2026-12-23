import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminAuditService } from './admin-audit.service';
import { AdminSettingsController } from './admin-settings.controller';
import { AdminSettingsService } from './admin-settings.service';

@Module({
  controllers: [AdminController, AdminSettingsController],
  providers: [AdminService, AdminAuditService, AdminSettingsService],
  exports: [AdminAuditService],
})
export class AdminModule {}
