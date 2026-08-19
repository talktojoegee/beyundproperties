'use client';

import { CRM_CONTACT_TYPES } from '@saas/constants';
import { Input, Label, SearchableSelect, Textarea } from '@saas/ui';
import {
  CreateCrmContactInput,
  CreateOwnerInput,
} from '@saas/validation';
import {
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
} from 'react-hook-form';

type ContactFormValues = CreateCrmContactInput | CreateOwnerInput;

export function CrmContactFormFields<T extends ContactFormValues>({
  register,
  errors,
  setValue,
  watch,
  busy,
  defaultType = 'lead',
  idPrefix = '',
}: {
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  setValue: UseFormSetValue<T>;
  watch: UseFormWatch<T>;
  busy?: boolean;
  defaultType?: CreateCrmContactInput['type'];
  idPrefix?: string;
}) {
  const typeValue =
    (watch('type' as never) as string | undefined) ?? defaultType;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div>
        <Label htmlFor={`${idPrefix}firstName`}>First name</Label>
        <Input
          id={`${idPrefix}firstName`}
          disabled={busy}
          {...register('firstName' as never)}
        />
        {'firstName' in errors && errors.firstName ? (
          <p className="mt-1 text-sm text-red-600">
            {String(errors.firstName.message)}
          </p>
        ) : null}
      </div>
      <div>
        <Label htmlFor={`${idPrefix}lastName`}>Last name</Label>
        <Input
          id={`${idPrefix}lastName`}
          disabled={busy}
          {...register('lastName' as never)}
        />
        {'lastName' in errors && errors.lastName ? (
          <p className="mt-1 text-sm text-red-600">
            {String(errors.lastName.message)}
          </p>
        ) : null}
      </div>
      <div>
        <Label htmlFor={`${idPrefix}email`}>Email</Label>
        <Input
          id={`${idPrefix}email`}
          type="email"
          disabled={busy}
          {...register('email' as never)}
        />
      </div>
      <div>
        <Label htmlFor={`${idPrefix}phone`}>Phone</Label>
        <Input
          id={`${idPrefix}phone`}
          disabled={busy}
          {...register('phone' as never)}
        />
      </div>
      <div>
        <Label htmlFor={`${idPrefix}company`}>Company</Label>
        <Input
          id={`${idPrefix}company`}
          disabled={busy}
          {...register('company' as never)}
        />
      </div>
      <div>
        <Label>Type</Label>
        <SearchableSelect
          value={typeValue}
          onChange={(value) =>
            setValue('type' as never, value as T['type'], {
              shouldDirty: true,
            })
          }
          options={CRM_CONTACT_TYPES.map((item) => ({
            value: item.value,
            label: item.label,
          }))}
          name={`${idPrefix}contactType`}
          label="Contact type"
          disabled={busy}
        />
      </div>
      <div className="md:col-span-2">
        <Label htmlFor={`${idPrefix}notes`}>Notes</Label>
        <Textarea
          id={`${idPrefix}notes`}
          rows={3}
          disabled={busy}
          {...register('notes' as never)}
        />
      </div>
    </div>
  );
}
