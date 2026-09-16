import { Module, forwardRef } from '@nestjs/common';
import { InAppNotificationsController } from './presentation/in-app-notifications.controller';
import { NotificationsModule } from './notifications.module';

/**
 * HTTP surface for in-app notifications.
 * Kept on a separate import path (`@saas/notifications/http`) so
 * TenancyModule can import NotificationsModule without loading this controller.
 */
@Module({
  imports: [forwardRef(() => NotificationsModule)],
  controllers: [InAppNotificationsController],
})
export class InAppNotificationsHttpModule {}
