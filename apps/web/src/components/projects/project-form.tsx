'use client';

import { useProjectEmployeeOptions } from '@saas/hooks';
import {
  PROJECT_COLOR_OPTIONS,
  PROJECT_CURRENCY_OPTIONS,
  PROJECT_PRIORITIES,
  PROJECT_STATUSES,
  getProjectCurrencySymbol,
} from '@saas/constants';
import type { CreateProjectInput } from '@saas/validation';
import {
  Button,
  Card,
  CardBody,
  CurrencyInput,
  DatePicker,
  Input,
  Label,
  RichTextEditor,
  SearchableSelect,
  cn,
} from '@saas/ui';
import Link from 'next/link';
import { useMemo, useState } from 'react';

function todayIso() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today.toISOString().slice(0, 10);
}

const selectClass =
  'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900';

export type ProjectFormState = {
  name: string;
  code: string;
  description: string;
  status: string;
  priority: string;
  startDate: string;
  dueDate: string;
  managerEmployeeId: string;
  teamEmployeeIds: string[];
  color: string;
  estimatedCost: string;
  actualCost: string;
  currency: string;
};

export const emptyProjectFormState = (): ProjectFormState => ({
  name: '',
  code: '',
  description: '',
  status: 'planning',
  priority: 'medium',
  startDate: '',
  dueDate: '',
  managerEmployeeId: '',
  teamEmployeeIds: [],
  color: PROJECT_COLOR_OPTIONS[0].value,
  estimatedCost: '',
  actualCost: '',
  currency: 'NGN',
});

export function projectFormToInput(form: ProjectFormState): CreateProjectInput {
  return {
    name: form.name.trim(),
    code: form.code.trim() || undefined,
    description: form.description || undefined,
    status: form.status as CreateProjectInput['status'],
    priority: form.priority as CreateProjectInput['priority'],
    startDate: form.startDate || undefined,
    dueDate: form.dueDate || undefined,
    managerEmployeeId: form.managerEmployeeId || undefined,
    teamEmployeeIds: form.teamEmployeeIds.length ? form.teamEmployeeIds : undefined,
    progressPercent: 0,
    color: form.color as CreateProjectInput['color'],
    estimatedCost: form.estimatedCost ? Number(form.estimatedCost) : undefined,
    actualCost: form.actualCost ? Number(form.actualCost) : undefined,
    currency: form.currency as CreateProjectInput['currency'],
  };
}

