'use client';

import {
  useCreatePayrollTaxRelief,
  useDeletePayrollTaxRelief,
  usePayrollTaxReliefs,
  useUpdatePayrollTaxRelief,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  Badge,
  Button,
  Card,
  CardBody,
  Checkbox,
  EmptyRow,
  Input,
  Label,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { PayrollTaxReliefDto } from '@saas/types';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { PayrollAddonGate } from '../../../../components/payroll/payroll-addon-gate';
import { formatPercent, reliefTypeLabel } from '../../../../lib/payroll-format';

const selectClass =
  'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900';

const inputClass =
  'w-full rounded-md border border-slate-300 px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-900';

const capColumnClass = 'min-w-[9.5rem] whitespace-nowrap';

const capInputClass = `${inputClass} min-w-[9rem]`;

type ReliefFormState = {
  name: string;
  code: string;
  reliefType: string;
  value: string;
  annualCap: string;
  description: string;
  sortOrder: string;
  isActive: boolean;
};

function reliefToForm(relief: PayrollTaxReliefDto): ReliefFormState {
  const isPercent = relief.reliefType.startsWith('percentage');
  return {
    name: relief.name,
    code: relief.code,
    reliefType: relief.reliefType,
    value: String(isPercent ? relief.value * 100 : relief.value),
    annualCap: relief.annualCap == null ? '' : String(relief.annualCap),
    description: relief.description ?? '',
    sortOrder: String(relief.sortOrder),
    isActive: relief.isActive,
  };
}

function formToReliefInput(form: ReliefFormState) {
  const isPercent = form.reliefType.startsWith('percentage');
  return {
    name: form.name,
    code: form.code,
    reliefType: form.reliefType as 'fixed' | 'percentage_gross' | 'percentage_basic',
    value: isPercent ? Number(form.value) / 100 : Number(form.value),
    annualCap: form.annualCap ? Number(form.annualCap) : null,
    description: form.description || undefined,
    sortOrder: Number(form.sortOrder),
    isActive: form.isActive,
  };
}

export default function PayrollTaxReliefsPage() {
  const { data: reliefs, isLoading } = usePayrollTaxReliefs(true);
  const createRelief = useCreatePayrollTaxRelief();
  const updateRelief = useUpdatePayrollTaxRelief();
  const deleteRelief = useDeletePayrollTaxRelief();
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<ReliefFormState | null>(null);
  const [form, setForm] = useState<ReliefFormState>({
    name: '',
    code: '',
    reliefType: 'fixed',
    value: '',
    annualCap: '',
    description: '',
    sortOrder: '0',
    isActive: true,
  });

  function startEdit(relief: PayrollTaxReliefDto) {
    setEditingId(relief.id);
    setEditForm(reliefToForm(relief));
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm(null);
    setError(null);
  }

  async function handleCreate() {
    setError(null);
    try {
      await createRelief.mutateAsync(formToReliefInput(form));
      setForm({
        name: '',
        code: '',
        reliefType: 'fixed',
        value: '',
        annualCap: '',
        description: '',
        sortOrder: '0',
        isActive: true,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add relief');
    }
  }

  async function handleSaveEdit(reliefId: string) {
    if (!editForm) return;
    setError(null);
    try {
      await updateRelief.mutateAsync({
        id: reliefId,
        input: formToReliefInput(editForm),
      });
      cancelEdit();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update relief');
    }
  }

  function formatValue(relief: PayrollTaxReliefDto) {
    if (relief.reliefType === 'fixed') {
      return `₦${relief.value.toLocaleString()}`;
    }
    return formatPercent(relief.value);
  }

  return (
    <PayrollAddonGate
      title="Tax Reliefs & Allowances"
      description="Configure tax-exempt reliefs applied before PAYE"
    >
      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <Card>
          <CardBody className="space-y-3">
            <h3 className="font-semibold">Add Tax Relief</h3>
            <div>
              <Label>Name</Label>
              <Input
                placeholder="Consolidated Relief Allowance"
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
              />
            </div>
            <div>
              <Label>Code</Label>
              <Input
                placeholder="CRA_FIXED"
                value={form.code}
                onChange={(event) =>
                  setForm((current) => ({ ...current, code: event.target.value }))
                }
              />
            </div>
            <div>
              <Label>Type</Label>
              <select
                className={selectClass}
                value={form.reliefType}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    reliefType: event.target.value,
                  }))
                }
              >
                <option value="fixed">Fixed Amount (₦)</option>
                <option value="percentage_gross">% of Gross</option>
                <option value="percentage_basic">% of Basic</option>
              </select>
            </div>
            <div>
              <Label>Value</Label>
              <Input
                type="number"
                placeholder="200000 or 20 for %"
                value={form.value}
                onChange={(event) =>
                  setForm((current) => ({ ...current, value: event.target.value }))
                }
              />
            </div>
            <div>
              <Label>Annual Cap (₦, optional)</Label>
              <Input
                type="number"
                placeholder="500000 (optional)"
                value={form.annualCap}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    annualCap: event.target.value,
                  }))
                }
              />
            </div>
            <div>
              <Label>Sort Order</Label>
              <Input
                type="number"
                placeholder="0"
                value={form.sortOrder}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    sortOrder: event.target.value,
                  }))
                }
              />
            </div>
            <div>
              <Label>Description</Label>
              <textarea
                className={selectClass}
                rows={3}
                placeholder="Legal reference or description…"
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
              />
            </div>
            <Button type="button" onClick={() => void handleCreate()}>
              Add Relief
            </Button>
            {error && !editingId ? (
              <p className="text-sm text-rose-600">{error}</p>
            ) : null}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <Table>
              <thead>
                <tr>
                  <Th>#</Th>
                  <Th>Name</Th>
                  <Th>Code</Th>
                  <Th>Type</Th>
                  <Th>Value</Th>
                  <Th className={capColumnClass}>Cap</Th>
                  <Th>Status</Th>
                  <Th>Actions</Th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <EmptyRow colSpan={8}>Loading reliefs…</EmptyRow>
                ) : reliefs?.length ? (
                  reliefs.map((relief, index) => {
                    const isEditing = editingId === relief.id && editForm;

                    return (
                      <tr key={relief.id}>
                        <Td>
                          {isEditing ? (
                            <input
                              type="number"
                              className={inputClass}
                              value={editForm.sortOrder}
                              onChange={(event) =>
                                setEditForm((current) =>
                                  current
                                    ? { ...current, sortOrder: event.target.value }
                                    : current,
                                )
                              }
                            />
                          ) : (
                            index + 1
                          )}
                        </Td>
                        <Td>
                          {isEditing ? (
                            <div className="space-y-1">
                              <input
                                className={inputClass}
                                value={editForm.name}
                                onChange={(event) =>
                                  setEditForm((current) =>
                                    current
                                      ? { ...current, name: event.target.value }
                                      : current,
                                  )
                                }
                              />
                              <textarea
                                className={inputClass}
                                rows={2}
                                placeholder="Description"
                                value={editForm.description}
                                onChange={(event) =>
                                  setEditForm((current) =>
                                    current
                                      ? { ...current, description: event.target.value }
                                      : current,
                                  )
                                }
                              />
                            </div>
                          ) : (
                            <>
                              <div className="font-medium">{relief.name}</div>
                              {relief.description ? (
                                <div className="text-xs text-slate-500">
                                  {relief.description}
                                </div>
                              ) : null}
                            </>
                          )}
                        </Td>
                        <Td>
                          {isEditing ? (
                            <input
                              className={`${inputClass} font-mono`}
                              value={editForm.code}
                              onChange={(event) =>
                                setEditForm((current) =>
                                  current
                                    ? { ...current, code: event.target.value }
                                    : current,
                                )
                              }
                            />
                          ) : (
                            <span className="font-mono text-rose-600">{relief.code}</span>
                          )}
                        </Td>
                        <Td>
                          {isEditing ? (
                            <select
                              className={inputClass}
                              value={editForm.reliefType}
                              onChange={(event) =>
                                setEditForm((current) =>
                                  current
                                    ? { ...current, reliefType: event.target.value }
                                    : current,
                                )
                              }
                            >
                              <option value="fixed">Fixed (₦)</option>
                              <option value="percentage_gross">% of Gross</option>
                              <option value="percentage_basic">% of Basic</option>
                            </select>
                          ) : (
                            reliefTypeLabel(relief.reliefType)
                          )}
                        </Td>
                        <Td>
                          {isEditing ? (
                            <input
                              type="number"
                              className={inputClass}
                              value={editForm.value}
                              onChange={(event) =>
                                setEditForm((current) =>
                                  current
                                    ? { ...current, value: event.target.value }
                                    : current,
                                )
                              }
                            />
                          ) : (
                            <span className="text-brand-600">{formatValue(relief)}</span>
                          )}
                        </Td>
                        <Td className={capColumnClass}>
                          {isEditing ? (
                            <input
                              type="number"
                              className={capInputClass}
                              placeholder="Optional"
                              value={editForm.annualCap}
                              onChange={(event) =>
                                setEditForm((current) =>
                                  current
                                    ? { ...current, annualCap: event.target.value }
                                    : current,
                                )
                              }
                            />
                          ) : relief.annualCap ? (
                            `₦${relief.annualCap.toLocaleString()}`
                          ) : (
                            '—'
                          )}
                        </Td>
                        <Td>
                          {isEditing ? (
                            <label className="flex items-center gap-2 text-sm">
                              <Checkbox
                                checked={editForm.isActive}
                                onChange={(event) =>
                                  setEditForm((current) =>
                                    current
                                      ? { ...current, isActive: event.target.checked }
                                      : current,
                                  )
                                }
                              />
                              Active
                            </label>
                          ) : (
                            <Badge tone={relief.isActive ? 'green' : 'gray'}>
                              {relief.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          )}
                        </Td>
                        <Td>
                          <div className="flex gap-2">
                            {isEditing ? (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => void handleSaveEdit(relief.id)}
                                  disabled={updateRelief.isPending}
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={cancelEdit}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => startEdit(relief)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => void deleteRelief.mutateAsync(relief.id)}
                                >
                                  <Trash2 className="h-4 w-4 text-rose-600" />
                                </Button>
                              </>
                            )}
                          </div>
                        </Td>
                      </tr>
                    );
                  })
                ) : (
                  <EmptyRow colSpan={8}>No tax reliefs configured.</EmptyRow>
                )}
              </tbody>
            </Table>
            {error && editingId ? (
              <p className="mt-3 text-sm text-rose-600">{error}</p>
            ) : null}
          </CardBody>
        </Card>
      </div>
    </PayrollAddonGate>
  );
}
