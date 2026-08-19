import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { EmailTemplateService } from './application/email-template.service';
import { TransactionalEmailService } from './application/transactional-email.service';
import { PlatformEmailController } from './presentation/platform-email.controller';

@Module({
  imports: [AuthModule],
  controllers: [PlatformEmailController],
  providers: [EmailTemplateService, TransactionalEmailService],
  exports: [TransactionalEmailService, EmailTemplateService],
})
export class NotificationsModule {}
