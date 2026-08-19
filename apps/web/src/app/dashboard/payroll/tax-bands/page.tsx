'use client';

import {
  useCreatePayrollTaxBand,
  useDeletePayrollTaxBand,
  usePayrollTaxBands,
  useUpdatePayrollTaxBand,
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
import { PayrollTaxBandDto } from '@saas/types';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { PayrollAddonGate } from '../../../../components/payroll/payroll-addon-gate';
import { formatPercent } from '../../../../lib/payroll-format';

type TaxBandFormState = {
  minAnnual: string;
  maxAnnual: string;
  rate: string;
  sortOrder: string;
  description: string;
  isActive: boolean;
};

function bandToForm(band: PayrollTaxBandDto): TaxBandFormState {
  return {
    minAnnual: String(band.minAnnual),
    maxAnnual: band.maxAnnual == null ? '' : String(band.maxAnnual),
    rate: String(band.rate * 100),
    sortOrder: String(band.sortOrder),
    description: band.description ?? '',
    isActive: band.isActive,
  };
}

function formToInput(form: TaxBandFormState) {
  return {
    minAnnual: Number(form.minAnnual),
    maxAnnual: form.maxAnnual ? Number(form.maxAnnual) : null,
    rate: Number(form.rate) / 100,
    sortOrder: Number(form.sortOrder),
    description: form.description || undefined,
    isActive: form.isActive,
  };
}

const inputClass =
  'w-full rounded-md border border-slate-300 px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-900';

export default function PayrollTaxBandsPage() {
  const { data: bands, isLoading } = usePayrollTaxBands(true);
  const createBand = useCreatePayrollTaxBand();
  const updateBand = useUpdatePayrollTaxBand();
  const deleteBand = useDeletePayrollTaxBand();
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<TaxBandFormState | null>(null);
  const [form, setForm] = useState<TaxBandFormState>({
    minAnnual: '0',
    maxAnnual: '',
    rate: '0',
    sortOrder: '0',
    description: '',
    isActive: true,
  });

  function startEdit(band: PayrollTaxBandDto) {
    setEditingId(band.id);
    setEditForm(bandToForm(band));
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
      await createBand.mutateAsync(formToInput(form));
      setForm({
        minAnnual: '0',
        maxAnnual: '',
        rate: '0',
        sortOrder: String((bands?.length ?? 0) + 1),
        description: '',
        isActive: true,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add band');
    }
  }

  async function handleSaveEdit(bandId: string) {
    if (!editForm) return;
    setError(null);
    try {
      await updateBand.mutateAsync({
        id: bandId,
        input: formToInput(editForm),
      });
      cancelEdit();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update band');
    }
  }

  return (
    <PayrollAddonGate
      title="Tax Bands (PAYE)"
      description="Annual income thresholds for progressive PAYE calculation"
    >
      <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100">
        Tax bands use <strong>annual</strong> income thresholds. PAYE is computed
        progressively — each band only taxes income within its range.
      </div>

      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <Card>
          <CardBody className="space-y-3">
            <h3 className="font-semibold">Add Tax Band</h3>
            <div>
              <Label>Min Amount (₦ annual)</Label>
              <Input
                type="number"
                placeholder="0"
                value={form.minAnnual}
                onChange={(event) =>
                  setForm((current) => ({ ...current, minAnnual: event.target.value }))
                }
              />
            </div>
            <div>
              <Label>Max Amount (₦ annual, blank = unlimited)</Label>
              <Input
                type="number"
                placeholder="800000 (leave blank for unlimited)"
                value={form.maxAnnual}
                onChange={(event) =>
                  setForm((current) => ({ ...current, maxAnnual: event.target.value }))
                }
              />
            </div>
            <div>
              <Label>Tax Rate (%)</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="15"
                value={form.rate}
                onChange={(event) =>
                  setForm((current) => ({ ...current, rate: event.target.value }))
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
                  setForm((current) => ({ ...current, sortOrder: event.target.value }))
                }
              />
            </div>
            <div>
              <Label>Description</Label>
              <Input
                placeholder="e.g. Next ₦800,000 @ 15%"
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
              <Plus className="mr-2 h-4 w-4" />
              Add Band
            </Button>
            {error && !editingId ? (
              <p className="text-sm text-rose-600">{error}</p>
            ) : null}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="mb-4 font-semibold">Current Tax Bands</h3>
            <Table>
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Min (Annual ₦)</Th>
                  <Th>Max (Annual ₦)</Th>
                  <Th>Rate</Th>
                  <Th>Status</Th>
                  <Th>Description</Th>
                  <Th>Actions</Th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <EmptyRow colSpan={7}>Loading tax bands…</EmptyRow>
                ) : bands?.length ? (
                  bands.map((band) => {
                    const isEditing = editingId === band.id && editForm;

                    return (
                      <tr key={band.id}>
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
                            band.sortOrder + 1
                          )}
                        </Td>
                        <Td>
                          {isEditing ? (
                            <input
                              type="number"
                              className={inputClass}
                              value={editForm.minAnnual}
                              onChange={(event) =>
                                setEditForm((current) =>
                                  current
                                    ? { ...current, minAnnual: event.target.value }
                                    : current,
                                )
                              }
                            />
                          ) : (
                            `₦${band.minAnnual.toLocaleString()}`
                          )}
                        </Td>
                        <Td>
                          {isEditing ? (
                            <input
                              type="number"
                              className={inputClass}
                              placeholder="Unlimited"
                              value={editForm.maxAnnual}
                              onChange={(event) =>
                                setEditForm((current) =>
                                  current
                                    ? { ...current, maxAnnual: event.target.value }
                                    : current,
                                )
                              }
                            />
                          ) : band.maxAnnual ? (
                            `₦${band.maxAnnual.toLocaleString()}`
                          ) : (
                            'Unlimited'
                          )}
                        </Td>
                        <Td>
                          {isEditing ? (
                            <input
                              type="number"
                              step="0.01"
                              className={inputClass}
                              value={editForm.rate}
                              onChange={(event) =>
                                setEditForm((current) =>
                                  current
                                    ? { ...current, rate: event.target.value }
                                    : current,
                                )
                              }
                            />
                          ) : (
                            formatPercent(band.rate)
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
                            <Badge tone={band.isActive ? 'green' : 'gray'}>
                              {band.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          )}
                        </Td>
                        <Td>
                          {isEditing ? (
                            <input
                              className={inputClass}
                              value={editForm.description}
                              onChange={(event) =>
                                setEditForm((current) =>
                                  current
                                    ? { ...current, description: event.target.value }
                                    : current,
                                )
                              }
                            />
                          ) : (
                            band.description ?? '—'
                          )}
                        </Td>
                        <Td>
                          <div className="flex gap-2">
                            {isEditing ? (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => void handleSaveEdit(band.id)}
                                  disabled={updateBand.isPending}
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
                                  onClick={() => startEdit(band)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => void deleteBand.mutateAsync(band.id)}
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
                  <EmptyRow colSpan={7}>No tax bands configured.</EmptyRow>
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
