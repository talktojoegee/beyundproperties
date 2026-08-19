'use client';

import { ADDON_SLUGS, getWorkflowTypeGuidance } from '@saas/constants';
import {
  useAddonAccess,
  useCreateWorkflowRequest,
  useDeleteWorkflowAttachment,
  useSubmitWorkflowRequest,
  useUpdateWorkflowRequest,
  useUploadWorkflowAttachments,
  useWorkflowEligibleApprovers,
  useWorkflowTypes,
} from '@saas/hooks';
import type { WorkflowRequestDetailDto, WorkflowTypeDto } from '@saas/types';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CurrencyInput,
  Input,
  Label,
  RichTextEditor,
  SearchableSelect,
  Textarea,
  cn,
  getCurrencySymbol,
  notifyTransactionError,
  notifyTransactionSuccess,
  parseCurrencyInput,
} from '@saas/ui';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';
import { WorkflowTypeGuidance } from './workflow-type-guidance';
import { WorkflowAttachmentField } from './workflow-attachment-field';
import { workflowErrorMessage } from './workflow-utils';

function isFinancialType(type: WorkflowTypeDto | undefined) {
  return Boolean(type?.requiresFinancialProcessing || type?.requiresAccountingAddon);
}

function toAmountPayload(amount: string): number | null {
  if (!amount.trim()) {
    return null;
  }
  return parseCurrencyInput(amount);
}

function RequiredMark() {
  return (
    <span className="ml-0.5 font-semibold text-rose-600" aria-hidden>
      *
    </span>
  );
}

