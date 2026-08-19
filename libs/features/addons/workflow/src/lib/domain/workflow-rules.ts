import { DEFAULT_WORKFLOW_RULES } from '@saas/constants';

export interface WorkflowTypeRules {
  requesterCanChooseFirstApprover: boolean;
  approverCanChooseNext: boolean;
  requiresFinalApproval: boolean;
  allowReject: boolean;
  allowReturn: boolean;
  allowDelegation: boolean;
  allowReassignment: boolean;
  commentsMandatory: boolean;
  attachmentsMandatory: boolean;
  allowCancelByRequester: boolean;
  preventSelfApproval: boolean;
  preventRequesterFinalApproval: boolean;
  preventConsecutiveSameApprover: boolean;
  maxApprovalStages: number;
}

function readBoolean(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback;
}

function readNumber(value: unknown, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function parseWorkflowRules(rules: unknown): WorkflowTypeRules {
  const source =
    rules && typeof rules === 'object' && !Array.isArray(rules)
      ? (rules as Record<string, unknown>)
      : {};

  return {
    requesterCanChooseFirstApprover: readBoolean(
      source['requesterCanChooseFirstApprover'],
      DEFAULT_WORKFLOW_RULES.requesterCanChooseFirstApprover,
    ),
    approverCanChooseNext: readBoolean(
      source['approverCanChooseNext'],
      DEFAULT_WORKFLOW_RULES.approverCanChooseNext,
    ),
    requiresFinalApproval: readBoolean(
      source['requiresFinalApproval'],
      DEFAULT_WORKFLOW_RULES.requiresFinalApproval,
    ),
    allowReject: readBoolean(
      source['allowReject'],
      DEFAULT_WORKFLOW_RULES.allowReject,
    ),
    allowReturn: readBoolean(
      source['allowReturn'],
      DEFAULT_WORKFLOW_RULES.allowReturn,
    ),
    allowDelegation: readBoolean(
      source['allowDelegation'],
      DEFAULT_WORKFLOW_RULES.allowDelegation,
    ),
    allowReassignment: readBoolean(
      source['allowReassignment'],
      DEFAULT_WORKFLOW_RULES.allowReassignment,
    ),
    commentsMandatory: readBoolean(
      source['commentsMandatory'],
      DEFAULT_WORKFLOW_RULES.commentsMandatory,
    ),
    attachmentsMandatory: readBoolean(
      source['attachmentsMandatory'],
      DEFAULT_WORKFLOW_RULES.attachmentsMandatory,
    ),
    allowCancelByRequester: readBoolean(
      source['allowCancelByRequester'],
      DEFAULT_WORKFLOW_RULES.allowCancelByRequester,
    ),
    preventSelfApproval: readBoolean(
      source['preventSelfApproval'],
      DEFAULT_WORKFLOW_RULES.preventSelfApproval,
    ),
    preventRequesterFinalApproval: readBoolean(
      source['preventRequesterFinalApproval'],
      DEFAULT_WORKFLOW_RULES.preventRequesterFinalApproval,
    ),
    preventConsecutiveSameApprover: readBoolean(
      source['preventConsecutiveSameApprover'],
      DEFAULT_WORKFLOW_RULES.preventConsecutiveSameApprover,
    ),
    maxApprovalStages: readNumber(
      source['maxApprovalStages'],
      DEFAULT_WORKFLOW_RULES.maxApprovalStages,
    ),
  };
}

export function serializeWorkflowRules(rules: Partial<WorkflowTypeRules>) {
  return {
    ...DEFAULT_WORKFLOW_RULES,
    ...rules,
  };
}
