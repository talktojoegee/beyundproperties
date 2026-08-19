import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ADDON_SLUGS } from '@saas/constants';
import { Prisma, PrismaService } from '@saas/database';
import { AddonEntitlementService } from '@saas/marketplace';
import {
  ApproveWorkflowRequestInput,
  CancelWorkflowRequestInput,
  ClarificationWorkflowRequestInput,
  DelegateWorkflowRequestInput,
  FinalApproveWorkflowRequestInput,
  ReassignWorkflowRequestInput,
  RejectWorkflowRequestInput,
  ReturnWorkflowRequestInput,
  SubmitWorkflowRequestInput,
} from '@saas/validation';
import {
  canActOnWorkflowApproval,
  canCancelWorkflowRequest,
} from '../domain/workflow-transitions';
import { parseWorkflowRules } from '../domain/workflow-rules';
import { FinancialWorkflowIntegration } from './integrations/financial-workflow.integration';
import { WorkflowAuditService } from './workflow-audit.service';
import { WorkflowAuthorizationService } from './workflow-authorization.service';
import { WorkflowRequestService } from './workflow-request.service';

type TransactionClient = Prisma.TransactionClient;

@Injectable()
export class WorkflowApprovalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requests: WorkflowRequestService,
    private readonly authorization: WorkflowAuthorizationService,
    private readonly audit: WorkflowAuditService,
    private readonly financial: FinancialWorkflowIntegration,
    private readonly entitlement: AddonEntitlementService,
  ) {}

  async submit(
    tenantId: string,
    requestId: string,
    userId: string,
    input: SubmitWorkflowRequestInput,
  ) {
    const request = await this.requests.requireRequest(tenantId, requestId);
    const membership = await this.requests.requireMembership(tenantId, userId);
    const actorEmployee = await this.requests.findEmployeeForUser(
      tenantId,
      userId,
    );

    if (membership.id !== request.requesterMembershipId) {
      throw new ForbiddenException('Only the requester can submit this request');
    }

    if (!['draft', 'returned'].includes(request.status)) {
      throw new BadRequestException(
        'Only draft or returned requests can be submitted',
      );
    }

    const rules = parseWorkflowRules(request.workflowType.rules);

    if (request.workflowType.requiresAccountingAddon) {
      const accountingAccess = await this.entitlement.hasReadableAddon(
        tenantId,
        ADDON_SLUGS.ACCOUNTING,
      );
      if (!accountingAccess) {
        throw new BadRequestException(
          'This workflow type requires the Accounting addon. Subscribe to Accounting or save the request as a draft until Accounting is available.',
        );
      }
    }

    const firstAssigneeEmployeeId = input.firstAssigneeEmployeeId ?? null;
    if (!firstAssigneeEmployeeId) {
      throw new BadRequestException(
        'A first approver is required when submitting this request',
      );
    }

    if (!rules.requesterCanChooseFirstApprover) {
      throw new BadRequestException(
        'This workflow type does not allow choosing the first approver',
      );
    }

    await this.requests.requireEmployee(tenantId, firstAssigneeEmployeeId);
    this.authorization.assertAssigneeIsNotRequester({
      rules,
      assigneeEmployeeId: firstAssigneeEmployeeId,
      requesterEmployeeId: request.requesterEmployeeId ?? actorEmployee?.id,
      actorEmployeeId: actorEmployee?.id,
    });

    if (rules.commentsMandatory && !input.comment?.trim()) {
      throw new BadRequestException('A comment is required for this workflow');
    }

    await this.prisma.$transaction(async (tx) => {
      const stepCount = await tx.workflowStep.count({ where: { requestId } });
      const step = await tx.workflowStep.create({
        data: {
          requestId,
          stepOrder: stepCount + 1,
          status: 'active',
          assigneeEmployeeId: firstAssigneeEmployeeId,
        },
      });

      await this.updateRequestWithLock(tx, requestId, input.lockVersion, {
        status: 'pending_approval',
        submittedAt: request.submittedAt ?? new Date(),
        currentStepId: step.id,
        currentAssigneeEmployeeId: firstAssigneeEmployeeId,
        ...(request.status === 'returned'
          ? { version: { increment: 1 } }
          : {}),
      });

      await this.audit.recordAction(tx, {
        tenantId,
        requestId,
        stepId: step.id,
        actionType: request.status === 'returned' ? 'resubmit' : 'submit',
        actorMembershipId: membership.id,
        actorEmployeeId: actorEmployee?.id ?? null,
        previousStatus: request.status,
        newStatus: 'pending_approval',
        comment: input.comment ?? null,
        nextAssigneeEmployeeId: firstAssigneeEmployeeId,
        idempotencyKey: input.idempotencyKey ?? null,
      });
    });

    return this.requests.getRequest(tenantId, requestId);
  }

  async approve(
    tenantId: string,
    requestId: string,
    userId: string,
    input: ApproveWorkflowRequestInput,
  ) {
    const context = await this.loadApprovalContext(tenantId, requestId, userId);
    const { request, membership, actorEmployee, rules } = context;

    if (!input.nextAssigneeEmployeeId) {
      throw new BadRequestException(
        'Select the next approver or use final approval instead',
      );
    }

    if (!rules.approverCanChooseNext) {
      throw new BadRequestException(
        'This workflow type does not allow choosing the next approver',
      );
    }

    await this.requests.requireEmployee(
      tenantId,
      input.nextAssigneeEmployeeId,
    );
    this.authorization.assertAssigneeIsNotRequester({
      rules,
      assigneeEmployeeId: input.nextAssigneeEmployeeId,
      requesterEmployeeId: request.requesterEmployeeId,
      actorEmployeeId: actorEmployee?.id,
    });

    this.authorization.assertSegregationOfDuties({
      rules,
      action: 'approve',
      actorEmployeeId: actorEmployee?.id,
      requesterEmployeeId: request.requesterEmployeeId,
    });

    if (request.amount && actorEmployee) {
      await this.authorization.assertWithinAuthorizationLimit(
        tenantId,
        actorEmployee.id,
        request.workflowTypeId,
        Number(request.amount),
        request.currency,
      );
    }

    if (rules.commentsMandatory && !input.comment?.trim()) {
      throw new BadRequestException('A comment is required for approval');
    }

    await this.prisma.$transaction(async (tx) => {
      const activeStep = await this.requireActiveStep(tx, request);
      await tx.workflowStep.update({
        where: { id: activeStep.id },
        data: {
          status: 'completed',
          completedAt: new Date(),
        },
      });

      const stepCount = await tx.workflowStep.count({ where: { requestId } });
      if (stepCount >= rules.maxApprovalStages) {
        throw new BadRequestException(
          'Maximum approval stages reached for this request',
        );
      }

      const nextStep = await tx.workflowStep.create({
        data: {
          requestId,
          stepOrder: stepCount + 1,
          status: 'active',
          assigneeEmployeeId: input.nextAssigneeEmployeeId!,
        },
      });

      await this.updateRequestWithLock(tx, requestId, input.lockVersion, {
        status: 'pending_approval',
        currentStepId: nextStep.id,
        currentAssigneeEmployeeId: input.nextAssigneeEmployeeId,
      });

      await this.audit.recordAction(tx, {
        tenantId,
        requestId,
        stepId: activeStep.id,
        actionType: 'approve',
        actorMembershipId: membership.id,
        actorEmployeeId: actorEmployee?.id ?? null,
        previousStatus: request.status,
        newStatus: 'pending_approval',
        comment: input.comment ?? null,
        nextAssigneeEmployeeId: input.nextAssigneeEmployeeId,
        idempotencyKey: input.idempotencyKey ?? null,
      });
    });

    return this.requests.getRequest(tenantId, requestId);
  }

  async finalApprove(
    tenantId: string,
    requestId: string,
    userId: string,
    input: FinalApproveWorkflowRequestInput,
  ) {
    const context = await this.loadApprovalContext(tenantId, requestId, userId);
    const { request, membership, actorEmployee, rules } = context;

    this.authorization.assertSegregationOfDuties({
      rules,
      action: 'final_approve',
      actorEmployeeId: actorEmployee?.id,
      requesterEmployeeId: request.requesterEmployeeId,
    });

    if (request.amount && actorEmployee) {
      await this.authorization.assertWithinAuthorizationLimit(
        tenantId,
        actorEmployee.id,
        request.workflowTypeId,
        Number(request.amount),
        request.currency,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      const activeStep = await this.requireActiveStep(tx, request);
      await tx.workflowStep.update({
        where: { id: activeStep.id },
        data: {
          status: 'completed',
          completedAt: new Date(),
        },
      });

      await this.updateRequestWithLock(tx, requestId, input.lockVersion, {
        status: 'finally_approved',
        finallyApprovedAt: new Date(),
        currentStepId: null,
        currentAssigneeEmployeeId: null,
        financialStatus: request.requiresFinancialProcessing
          ? 'pending_accounting'
          : 'not_required',
      });

      await this.audit.recordAction(tx, {
        tenantId,
        requestId,
        stepId: activeStep.id,
        actionType: 'final_approve',
        actorMembershipId: membership.id,
        actorEmployeeId: actorEmployee?.id ?? null,
        previousStatus: request.status,
        newStatus: 'finally_approved',
        comment: input.comment ?? null,
        idempotencyKey: input.idempotencyKey ?? null,
      });

      const updatedRequest = await tx.workflowRequest.findFirstOrThrow({
        where: { id: requestId },
      });
      await this.financial.onFinallyApproved(tx, updatedRequest);
    });

    return this.requests.getRequest(tenantId, requestId);
  }

  async reject(
    tenantId: string,
    requestId: string,
    userId: string,
    input: RejectWorkflowRequestInput,
  ) {
    const context = await this.loadApprovalContext(tenantId, requestId, userId);
    const { request, membership, actorEmployee, rules } = context;

    if (!rules.allowReject) {
      throw new BadRequestException('Reject is not allowed for this workflow');
    }

    if (!input.reason?.trim()) {
      throw new BadRequestException('A rejection reason is required');
    }

    await this.prisma.$transaction(async (tx) => {
      const activeStep = await this.requireActiveStep(tx, request);
      await tx.workflowStep.update({
        where: { id: activeStep.id },
        data: {
          status: 'rejected',
          completedAt: new Date(),
        },
      });

      await this.updateRequestWithLock(tx, requestId, input.lockVersion, {
        status: 'rejected',
        currentStepId: null,
        currentAssigneeEmployeeId: null,
      });

      await this.audit.recordAction(tx, {
        tenantId,
        requestId,
        stepId: activeStep.id,
        actionType: 'reject',
        actorMembershipId: membership.id,
        actorEmployeeId: actorEmployee?.id ?? null,
        previousStatus: request.status,
        newStatus: 'rejected',
        reason: input.reason,
        idempotencyKey: input.idempotencyKey ?? null,
      });
    });

    return this.requests.getRequest(tenantId, requestId);
  }

  async returnRequest(
    tenantId: string,
    requestId: string,
    userId: string,
    input: ReturnWorkflowRequestInput,
  ) {
    const context = await this.loadApprovalContext(tenantId, requestId, userId);
    const { request, membership, actorEmployee, rules } = context;

    if (!rules.allowReturn) {
      throw new BadRequestException('Return is not allowed for this workflow');
    }

    if (!input.reason?.trim()) {
      throw new BadRequestException('A return reason is required');
    }

    await this.prisma.$transaction(async (tx) => {
      const activeStep = await this.requireActiveStep(tx, request);
      await tx.workflowStep.update({
        where: { id: activeStep.id },
        data: {
          status: 'returned',
          completedAt: new Date(),
        },
      });

      await this.updateRequestWithLock(tx, requestId, input.lockVersion, {
        status: 'returned',
        currentStepId: null,
        currentAssigneeEmployeeId: null,
      });

      await this.audit.recordAction(tx, {
        tenantId,
        requestId,
        stepId: activeStep.id,
        actionType: 'return',
        actorMembershipId: membership.id,
        actorEmployeeId: actorEmployee?.id ?? null,
        previousStatus: request.status,
        newStatus: 'returned',
        reason: input.reason,
        idempotencyKey: input.idempotencyKey ?? null,
      });
    });

    return this.requests.getRequest(tenantId, requestId);
  }

  async cancel(
    tenantId: string,
    requestId: string,
    userId: string,
    input: CancelWorkflowRequestInput,
  ) {
    const request = await this.requests.requireRequest(tenantId, requestId);
    const membership = await this.requests.requireMembership(tenantId, userId);
    const actorEmployee = await this.requests.findEmployeeForUser(
      tenantId,
      userId,
    );
    const rules = parseWorkflowRules(request.workflowType.rules);

    if (!canCancelWorkflowRequest(request.status)) {
      throw new BadRequestException('This request cannot be cancelled');
    }

    if (
      request.status === 'pending_approval' &&
      membership.id !== request.requesterMembershipId
    ) {
      throw new ForbiddenException('Only the requester can cancel this request');
    }

    if (
      membership.id === request.requesterMembershipId &&
      !rules.allowCancelByRequester
    ) {
      throw new BadRequestException(
        'Requester cancellation is not allowed for this workflow type',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      if (request.currentStepId) {
        await tx.workflowStep.update({
          where: { id: request.currentStepId },
          data: {
            status: 'skipped',
            completedAt: new Date(),
          },
        });
      }

      await this.updateRequestWithLock(tx, requestId, input.lockVersion, {
        status: 'cancelled',
        currentStepId: null,
        currentAssigneeEmployeeId: null,
      });

      await this.audit.recordAction(tx, {
        tenantId,
        requestId,
        stepId: request.currentStepId,
        actionType: 'cancel',
        actorMembershipId: membership.id,
        actorEmployeeId: actorEmployee?.id ?? null,
        previousStatus: request.status,
        newStatus: 'cancelled',
        reason: input.reason ?? null,
        idempotencyKey: input.idempotencyKey ?? null,
      });
    });

    return this.requests.getRequest(tenantId, requestId);
  }

  async requestClarification(
    tenantId: string,
    requestId: string,
    userId: string,
    input: ClarificationWorkflowRequestInput,
  ) {
    const context = await this.loadApprovalContext(tenantId, requestId, userId);
    const { request, membership, actorEmployee } = context;

    await this.prisma.$transaction(async (tx) => {
      const activeStep = await this.requireActiveStep(tx, request);

      await this.updateRequestWithLock(tx, requestId, input.lockVersion, {});

      await this.audit.recordAction(tx, {
        tenantId,
        requestId,
        stepId: activeStep.id,
        actionType: 'request_clarification',
        actorMembershipId: membership.id,
        actorEmployeeId: actorEmployee?.id ?? null,
        previousStatus: request.status,
        newStatus: request.status,
        comment: input.comment,
        idempotencyKey: input.idempotencyKey ?? null,
      });
    });

    return this.requests.getRequest(tenantId, requestId);
  }

  async delegate(
    tenantId: string,
    requestId: string,
    userId: string,
    input: DelegateWorkflowRequestInput,
  ) {
    const context = await this.loadApprovalContext(tenantId, requestId, userId);
    const { request, membership, actorEmployee, rules } = context;

    if (!rules.allowDelegation) {
      throw new BadRequestException('Delegation is not allowed for this workflow');
    }

    await this.requests.requireEmployee(tenantId, input.delegateEmployeeId);

    await this.prisma.$transaction(async (tx) => {
      const activeStep = await this.requireActiveStep(tx, request);

      await tx.workflowStep.update({
        where: { id: activeStep.id },
        data: {
          status: 'delegated',
          assigneeEmployeeId: input.delegateEmployeeId,
        },
      });

      await this.updateRequestWithLock(tx, requestId, input.lockVersion, {
        currentAssigneeEmployeeId: input.delegateEmployeeId,
      });

      await this.audit.recordAction(tx, {
        tenantId,
        requestId,
        stepId: activeStep.id,
        actionType: 'delegate',
        actorMembershipId: membership.id,
        actorEmployeeId: actorEmployee?.id ?? null,
        previousStatus: request.status,
        newStatus: request.status,
        reason: input.reason ?? null,
        nextAssigneeEmployeeId: input.delegateEmployeeId,
        idempotencyKey: input.idempotencyKey ?? null,
      });
    });

    return this.requests.getRequest(tenantId, requestId);
  }

  async reassign(
    tenantId: string,
    requestId: string,
    userId: string,
    input: ReassignWorkflowRequestInput,
  ) {
    const request = await this.requests.requireRequest(tenantId, requestId);
    const membership = await this.requests.requireMembership(tenantId, userId);
    const actorEmployee = await this.requests.findEmployeeForUser(
      tenantId,
      userId,
    );
    const rules = parseWorkflowRules(request.workflowType.rules);

    if (!rules.allowReassignment) {
      throw new BadRequestException(
        'Reassignment is not allowed for this workflow',
      );
    }

    if (!canActOnWorkflowApproval(request.status)) {
      throw new BadRequestException('Request is not pending approval');
    }

    await this.requests.requireEmployee(tenantId, input.assigneeEmployeeId);

    await this.prisma.$transaction(async (tx) => {
      const activeStep = await this.requireActiveStep(tx, request);

      await tx.workflowStep.update({
        where: { id: activeStep.id },
        data: {
          assigneeEmployeeId: input.assigneeEmployeeId,
        },
      });

      await this.updateRequestWithLock(tx, requestId, input.lockVersion, {
        currentAssigneeEmployeeId: input.assigneeEmployeeId,
      });

      await this.audit.recordAction(tx, {
        tenantId,
        requestId,
        stepId: activeStep.id,
        actionType: 'reassign',
        actorMembershipId: membership.id,
        actorEmployeeId: actorEmployee?.id ?? null,
        previousStatus: request.status,
        newStatus: request.status,
        reason: input.reason ?? null,
        nextAssigneeEmployeeId: input.assigneeEmployeeId,
        idempotencyKey: input.idempotencyKey ?? null,
      });
    });

    return this.requests.getRequest(tenantId, requestId);
  }

  private async loadApprovalContext(
    tenantId: string,
    requestId: string,
    userId: string,
  ) {
    const request = await this.requests.requireRequest(tenantId, requestId);
    const membership = await this.requests.requireMembership(tenantId, userId);
    const actorEmployee = await this.requests.findEmployeeForUser(
      tenantId,
      userId,
    );
    const rules = parseWorkflowRules(request.workflowType.rules);

    if (!canActOnWorkflowApproval(request.status)) {
      throw new BadRequestException('Request is not pending approval');
    }

    if (!actorEmployee) {
      throw new ForbiddenException(
        'An employee profile is required to act on approvals',
      );
    }

    await this.assertCurrentAssignee(request, actorEmployee.id);

    return { request, membership, actorEmployee, rules };
  }

  private async assertCurrentAssignee(
    request: {
      currentAssigneeEmployeeId: string | null;
      tenantId: string;
      workflowTypeId: string;
      departmentId: string | null;
    },
    actorEmployeeId: string,
  ) {
    if (!request.currentAssigneeEmployeeId) {
      throw new ForbiddenException('You are not the current assignee');
    }

    const effective = await this.authorization.resolveEffectiveAssignee(
      request.tenantId,
      request.currentAssigneeEmployeeId,
      request.workflowTypeId,
      request.departmentId,
    );

    if (effective.employeeId !== actorEmployeeId) {
      throw new ForbiddenException('You are not the current assignee');
    }
  }

  private async updateRequestWithLock(
    tx: TransactionClient,
    requestId: string,
    lockVersion: number,
    data: Prisma.WorkflowRequestUncheckedUpdateInput,
  ) {
    const result = await tx.workflowRequest.updateMany({
      where: { id: requestId, lockVersion },
      data: {
        ...data,
        lockVersion: lockVersion + 1,
      },
    });

    if (result.count === 0) {
      throw new ConflictException(
        'This request has already been processed by another user',
      );
    }
  }

  private async requireActiveStep(
    tx: TransactionClient,
    request: { id: string; currentStepId: string | null },
  ) {
    const step = request.currentStepId
      ? await tx.workflowStep.findFirst({
          where: { id: request.currentStepId, requestId: request.id },
        })
      : null;

    if (!step) {
      throw new BadRequestException('No active approval step found');
    }

    return step;
  }
}
