import { z } from 'zod';
import { optionalQueryBoolean } from './crm.schemas';
import { paginationSchema } from './property.schemas';

export const workflowRequestStatusEnum = z.enum([
  'draft',
  'submitted',
  'pending_approval',
  'returned',
  'rejected',
  'approved',
  'finally_approved',
  'cancelled',
  'expired',
  'on_hold',
  'processing',
  'completed',
]);

export const workflowRoutingModeEnum = z.enum([
  'dynamic',
  'configured',
  'conditional',
]);

export const workflowRulesSchema = z
  .object({
    requesterCanChooseFirstApprover: z.boolean().optional(),
    approverCanChooseNext: z.boolean().optional(),
    requiresFinalApproval: z.boolean().optional(),
    allowReject: z.boolean().optional(),
    allowReturn: z.boolean().optional(),
    allowDelegation: z.boolean().optional(),
    allowReassignment: z.boolean().optional(),
    commentsMandatory: z.boolean().optional(),
    attachmentsMandatory: z.boolean().optional(),
    allowCancelByRequester: z.boolean().optional(),
    preventSelfApproval: z.boolean().optional(),
    preventRequesterFinalApproval: z.boolean().optional(),
    preventConsecutiveSameApprover: z.boolean().optional(),
    maxApprovalStages: z.coerce.number().int().min(1).max(50).optional(),
  })
  .partial();

export const listWorkflowTypesSchema = z.object({
  includeInactive: optionalQueryBoolean,
});

export const createWorkflowTypeSchema = z.object({
  code: z.string().min(1).max(80),
  name: z.string().min(1).max(255),
  description: z.string().max(5000).optional().nullable(),
  category: z.string().max(100).optional().nullable(),
  isActive: z.boolean().optional(),
  routingMode: workflowRoutingModeEnum.optional(),
  referencePrefix: z.string().min(1).max(20),
  requiresFinancialProcessing: z.boolean().optional(),
  requiresAccountingAddon: z.boolean().optional(),
  rules: workflowRulesSchema.optional(),
});

export const updateWorkflowTypeSchema = createWorkflowTypeSchema.partial();

export const listWorkflowRequestsSchema = paginationSchema.extend({
  status: workflowRequestStatusEnum.optional(),
  workflowTypeId: z.string().uuid().optional(),
  mine: optionalQueryBoolean,
  pendingApprovals: optionalQueryBoolean,
  actionedByMe: optionalQueryBoolean,
});

export const createWorkflowRequestSchema = z.object({
  workflowTypeId: z.string().uuid(),
  title: z.string().min(1).max(255),
  description: z.string().max(10000).optional().nullable(),
  payload: z.record(z.string(), z.unknown()).optional(),
  amount: z.coerce.number().min(0).optional().nullable(),
  currency: z.string().length(3).optional(),
  departmentId: z.string().uuid().optional().nullable(),
  firstAssigneeEmployeeId: z.string().uuid().optional().nullable(),
});

export const updateWorkflowRequestSchema = createWorkflowRequestSchema
  .omit({ workflowTypeId: true })
  .partial();

export const submitWorkflowRequestSchema = z.object({
  lockVersion: z.coerce.number().int().min(0),
  firstAssigneeEmployeeId: z.string().uuid().optional().nullable(),
  comment: z.string().max(5000).optional().nullable(),
  idempotencyKey: z.string().max(100).optional().nullable(),
});

export const approveWorkflowRequestSchema = z.object({
  lockVersion: z.coerce.number().int().min(0),
  nextAssigneeEmployeeId: z.string().uuid().optional().nullable(),
  comment: z.string().max(5000).optional().nullable(),
  idempotencyKey: z.string().max(100).optional().nullable(),
});

export const finalApproveWorkflowRequestSchema = z.object({
  lockVersion: z.coerce.number().int().min(0),
  comment: z.string().max(5000).optional().nullable(),
  idempotencyKey: z.string().max(100).optional().nullable(),
});

export const rejectWorkflowRequestSchema = z.object({
  lockVersion: z.coerce.number().int().min(0),
  reason: z.string().min(1).max(5000),
  idempotencyKey: z.string().max(100).optional().nullable(),
});

export const returnWorkflowRequestSchema = z.object({
  lockVersion: z.coerce.number().int().min(0),
  reason: z.string().min(1).max(5000),
  idempotencyKey: z.string().max(100).optional().nullable(),
});

