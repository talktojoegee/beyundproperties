import { Module } from '@nestjs/common';
import { WorkspaceOverviewController } from './workspace-overview.controller';
import { WorkspaceOverviewService } from './workspace-overview.service';

@Module({
  controllers: [WorkspaceOverviewController],
  providers: [WorkspaceOverviewService],
})
export class WorkspaceModule {}