export function WorkflowRequestForm({
  existing,
}: {
  existing?: WorkflowRequestDetailDto;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedTypeId = searchParams.get('type') ?? '';
  const { data: types } = useWorkflowTypes(false, true);
  const createRequest = useCreateWorkflowRequest();
  const updateRequest = useUpdateWorkflowRequest();
  const submitRequest = useSubmitWorkflowRequest();
  const uploadAttachments = useUploadWorkflowAttachments();
  const deleteAttachment = useDeleteWorkflowAttachment();
  const accounting = useAddonAccess(ADDON_SLUGS.ACCOUNTING);
  const routingRef = useRef<HTMLDivElement>(null);

  const [workflowTypeId, setWorkflowTypeId] = useState(
    existing?.workflowTypeId ?? preselectedTypeId,
  );
  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [amount, setAmount] = useState(existing?.amount ?? '');
  const [currency, setCurrency] = useState(existing?.currency ?? 'NGN');
  const [firstAssigneeId, setFirstAssigneeId] = useState('');
  const [submitComment, setSubmitComment] = useState('');
  const [approverError, setApproverError] = useState<string | null>(null);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [removedAttachmentIds, setRemovedAttachmentIds] = useState<string[]>([]);

  const selectedType = useMemo(
    () => types?.find((type) => type.id === workflowTypeId),
    [types, workflowTypeId],
  );

  const amountValue = toAmountPayload(amount);

  const approverParams = useMemo(
    () =>
      workflowTypeId
        ? {
            workflowTypeId,
            requestId: existing?.id,
            amount: amountValue ?? undefined,
            currency,
            limit: 50,
          }
        : null,
    [amountValue, currency, existing?.id, workflowTypeId],
  );

  const { data: approvers, isLoading: approversLoading } =
    useWorkflowEligibleApprovers(approverParams, Boolean(workflowTypeId));

  const typeOptions = useMemo(
    () =>
      (types ?? [])
        .filter((type) => type.code !== 'LEAVE_REQUEST' && type.isActive)
        .map((type) => ({
          value: type.id,
          label: type.name,
          description:
            getWorkflowTypeGuidance(type.code, type.description) ??
            type.category ??
            type.code,
        })),
    [types],
  );

  const approverOptions = useMemo(
    () =>
      (approvers ?? []).map((item) => ({
        value: item.id,
        label: item.fullName,
        description: [item.jobTitle, item.departmentName]
          .filter(Boolean)
          .join(' · '),
      })),
    [approvers],
  );

  const busy =
    createRequest.isPending ||
    updateRequest.isPending ||
    submitRequest.isPending ||
    uploadAttachments.isPending ||
    deleteAttachment.isPending;

  const existingAttachments = useMemo(
    () =>
      (existing?.attachments ?? []).filter(
        (attachment) => !removedAttachmentIds.includes(attachment.id),
      ),
    [existing?.attachments, removedAttachmentIds],
  );

  async function syncAttachments(requestId: string) {
    for (const attachmentId of removedAttachmentIds) {
      await deleteAttachment.mutateAsync({ requestId, attachmentId });
    }

    if (pendingFiles.length > 0) {
      await uploadAttachments.mutateAsync({ requestId, files: pendingFiles });
    }
  }

  const financialBlocked =
    isFinancialType(selectedType) &&
    !accounting.hasAccess &&
    !accounting.isLoading;

  const selectedApprover = approverOptions.find(
    (option) => option.value === firstAssigneeId,
  );

  function focusRouting(message: string) {
    setApproverError(message);
    routingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function saveDraft() {
    try {
      if (!workflowTypeId || !title.trim()) {
        notifyTransactionError('Workflow type and title are required');
        return;
      }

      if (existing) {
        const updated = await updateRequest.mutateAsync({
          id: existing.id,
          input: {
            title: title.trim(),
            description: description || null,
            amount: amountValue,
            currency,
          },
        });
        await syncAttachments(updated.id);
        notifyTransactionSuccess('Draft saved');
        router.push(`/dashboard/workflow/requests/${updated.id}`);
        return;
      }

      const created = await createRequest.mutateAsync({
        workflowTypeId,
        title: title.trim(),
        description: description || null,
        amount: amountValue,
        currency,
      });
      await syncAttachments(created.id);
      notifyTransactionSuccess('Draft created');
      router.push(`/dashboard/workflow/requests/${created.id}`);
    } catch (error) {
      notifyTransactionError('Could not save request', workflowErrorMessage(error));
    }
  }

  async function saveAndSubmit() {
    setAttemptedSubmit(true);

    if (!workflowTypeId || !title.trim()) {
      notifyTransactionError('Workflow type and title are required');
      return;
    }

    if (!firstAssigneeId) {
      focusRouting('Select the first approver before submitting.');
      notifyTransactionError('First approver is required to submit');
      return;
    }

    try {
      let requestId = existing?.id;
      let lockVersion = existing?.lockVersion ?? 0;

      if (!requestId) {
        const created = await createRequest.mutateAsync({
          workflowTypeId,
          title: title.trim(),
          description: description || null,
          amount: amountValue,
          currency,
        });
        requestId = created.id;
        lockVersion = created.lockVersion;
      } else {
        const updated = await updateRequest.mutateAsync({
          id: requestId,
          input: {
            title: title.trim(),
            description: description || null,
            amount: amountValue,
            currency,
          },
        });
        lockVersion = updated.lockVersion;
      }

      await syncAttachments(requestId);

      await submitRequest.mutateAsync({
        id: requestId,
        input: {
          lockVersion,
          firstAssigneeEmployeeId: firstAssigneeId,
          comment: submitComment.trim() || null,
        },
      });
      notifyTransactionSuccess('Request submitted for approval');
      router.push(`/dashboard/workflow/requests/${requestId}`);
    } catch (error) {
      notifyTransactionError('Could not submit request', workflowErrorMessage(error));
    }
  }

  const showApproverError = Boolean(approverError) && !firstAssigneeId;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <Card>
        <CardHeader
          title={existing ? 'Edit request' : 'New workflow request'}
          description="Fill in the details, choose the first approver, then save as draft or submit."
        />
        <CardBody className="space-y-5">
          <div>
            <Label>
              Workflow type
              <RequiredMark />
            </Label>
            <SearchableSelect
              value={workflowTypeId}
              onChange={setWorkflowTypeId}
              options={typeOptions}
              disabled={Boolean(existing) || busy}
              placeholder="Select workflow type…"
              searchPlaceholder="Search types…"
              emptyMessage="No workflow types configured"
              className="mt-1.5"
            />
            <WorkflowTypeGuidance
              code={selectedType?.code}
              description={selectedType?.description}
            />
          </div>

          <div>
            <Label>
              Title
              <RequiredMark />
            </Label>
            <Input
              className="mt-1.5"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Brief summary of the request"
            />
          </div>

          <RichTextEditor
            label="Description"
            value={description}
            onChange={setDescription}
            placeholder="Provide context, line items, justification, or supporting notes…"
          />

          {selectedType?.requiresFinancialProcessing ? (
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_120px]">
              <div>
                <Label>Amount</Label>
                <CurrencyInput
                  className="mt-1.5"
                  value={amount}
                  onValueChange={(value) =>
                    setAmount(value ? String(value) : '')
                  }
                  currencySymbol={getCurrencySymbol(currency)}
                  placeholder="0"
                />
              </div>
              <div>
                <Label>Currency</Label>
                <Input
                  className="mt-1.5"
                  value={currency}
                  onChange={(event) =>
                    setCurrency(event.target.value.toUpperCase())
                  }
                  maxLength={3}
                  aria-label="Currency code"
                />
              </div>
            </div>
          ) : null}

          {financialBlocked ? (
            <AddonSubscriptionPrompt
              name="Accounting"
              addonSlug={ADDON_SLUGS.ACCOUNTING}
              needsRenewal={accounting.needsRenewal}
              description="This workflow type requires Accounting before it can be submitted. You can still save a draft."
            />
          ) : null}

          <WorkflowAttachmentField
            pendingFiles={pendingFiles}
            onPendingFilesChange={setPendingFiles}
            existingAttachments={existingAttachments}
            onRemoveExisting={(attachmentId) =>
              setRemovedAttachmentIds((current) => [...current, attachmentId])
            }
            disabled={busy}
          />

          <div
            ref={routingRef}
            className={cn(
              'space-y-4 rounded-2xl border p-4',
              showApproverError
                ? 'border-rose-300 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/20'
                : 'border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/40',
            )}
          >
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Route for approval
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Choose who should review this first. Required to submit — drafts
                can skip this.
              </p>
            </div>

            <div>
              <Label htmlFor="workflow-first-approver">
                First approver
                <RequiredMark />
              </Label>
              <SearchableSelect
                id="workflow-first-approver"
                value={firstAssigneeId}
                onChange={(value) => {
                  setFirstAssigneeId(value);
                  setApproverError(null);
                }}
                options={approverOptions}
                disabled={!workflowTypeId || approversLoading || busy}
                placeholder="Select the first officer…"
                searchPlaceholder="Search employees…"
                emptyMessage={
                  !workflowTypeId
                    ? 'Choose a workflow type first'
                    : approversLoading
                      ? 'Loading approvers…'
                      : 'No eligible approvers'
                }
                className={cn(
                  'mt-1.5',
                  showApproverError &&
                    '[&>button]:border-rose-400 [&>button]:ring-2 [&>button]:ring-rose-400/40',
                )}
              />
              {showApproverError ? (
                <p className="mt-1.5 text-sm text-rose-600" role="alert">
                  {approverError}
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-slate-500">
                  This officer receives the request first and can route it onward.
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="workflow-submit-comment">
                Comment for approver
                <span className="ml-1.5 text-xs font-normal text-slate-400">
                  Optional
                </span>
              </Label>
              <Textarea
                id="workflow-submit-comment"
                className="mt-1.5"
                value={submitComment}
                onChange={(event) => setSubmitComment(event.target.value)}
                rows={3}
                placeholder="Add context the first approver should see — justification, urgency, or related references."
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={saveDraft} disabled={busy}>
              Save draft
            </Button>
            <Button
              onClick={saveAndSubmit}
              disabled={busy || financialBlocked || !workflowTypeId || !title.trim()}
            >
              Submit for approval
            </Button>
          </div>
        </CardBody>
      </Card>

      <aside className="lg:sticky lg:top-6 lg:self-start">
        <Card>
          <CardHeader title="Before you submit" />
          <CardBody className="space-y-3 text-sm">
            <ChecklistItem
              done={Boolean(workflowTypeId)}
              label="Workflow type selected"
            />
            <ChecklistItem done={Boolean(title.trim())} label="Title provided" />
            {selectedType?.requiresFinancialProcessing ? (
              <ChecklistItem
                done={amountValue != null && amountValue >= 0 && Boolean(amount)}
                label="Amount entered"
              />
            ) : null}
            <ChecklistItem
              done={Boolean(firstAssigneeId)}
              label="First approver selected"
              emphasize={attemptedSubmit && !firstAssigneeId}
            />
            {selectedApprover ? (
              <p className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
                Routing to{' '}
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {selectedApprover.label}
                </span>
                {selectedApprover.description
                  ? ` · ${selectedApprover.description}`
                  : ''}
              </p>
            ) : null}
          </CardBody>
        </Card>
      </aside>
    </div>
  );
}

function ChecklistItem({
  done,
  label,
  emphasize,
}: {
  done: boolean;
  label: string;
  emphasize?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-2',
        emphasize && !done && 'font-medium text-rose-600',
      )}
    >
      <span
        className={cn(
          'mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px]',
          done
            ? 'bg-emerald-500 text-white'
            : emphasize
              ? 'bg-rose-500 text-white'
              : 'bg-slate-200 text-slate-500 dark:bg-slate-700',
        )}
        aria-hidden
      >
        {done ? '✓' : '!'}
      </span>
      <span className={done ? 'text-slate-600 dark:text-slate-300' : undefined}>
        {label}
      </span>
    </div>
  );
}
