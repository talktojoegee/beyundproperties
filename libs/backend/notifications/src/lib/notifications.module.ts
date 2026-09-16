import { Module, forwardRef } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { EmailTemplateService } from './application/email-template.service';
import { InAppNotificationService } from './application/in-app-notification.service';
import { TransactionalEmailService } from './application/transactional-email.service';
import { PlatformEmailController } from './presentation/platform-email.controller';

@Module({
  imports: [forwardRef(() => AuthModule)],
  controllers: [PlatformEmailController],
  providers: [
    EmailTemplateService,
    TransactionalEmailService,
    InAppNotificationService,
  ],
  exports: [
    TransactionalEmailService,
    EmailTemplateService,
    InAppNotificationService,
  ],
})
export class NotificationsModule {}
