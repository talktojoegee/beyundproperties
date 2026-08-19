'use client';

import {
  useCreatePayrollStatutoryDeduction,
  useDeletePayrollStatutoryDeduction,
  usePayrollStatutoryDeductions,
  useUpdatePayrollStatutoryDeduction,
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
import { PayrollStatutoryDeductionDto } from '@saas/types';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { PayrollAddonGate } from '../../../../components/payroll/payroll-addon-gate';
import { calcBaseLabel, formatPercent } from '../../../../lib/payroll-format';

const selectClass =
  'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900';

const inputClass =
  'w-full rounded-md border border-slate-300 px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-900';

const capColumnClass = 'min-w-[9.5rem] whitespace-nowrap';

const capInputClass = `${inputClass} min-w-[9rem]`;

type DeductionFormState = {
  name: string;
  code: string;
  employeeRate: string;
  employerRate: string;
  calcBase: string;
  monthlyCap: string;
  description: string;
  isActive: boolean;
};

function deductionToForm(deduction: PayrollStatutoryDeductionDto): DeductionFormState {
  return {
    name: deduction.name,
    code: deduction.code,
    employeeRate: String(deduction.employeeRate * 100),
    employerRate: String(deduction.employerRate * 100),
    calcBase: deduction.calcBase,
    monthlyCap: deduction.monthlyCap == null ? '' : String(deduction.monthlyCap),
    description: deduction.description ?? '',
    isActive: deduction.isActive,
  };
}

function formToDeductionInput(form: DeductionFormState) {
  return {
    name: form.name,
    code: form.code,
    employeeRate: Number(form.employeeRate) / 100,
    employerRate: Number(form.employerRate) / 100,
    calcBase: form.calcBase as 'basic' | 'gross' | 'basic_transport_housing',
    monthlyCap: form.monthlyCap ? Number(form.monthlyCap) : null,
    description: form.description || undefined,
    isActive: form.isActive,
  };
}

export default function PayrollDeductionsPage() {
  const { data: deductions, isLoading } = usePayrollStatutoryDeductions(true);
  const createDeduction = useCreatePayrollStatutoryDeduction();
  const updateDeduction = useUpdatePayrollStatutoryDeduction();
  const deleteDeduction = useDeletePayrollStatutoryDeduction();
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<DeductionFormState | null>(null);
  const [form, setForm] = useState<DeductionFormState>({
    name: '',
    code: '',
    employeeRate: '',
    employerRate: '0',
    calcBase: 'basic',
    monthlyCap: '',
    description: '',
    isActive: true,
  });

  function startEdit(deduction: PayrollStatutoryDeductionDto) {
    setEditingId(deduction.id);
    setEditForm(deductionToForm(deduction));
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
      await createDeduction.mutateAsync(formToDeductionInput(form));
      setForm({
        name: '',
        code: '',
        employeeRate: '',
        employerRate: '0',
        calcBase: 'basic',
        monthlyCap: '',
        description: '',
        isActive: true,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add deduction');
    }
  }

  async function handleSaveEdit(deductionId: string) {
    if (!editForm) return;
    setError(null);
    try {
      await updateDeduction.mutateAsync({
        id: deductionId,
        input: formToDeductionInput(editForm),
      });
      cancelEdit();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update deduction');
    }
  }

  return (
    <PayrollAddonGate
      title="Statutory Deductions"
      description="Pension, NHF, NHIS and other statutory contribution rules"
    >
      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <Card>
          <CardBody className="space-y-3">
            <h3 className="font-semibold">Add Deduction</h3>
            <div>
              <Label>Name</Label>
              <Input
                placeholder="Pension Contribution"
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
              />
            </div>
            <div>
              <Label>Code</Label>
              <Input
                placeholder="PENSION / NHF / NHIS"
                value={form.code}
                onChange={(event) =>
                  setForm((current) => ({ ...current, code: event.target.value }))
                }
              />
            </div>
            <div>
              <Label>Employee Rate (%)</Label>
              <Input
                type="number"
                step="0.0001"
                placeholder="8.0000"
                value={form.employeeRate}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    employeeRate: event.target.value,
                  }))
                }
              />
            </div>
            <div>
              <Label>Employer Rate (%)</Label>
              <Input
                type="number"
                step="0.0001"
                placeholder="10.0000"
                value={form.employerRate}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    employerRate: event.target.value,
                  }))
                }
              />
            </div>
            <div>
              <Label>Calculation Base</Label>
              <select
                className={selectClass}
                value={form.calcBase}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    calcBase: event.target.value,
                  }))
                }
              >
                <option value="basic">Basic Salary</option>
                <option value="gross">Gross Salary</option>
                <option value="basic_transport_housing">
                  Basic + Transport + Housing
                </option>
              </select>
            </div>
            <div>
              <Label>Monthly Cap (₦, optional)</Label>
              <Input
                type="number"
                placeholder="Monthly cap (optional)"
                value={form.monthlyCap}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    monthlyCap: event.target.value,
                  }))
                }
              />
            </div>
            <div>
              <Label>Description</Label>
              <textarea
                className={selectClass}
                rows={3}
                placeholder="Statutory basis or notes…"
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
              Add Deduction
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
                  <Th>Name</Th>
                  <Th>Code</Th>
                  <Th>Employee %</Th>
                  <Th>Employer %</Th>
                  <Th>Calc. Base</Th>
                  <Th className={capColumnClass}>Cap</Th>
                  <Th>Status</Th>
                  <Th>Actions</Th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <EmptyRow colSpan={8}>Loading deductions…</EmptyRow>
                ) : deductions?.length ? (
                  deductions.map((deduction) => {
                    const isEditing = editingId === deduction.id && editForm;

                    return (
                      <tr key={deduction.id}>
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
                              <div className="font-medium">{deduction.name}</div>
                              {deduction.description ? (
                                <div className="text-xs text-slate-500">
                                  {deduction.description}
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
                            <span className="font-mono text-rose-600">{deduction.code}</span>
                          )}
                        </Td>
                        <Td>
                          {isEditing ? (
                            <input
                              type="number"
                              step="0.0001"
                              className={inputClass}
                              value={editForm.employeeRate}
                              onChange={(event) =>
                                setEditForm((current) =>
                                  current
                                    ? { ...current, employeeRate: event.target.value }
                                    : current,
                                )
                              }
                            />
                          ) : (
                            <span className="text-brand-600">
                              {formatPercent(deduction.employeeRate)}
                            </span>
                          )}
                        </Td>
                        <Td>
                          {isEditing ? (
                            <input
                              type="number"
                              step="0.0001"
                              className={inputClass}
                              value={editForm.employerRate}
                              onChange={(event) =>
                                setEditForm((current) =>
                                  current
                                    ? { ...current, employerRate: event.target.value }
                                    : current,
                                )
                              }
                            />
                          ) : (
                            <span className="text-brand-600">
                              {formatPercent(deduction.employerRate)}
                            </span>
                          )}
                        </Td>
                        <Td>
                          {isEditing ? (
                            <select
                              className={inputClass}
                              value={editForm.calcBase}
                              onChange={(event) =>
                                setEditForm((current) =>
                                  current
                                    ? { ...current, calcBase: event.target.value }
                                    : current,
                                )
                              }
                            >
                              <option value="basic">Basic Salary</option>
                              <option value="gross">Gross Salary</option>
                              <option value="basic_transport_housing">
                                Basic + Transport + Housing
                              </option>
                            </select>
                          ) : (
                            calcBaseLabel(deduction.calcBase)
                          )}
                        </Td>
                        <Td className={capColumnClass}>
                          {isEditing ? (
                            <input
                              type="number"
                              className={capInputClass}
                              placeholder="Optional"
                              value={editForm.monthlyCap}
                              onChange={(event) =>
                                setEditForm((current) =>
                                  current
                                    ? { ...current, monthlyCap: event.target.value }
                                    : current,
                                )
                              }
                            />
                          ) : deduction.monthlyCap ? (
                            `₦${deduction.monthlyCap.toLocaleString()}`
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
                            <Badge tone={deduction.isActive ? 'green' : 'gray'}>
                              {deduction.isActive ? 'Active' : 'Inactive'}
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
                                  onClick={() => void handleSaveEdit(deduction.id)}
                                  disabled={updateDeduction.isPending}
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
                                  onClick={() => startEdit(deduction)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    void deleteDeduction.mutateAsync(deduction.id)
                                  }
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
                  <EmptyRow colSpan={8}>No statutory deductions configured.</EmptyRow>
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
