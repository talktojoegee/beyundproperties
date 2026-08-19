import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AuthenticatedUser } from '@saas/domain-identity';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  ApproveWorkflowRequestInput,
  CancelWorkflowRequestInput,
  ClarificationWorkflowRequestInput,
  CreateWorkflowAuthorizationLimitInput,
  CreateWorkflowDelegationInput,
  CreateWorkflowRequestInput,
  CreateWorkflowTypeInput,
  DelegateWorkflowRequestInput,
  FinalApproveWorkflowRequestInput,
  ListEligibleApproversInput,
  ReassignWorkflowRequestInput,
  RejectWorkflowRequestInput,
  ReturnWorkflowRequestInput,
  SubmitWorkflowRequestInput,
  UpdateWorkflowRequestInput,
  UpdateWorkflowTypeInput,
  approveWorkflowRequestSchema,
  cancelWorkflowRequestSchema,
  clarificationWorkflowRequestSchema,
  createWorkflowAuthorizationLimitSchema,
  createWorkflowDelegationSchema,
  createWorkflowRequestSchema,
  createWorkflowTypeSchema,
  delegateWorkflowRequestSchema,
  finalApproveWorkflowRequestSchema,
  listEligibleApproversSchema,
  listWorkflowRequestsSchema,
  listWorkflowTypesSchema,
  reassignWorkflowRequestSchema,
  rejectWorkflowRequestSchema,
  returnWorkflowRequestSchema,
  submitWorkflowRequestSchema,
  updateWorkflowRequestSchema,
  updateWorkflowTypeSchema,
} from '@saas/validation';
import { WorkflowApprovalService } from '../application/workflow-approval.service';
import { WorkflowAttachmentService } from '../application/workflow-attachment.service';
import { WorkflowAuditService } from '../application/workflow-audit.service';
import { WorkflowAuthorizationService } from '../application/workflow-authorization.service';
import { WorkflowRequestService } from '../application/workflow-request.service';
import { WorkflowTypeService } from '../application/workflow-type.service';
import { WORKFLOW_PERMISSIONS } from '../workflow.addon';

@Controller('workflow')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.WORKFLOW)
export class WorkflowController {
  constructor(
    private readonly types: WorkflowTypeService,
    private readonly requests: WorkflowRequestService,
    private readonly approvals: WorkflowApprovalService,
    private readonly attachments: WorkflowAttachmentService,
    private readonly authorization: WorkflowAuthorizationService,
    private readonly audit: WorkflowAuditService,
  ) {}

  @Get('overview')
  @RequirePermissions(WORKFLOW_PERMISSIONS.READ)
  overview(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.requests.getOverview(tenant.tenantId!, user.userId);
  }

  @Get('types')
  @RequirePermissions(WORKFLOW_PERMISSIONS.READ)
  listTypes(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listWorkflowTypesSchema.parse(query);
    return this.types.listTypes(
      tenant.tenantId!,
      parsed.includeInactive === true,
    );
  }

  @Get('types/:id')
  @RequirePermissions(WORKFLOW_PERMISSIONS.READ)
  getType(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.types.getType(tenant.tenantId!, id);
  }