export const cancelWorkflowRequestSchema = z.object({
  lockVersion: z.coerce.number().int().min(0),
  reason: z.string().max(5000).optional().nullable(),
  idempotencyKey: z.string().max(100).optional().nullable(),
});

export const clarificationWorkflowRequestSchema = z.object({
  lockVersion: z.coerce.number().int().min(0),
  comment: z.string().min(1).max(5000),
  idempotencyKey: z.string().max(100).optional().nullable(),
});

export const delegateWorkflowRequestSchema = z.object({
  lockVersion: z.coerce.number().int().min(0),
  delegateEmployeeId: z.string().uuid(),
  reason: z.string().max(5000).optional().nullable(),
  idempotencyKey: z.string().max(100).optional().nullable(),
});

export const reassignWorkflowRequestSchema = z.object({
  lockVersion: z.coerce.number().int().min(0),
  assigneeEmployeeId: z.string().uuid(),
  reason: z.string().max(5000).optional().nullable(),
  idempotencyKey: z.string().max(100).optional().nullable(),
});

export const listEligibleApproversSchema = z.object({
  workflowTypeId: z.string().uuid(),
  requestId: z.string().uuid().optional(),
  search: z.string().max(255).optional(),
  amount: z.coerce.number().min(0).optional(),
  currency: z.string().length(3).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const createWorkflowAuthorizationLimitSchema = z.object({
  workflowTypeId: z.string().uuid().optional().nullable(),
  employeeId: z.string().uuid().optional().nullable(),
  roleSlug: z.string().max(100).optional().nullable(),
  designation: z.string().max(255).optional().nullable(),
  departmentId: z.string().uuid().optional().nullable(),
  currency: z.string().length(3).optional(),
  minAmount: z.coerce.number().min(0).optional().nullable(),
  maxAmount: z.coerce.number().min(0).optional().nullable(),
  isUnlimited: z.boolean().optional(),
  effectiveFrom: z.string().date().optional().nullable(),
  effectiveTo: z.string().date().optional().nullable(),
  isActive: z.boolean().optional(),
});

export const createWorkflowDelegationSchema = z.object({
  delegatorEmployeeId: z.string().uuid(),
  delegateEmployeeId: z.string().uuid(),
  workflowTypeId: z.string().uuid().optional().nullable(),
  departmentId: z.string().uuid().optional().nullable(),
  reason: z.string().max(5000).optional().nullable(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  isActive: z.boolean().optional(),
});

export type ListWorkflowTypesInput = z.infer<typeof listWorkflowTypesSchema>;
export type CreateWorkflowTypeInput = z.infer<typeof createWorkflowTypeSchema>;
export type UpdateWorkflowTypeInput = z.infer<typeof updateWorkflowTypeSchema>;
export type ListWorkflowRequestsInput = z.infer<
  typeof listWorkflowRequestsSchema
>;
export type CreateWorkflowRequestInput = z.infer<
  typeof createWorkflowRequestSchema
>;
export type UpdateWorkflowRequestInput = z.infer<
  typeof updateWorkflowRequestSchema
>;
export type SubmitWorkflowRequestInput = z.infer<
  typeof submitWorkflowRequestSchema
>;
export type ApproveWorkflowRequestInput = z.infer<
  typeof approveWorkflowRequestSchema
>;
export type FinalApproveWorkflowRequestInput = z.infer<
  typeof finalApproveWorkflowRequestSchema
>;
export type RejectWorkflowRequestInput = z.infer<
  typeof rejectWorkflowRequestSchema
>;
export type ReturnWorkflowRequestInput = z.infer<
  typeof returnWorkflowRequestSchema
>;
export type CancelWorkflowRequestInput = z.infer<
  typeof cancelWorkflowRequestSchema
>;
export type ClarificationWorkflowRequestInput = z.infer<
  typeof clarificationWorkflowRequestSchema
>;
export type DelegateWorkflowRequestInput = z.infer<
  typeof delegateWorkflowRequestSchema
>;
export type ReassignWorkflowRequestInput = z.infer<
  typeof reassignWorkflowRequestSchema
>;
export type ListEligibleApproversInput = z.infer<
  typeof listEligibleApproversSchema
>;
export type CreateWorkflowAuthorizationLimitInput = z.infer<
  typeof createWorkflowAuthorizationLimitSchema
>;
export type CreateWorkflowDelegationInput = z.infer<
  typeof createWorkflowDelegationSchema
>;