export function ProjectForm({
  form,
  setForm,
  onSubmit,
  submitLabel,
  cancelHref,
  error,
  isSubmitting,
}: {
  form: ProjectFormState;
  setForm: React.Dispatch<React.SetStateAction<ProjectFormState>>;
  onSubmit: () => void | Promise<void>;
  submitLabel: string;
  cancelHref: string;
  error: string | null;
  isSubmitting?: boolean;
}) {
  const { data: employees = [] } = useProjectEmployeeOptions(true);
  const [teamSearch, setTeamSearch] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);
  const minStartDate = todayIso();
  const minDueDate = form.startDate || minStartDate;

  const managerOptions = useMemo(
    () => [
      { value: '', label: 'Select project manager' },
      ...employees.map((employee) => ({
        value: employee.id,
        label: employee.jobTitle
          ? `${employee.label} — ${employee.jobTitle}`
          : employee.label,
      })),
    ],
    [employees],
  );

  const currencyOptions = useMemo(
    () =>
      PROJECT_CURRENCY_OPTIONS.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    [],
  );

  const filteredTeamEmployees = useMemo(() => {
    const query = teamSearch.trim().toLowerCase();
    return employees.filter((employee) => {
      if (employee.id === form.managerEmployeeId) return false;
      if (!query) return true;
      return (
        employee.label.toLowerCase().includes(query) ||
        employee.jobTitle?.toLowerCase().includes(query) ||
        employee.employeeNumber?.toLowerCase().includes(query)
      );
    });
  }, [employees, form.managerEmployeeId, teamSearch]);

  const currencySymbol = getProjectCurrencySymbol(form.currency);

  function handleStartDateChange(value: string) {
    setDateError(null);
    setForm((current) => {
      const next = { ...current, startDate: value };
      if (next.dueDate && value && next.dueDate < value) {
        next.dueDate = '';
      }
      return next;
    });
  }

  function handleDueDateChange(value: string) {
    setDateError(null);
    if (form.startDate && value && value < form.startDate) {
      setDateError('Due date cannot be before start date');
      return;
    }
    setForm((current) => ({ ...current, dueDate: value }));
  }

  function validateDates() {
    if (form.startDate && form.startDate < minStartDate) {
      setDateError('Start date cannot be in the past');
      return false;
    }
    if (form.startDate && form.dueDate && form.dueDate < form.startDate) {
      setDateError('Due date cannot be before start date');
      return false;
    }
    setDateError(null);
    return true;
  }

  function handleSubmitClick() {
    if (!validateDates()) return;
    void onSubmit();
  }

  function toggleTeamMember(employeeId: string) {
    setForm((current) => ({
      ...current,
      teamEmployeeIds: current.teamEmployeeIds.includes(employeeId)
        ? current.teamEmployeeIds.filter((id) => id !== employeeId)
        : [...current.teamEmployeeIds, employeeId],
    }));
  }

  return (
    <Card className="max-w-4xl">
      <CardBody className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <Label>Project name</Label>
            <Input
              placeholder="e.g. Unit 4 Renovation"
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
            />
          </div>

          <div>
            <Label>Project code (optional)</Label>
            <Input
              placeholder="RENO-004"
              value={form.code}
              onChange={(event) =>
                setForm((current) => ({ ...current, code: event.target.value }))
              }
            />
          </div>

          <div>
            <Label>Project manager</Label>
            <SearchableSelect
              value={form.managerEmployeeId}
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  managerEmployeeId: value,
                  teamEmployeeIds: current.teamEmployeeIds.filter(
                    (id) => id !== value,
                  ),
                }))
              }
              options={managerOptions}
            />
          </div>
        </div>

        <RichTextEditor
          label="Description"
          value={form.description}
          onChange={(value) =>
            setForm((current) => ({ ...current, description: value }))
          }
          placeholder="Scope, objectives, deliverables, and notes…"
        />

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Status</Label>
            <select
              className={selectClass}
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({ ...current, status: event.target.value }))
              }
            >
              {PROJECT_STATUSES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label>Priority</Label>
            <select
              className={selectClass}
              value={form.priority}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  priority: event.target.value,
                }))
              }
            >
              {PROJECT_PRIORITIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label>Start date</Label>
            <DatePicker
              value={form.startDate}
              onChange={handleStartDateChange}
              min={minStartDate}
              placeholder="Select start date"
            />
          </div>
          <div>
            <Label>Due date</Label>
            <DatePicker
              value={form.dueDate}
              onChange={handleDueDateChange}
              min={minDueDate}
              placeholder="Select due date"
              disabled={!form.startDate}
            />
            {!form.startDate ? (
              <p className="mt-1 text-xs text-slate-500">Select a start date first</p>
            ) : null}
          </div>
        </div>

        {dateError ? <p className="text-sm text-rose-600">{dateError}</p> : null}

        <div>
          <Label>Project color</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {PROJECT_COLOR_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                title={option.label}
                onClick={() =>
                  setForm((current) => ({ ...current, color: option.value }))
                }
                className={cn(
                  'h-9 w-9 rounded-full border-2 transition',
                  form.color === option.value
                    ? 'border-slate-900 ring-2 ring-offset-2 dark:border-white'
                    : 'border-transparent hover:scale-105',
                )}
                style={{ backgroundColor: option.value }}
              />
            ))}
          </div>
        </div>

        <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
          Project progress is calculated automatically from completed tasks once
          you add them.
        </p>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <Label>Currency</Label>
            <SearchableSelect
              value={form.currency}
              onChange={(value) =>
                setForm((current) => ({ ...current, currency: value || 'NGN' }))
              }
              options={currencyOptions}
            />
          </div>
          <div>
            <Label>Estimated cost</Label>
            <CurrencyInput
              value={form.estimatedCost}
              onValueChange={(value) =>
                setForm((current) => ({
                  ...current,
                  estimatedCost: value ? String(value) : '',
                }))
              }
              currencySymbol={currencySymbol}
              placeholder="0"
            />
          </div>
          <div>
            <Label>Actual cost</Label>
            <CurrencyInput
              value={form.actualCost}
              onValueChange={(value) =>
                setForm((current) => ({
                  ...current,
                  actualCost: value ? String(value) : '',
                }))
              }
              currencySymbol={currencySymbol}
              placeholder="0"
            />
          </div>
        </div>

        <div>
          <Label>Project team</Label>
          <p className="mb-3 text-sm text-slate-500">
            Select employees who will work on this project. The manager is added
            automatically.
          </p>
          <Input
            placeholder="Search team members…"
            value={teamSearch}
            onChange={(event) => setTeamSearch(event.target.value)}
            className="mb-3"
          />
          <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            {filteredTeamEmployees.length ? (
              filteredTeamEmployees.map((employee) => {
                const checked = form.teamEmployeeIds.includes(employee.id);
                return (
                  <label
                    key={employee.id}
                    className="flex cursor-pointer items-start gap-3 rounded-lg px-2 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTeamMember(employee.id)}
                      className="mt-1"
                    />
                    <span>
                      <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                        {employee.label}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {[employee.jobTitle, employee.employeeNumber]
                          .filter(Boolean)
                          .join(' · ') || 'Employee'}
                      </span>
                    </span>
                  </label>
                );
              })
            ) : (
              <p className="text-sm text-slate-500">No employees available.</p>
            )}
          </div>
          {form.teamEmployeeIds.length ? (
            <p className="mt-2 text-xs text-slate-500">
              {form.teamEmployeeIds.length} team member
              {form.teamEmployeeIds.length === 1 ? '' : 's'} selected
            </p>
          ) : null}
        </div>

        <div className="flex gap-3">
          <Button
            type="button"
            onClick={handleSubmitClick}
            loading={isSubmitting}
            disabled={!form.name.trim()}
          >
            {submitLabel}
          </Button>
          <Link href={cancelHref}>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
        </div>

        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      </CardBody>
    </Card>
  );
}
