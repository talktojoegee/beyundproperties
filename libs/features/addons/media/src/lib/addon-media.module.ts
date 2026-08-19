import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { TenancyModule } from '@saas/tenancy';
import { PermissionsModule } from '@saas/permissions';
import { EmployeeMediaService } from './application/employee-media.service';
import { TenantMediaService } from './application/tenant-media.service';
import { MediaStorageService } from './application/media-storage.service';
import { MediaUnlockService } from './application/media-unlock.service';
import { MediaAddon, mediaAddonProvider } from './media.addon';
import { MediaController } from './presentation/media.controller';
import { TenantMediaController } from './presentation/tenant-media.controller';

@Module({
  imports: [AuthModule, TenancyModule, PermissionsModule],
  controllers: [MediaController, TenantMediaController],
  providers: [
    MediaAddon,
    mediaAddonProvider,
    EmployeeMediaService,
    TenantMediaService,
    MediaStorageService,
    MediaUnlockService,
  ],
  exports: [mediaAddonProvider],
})
export class AddonMediaModule {}
