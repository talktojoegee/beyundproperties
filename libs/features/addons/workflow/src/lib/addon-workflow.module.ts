import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { TenancyModule } from '@saas/tenancy';
import { FinancialWorkflowIntegration } from './application/integrations/financial-workflow.integration';
import { WorkflowApprovalService } from './application/workflow-approval.service';
import { WorkflowAttachmentService } from './application/workflow-attachment.service';
import { WorkflowAuditService } from './application/workflow-audit.service';
import { WorkflowAuthorizationService } from './application/workflow-authorization.service';
import { WorkflowDefaultsService } from './application/workflow-defaults.service';
import { WorkflowNumberingService } from './application/workflow-numbering.service';
import { WorkflowRequestService } from './application/workflow-request.service';
import { WorkflowTypeService } from './application/workflow-type.service';
import { WorkflowController } from './presentation/workflow.controller';
import { WorkflowAddon, workflowAddonProvider } from './workflow.addon';

@Module({
  imports: [AuthModule, TenancyModule],
  controllers: [WorkflowController],
  providers: [
    WorkflowAddon,
    workflowAddonProvider,
    WorkflowDefaultsService,
    WorkflowNumberingService,
    WorkflowTypeService,
    WorkflowAuthorizationService,
    WorkflowAuditService,
    WorkflowRequestService,
    WorkflowAttachmentService,
    WorkflowApprovalService,
    FinancialWorkflowIntegration,
  ],
  exports: [workflowAddonProvider, WorkflowApprovalService, WorkflowRequestService],
})
export class AddonWorkflowModule {}