  @Post('types')
  @RequirePermissions(WORKFLOW_PERMISSIONS.MANAGE_TYPES)
  createType(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createWorkflowTypeSchema))
    body: CreateWorkflowTypeInput,
  ) {
    return this.types.createType(tenant.tenantId!, body);
  }

  @Patch('types/:id')
  @RequirePermissions(WORKFLOW_PERMISSIONS.MANAGE_TYPES)
  updateType(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateWorkflowTypeSchema))
    body: UpdateWorkflowTypeInput,
  ) {
    return this.types.updateType(tenant.tenantId!, id, body);
  }

  @Get('authorization-limits')
  @RequirePermissions(WORKFLOW_PERMISSIONS.MANAGE_AUTHORIZATION)
  authorizationLimits(@CurrentTenant() tenant: TenantContextData) {
    return this.authorization.listAuthorizationLimits(tenant.tenantId!);
  }

  @Post('authorization-limits')
  @RequirePermissions(WORKFLOW_PERMISSIONS.MANAGE_AUTHORIZATION)
  createAuthorizationLimit(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createWorkflowAuthorizationLimitSchema))
    body: CreateWorkflowAuthorizationLimitInput,
  ) {
    return this.authorization.createAuthorizationLimit(tenant.tenantId!, body);
  }

  @Get('delegations')
  @RequirePermissions(WORKFLOW_PERMISSIONS.MANAGE_AUTHORIZATION)
  delegations(@CurrentTenant() tenant: TenantContextData) {
    return this.authorization.listDelegations(tenant.tenantId!);
  }

  @Post('delegations')
  @RequirePermissions(WORKFLOW_PERMISSIONS.MANAGE_AUTHORIZATION)
  createDelegation(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createWorkflowDelegationSchema))
    body: CreateWorkflowDelegationInput,
  ) {
    return this.authorization.createDelegation(tenant.tenantId!, body);
  }

  @Get('requests')
  @RequirePermissions(WORKFLOW_PERMISSIONS.READ)
  listRequests(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listWorkflowRequestsSchema.parse(query);
    return this.requests.listRequests(
      tenant.tenantId!,
      parsed,
      user.userId,
      true,
    );
  }

  @Post('requests')
  @RequirePermissions(WORKFLOW_PERMISSIONS.CREATE)
  createRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createWorkflowRequestSchema))
    body: CreateWorkflowRequestInput,
  ) {
    return this.requests.createRequest(tenant.tenantId!, user.userId, body);
  }

  @Get('requests/:id')
  @RequirePermissions(WORKFLOW_PERMISSIONS.READ)
  getRequest(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.requests.getRequest(tenant.tenantId!, id);
  }

  @Patch('requests/:id')
  @RequirePermissions(WORKFLOW_PERMISSIONS.CREATE)
  updateRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateWorkflowRequestSchema))
    body: UpdateWorkflowRequestInput,
  ) {
    return this.requests.updateRequest(
      tenant.tenantId!,
      id,
      user.userId,
      body,
    );
  }

  @Post('requests/:id/submit')
  @RequirePermissions(WORKFLOW_PERMISSIONS.SUBMIT)
  submitRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(submitWorkflowRequestSchema))
    body: SubmitWorkflowRequestInput,
  ) {
    return this.approvals.submit(tenant.tenantId!, id, user.userId, body);
  }

  @Post('requests/:id/cancel')
  @RequirePermissions(WORKFLOW_PERMISSIONS.CREATE)
  cancelRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(cancelWorkflowRequestSchema))
    body: CancelWorkflowRequestInput,
  ) {
    return this.approvals.cancel(tenant.tenantId!, id, user.userId, body);
  }

  @Post('requests/:id/attachments')
  @RequirePermissions(WORKFLOW_PERMISSIONS.CREATE)
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadAttachments(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFiles()
    files: Array<{
      buffer: Buffer;
      mimetype: string;
      size: number;
      originalname: string;
    }> = [],
  ) {
    return this.attachments.uploadAttachments(
      tenant.tenantId!,
      id,
      user.userId,
      files ?? [],
    );
  }

  @Delete('requests/:id/attachments/:attachmentId')
  @RequirePermissions(WORKFLOW_PERMISSIONS.CREATE)
  deleteAttachment(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
  ) {
    return this.attachments.deleteAttachment(
      tenant.tenantId!,
      id,
      attachmentId,
      user.userId,
    );
  }

  @Get('requests/:id/chain')
  @RequirePermissions(WORKFLOW_PERMISSIONS.READ)
  requestChain(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.requests.getChain(tenant.tenantId!, id);
  }

  @Get('requests/:id/audit')
  @RequirePermissions(WORKFLOW_PERMISSIONS.VIEW_AUDIT)
  requestAudit(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.audit.listActions(tenant.tenantId!, id);
  }

  @Get('pending-approvals')
  @RequirePermissions(WORKFLOW_PERMISSIONS.APPROVE)
  pendingApprovals(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listWorkflowRequestsSchema.parse({
      ...query,
      pendingApprovals: 'true',
    });
    return this.requests.listRequests(
      tenant.tenantId!,
      parsed,
      user.userId,
      false,
    );
  }

  @Get('eligible-approvers')
  @RequirePermissions(WORKFLOW_PERMISSIONS.APPROVE)
  async eligibleApprovers(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listEligibleApproversSchema.parse(query);
    const excludeEmployeeIds: string[] = [];
    const actorEmployee = await this.requests.findEmployeeForUser(
      tenant.tenantId!,
      user.userId,
    );
    if (actorEmployee?.id) {
      excludeEmployeeIds.push(actorEmployee.id);
    }
    if (parsed.requestId) {
      const request = await this.requests.getRequest(
        tenant.tenantId!,
        parsed.requestId,
      );
      if (request.requesterEmployeeId) {
        excludeEmployeeIds.push(request.requesterEmployeeId);
      }
    }
    return this.authorization.findEligibleApprovers(
      tenant.tenantId!,
      parsed,
      excludeEmployeeIds,
    );
  }

  @Post('requests/:id/approve')
  @RequirePermissions(WORKFLOW_PERMISSIONS.APPROVE)
  approveRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(approveWorkflowRequestSchema))
    body: ApproveWorkflowRequestInput,
  ) {
    return this.approvals.approve(tenant.tenantId!, id, user.userId, body);
  }

  @Post('requests/:id/final-approve')
  @RequirePermissions(WORKFLOW_PERMISSIONS.FINAL_APPROVE)
  finalApproveRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(finalApproveWorkflowRequestSchema))
    body: FinalApproveWorkflowRequestInput,
  ) {
    return this.approvals.finalApprove(tenant.tenantId!, id, user.userId, body);
  }

  @Post('requests/:id/reject')
  @RequirePermissions(WORKFLOW_PERMISSIONS.REJECT)
  rejectRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(rejectWorkflowRequestSchema))
    body: RejectWorkflowRequestInput,
  ) {
    return this.approvals.reject(tenant.tenantId!, id, user.userId, body);
  }

  @Post('requests/:id/return')
  @RequirePermissions(WORKFLOW_PERMISSIONS.RETURN)
  returnRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(returnWorkflowRequestSchema))
    body: ReturnWorkflowRequestInput,
  ) {
    return this.approvals.returnRequest(
      tenant.tenantId!,
      id,
      user.userId,
      body,
    );
  }

  @Post('requests/:id/clarification')
  @RequirePermissions(WORKFLOW_PERMISSIONS.APPROVE)
  clarificationRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(clarificationWorkflowRequestSchema))
    body: ClarificationWorkflowRequestInput,
  ) {
    return this.approvals.requestClarification(
      tenant.tenantId!,
      id,
      user.userId,
      body,
    );
  }

  @Post('requests/:id/delegate')
  @RequirePermissions(WORKFLOW_PERMISSIONS.DELEGATE)
  delegateRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(delegateWorkflowRequestSchema))
    body: DelegateWorkflowRequestInput,
  ) {
    return this.approvals.delegate(tenant.tenantId!, id, user.userId, body);
  }

  @Post('requests/:id/reassign')
  @RequirePermissions(WORKFLOW_PERMISSIONS.REASSIGN)
  reassignRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(reassignWorkflowRequestSchema))
    body: ReassignWorkflowRequestInput,
  ) {
    return this.approvals.reassign(tenant.tenantId!, id, user.userId, body);
  }
}
