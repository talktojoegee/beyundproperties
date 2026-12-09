'use client';

import {
  COUNTRY_SELECT_OPTIONS,
  RESIDENT_GENDERS,
  RESIDENT_ID_TYPES,
  RESIDENT_MARITAL_STATUSES,
  RESIDENT_RELATIONSHIPS,
  RESIDENT_TITLES,
  isNigerianNationality,
  normalizeResidentNationality,
} from '@saas/constants';
import { useGeoLgas, useGeoStates } from '@saas/hooks';
import {
  CreateResidentFormInput,
  CreateResidentInput,
  createResidentSchema,
  defaultResidentRegistrationForm,
  residentRegistrationToCreateInput,
} from '@saas/validation';
import {
  Button,
  DatePicker,
  Input,
  SearchableSelect,
  Select,
  Textarea,
} from '@saas/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { TenantPhotoPicker } from './tenant-photo-picker';

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-xl border border-slate-200/80 p-4 dark:border-slate-700/80">
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h3>
        {description ? (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function fieldError(message?: string) {
  return message ? message : undefined;
}

function FieldMessage({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className="mt-1 text-xs text-rose-600">{message}</p>;
}

function StateLgaFields({
  stateLabel,
  lgaLabel,
  stateValue,
  lgaValue,
  onStateChange,
  onLgaChange,
  stateError,
  lgaError,
}: {
  stateLabel: string;
  lgaLabel: string;
  stateValue: string;
  lgaValue: string;
  onStateChange: (stateId: string, stateName: string) => void;
  onLgaChange: (lgaId: string, lgaName: string) => void;
  stateError?: string;
  lgaError?: string;
}) {
  const { data: states = [] } = useGeoStates();
  const { data: lgas = [] } = useGeoLgas(stateValue || undefined);

  const stateOptions = useMemo(
    () => states.map((state) => ({ value: state.id, label: state.name })),
    [states],
  );

  const lgaOptions = useMemo(
    () => lgas.map((lga) => ({ value: lga.id, label: lga.name })),
    [lgas],
  );

  return (
    <>
      <div className="min-w-0">
        <SearchableSelect
          label={stateLabel}
          value={stateValue}
          onChange={(value) => {
            const state = states.find((item) => item.id === value);
            onStateChange(value, state?.name ?? '');
          }}
          options={[{ value: '', label: 'Select state' }, ...stateOptions]}
        />
        <FieldMessage message={stateError} />
      </div>
      <div className="min-w-0">
        <SearchableSelect
          label={lgaLabel}
          value={lgaValue}
          onChange={(value) => {
            const lga = lgas.find((item) => item.id === value);
            onLgaChange(value, lga?.name ?? '');
          }}
          disabled={!stateValue}
          options={[
            {
              value: '',
              label: stateValue ? 'Select LGA' : 'Select state first',
            },
            ...lgaOptions,
          ]}
        />
        <FieldMessage message={lgaError} />
      </div>
    </>
  );
}

export function TenantRegistrationForm({
  onSubmit,
  isSubmitting,
  onCancel,
  initialValues,
  existingPhotoUrl,
  submitLabel = 'Register tenant',
  submittingLabel = 'Registering…',
}: {
  onSubmit: (values: CreateResidentInput, photo?: File | null) => Promise<void>;
  isSubmitting?: boolean;
  onCancel: () => void;
  initialValues?: CreateResidentInput;
  existingPhotoUrl?: string | null;
  submitLabel?: string;
  submittingLabel?: string;
}) {
  const [photoFile, setPhotoFile] = useState<File | null | undefined>(
    undefined,
  );
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useForm<CreateResidentFormInput>({
    resolver: zodResolver(createResidentSchema),
    defaultValues: initialValues ?? defaultResidentRegistrationForm(),
  });

  const profile = watch('profile');
  const nigerianNationality = isNigerianNationality(profile?.nationality);
  const { data: states = [] } = useGeoStates();
  const stateOptions = useMemo(
    () => states.map((state) => ({ value: state.id, label: state.name })),
    [states],
  );

  return (
    <form
      onSubmit={handleSubmit(async (values) => {
        await onSubmit(
          residentRegistrationToCreateInput(values as CreateResidentInput),
          photoFile,
        );
      })}
      className="space-y-5"
    >
      <FormSection
        title="Personal information"
        description="Legal name and biodata as on official identification."
      >
        <TenantPhotoPicker
          existingUrl={existingPhotoUrl}
          file={photoFile}
          onChange={setPhotoFile}
          disabled={isSubmitting}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <SearchableSelect
            label="Title"
            value={profile?.title ?? ''}
            onChange={(value) => setValue('profile.title', value)}
            options={[
              { value: '', label: 'Select title' },
              ...RESIDENT_TITLES.map((item) => ({
                value: item.value,
                label: item.label,
              })),
            ]}
          />
          <Input
            label="First name"
            {...register('firstName')}
            error={fieldError(errors.firstName?.message)}
            required
          />
          <Input
            label="Other names"
            {...register('middleName')}
            error={fieldError(errors.middleName?.message)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Surname"
            {...register('lastName')}
            error={fieldError(errors.lastName?.message)}
            required
          />
          <DatePicker
            label="Date of birth"
            value={profile?.dateOfBirth ?? ''}
            onChange={(value) =>
              setValue('profile.dateOfBirth', value, { shouldValidate: true })
            }
            max={new Date().toISOString().slice(0, 10)}
            placeholder="dd/mm/yyyy"
            error={fieldError(errors.profile?.dateOfBirth?.message)}
          />
          <Select
            label="Gender"
            {...register('profile.gender')}
            error={fieldError(errors.profile?.gender?.message)}
            required
          >
            {RESIDENT_GENDERS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label="Marital status"
            {...register('profile.maritalStatus')}
            error={fieldError(errors.profile?.maritalStatus?.message)}
          >
            {RESIDENT_MARITAL_STATUSES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
          <div className="min-w-0">
            <SearchableSelect
              label="Nationality"
              value={normalizeResidentNationality(profile?.nationality)}
              onChange={(value) => {
                setValue('profile.nationality', value, {
                  shouldDirty: true,
                  shouldValidate: true,
                });
                void trigger(['profile.stateOfOriginId', 'profile.lgaId']);
              }}
              searchPlaceholder="Search country"
              options={COUNTRY_SELECT_OPTIONS}
            />
            <FieldMessage
              message={fieldError(errors.profile?.nationality?.message)}
            />
          </div>
          <Input
            label="Number of occupants"
            type="number"
            min={1}
            max={50}
            {...register('profile.numberOfOccupants', { valueAsNumber: true })}
            error={fieldError(errors.profile?.numberOfOccupants?.message)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <StateLgaFields
            stateLabel={
              nigerianNationality
                ? 'State of origin'
                : 'State of origin (optional)'
            }
            lgaLabel={
              nigerianNationality ? 'LGA of origin' : 'LGA of origin (optional)'
            }
            stateValue={profile?.stateOfOriginId ?? ''}
            lgaValue={profile?.lgaId ?? ''}
            onStateChange={(stateId, stateName) => {
              setValue('profile.stateOfOriginId', stateId);
              setValue('profile.stateOfOrigin', stateName);
              setValue('profile.lgaId', '');
              setValue('profile.lga', '');
            }}
            onLgaChange={(lgaId, lgaName) => {
              setValue('profile.lgaId', lgaId);
              setValue('profile.lga', lgaName);
            }}
            stateError={errors.profile?.stateOfOriginId?.message}
            lgaError={errors.profile?.lgaId?.message}
          />
        </div>
      </FormSection>

      <FormSection
        title="Contact details"
        description="Primary phone is required for tenancy correspondence."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Phone number"
            placeholder="08012345678"
            {...register('phone')}
            error={fieldError(errors.phone?.message)}
            required
          />
          <Input
            label="Alternate phone"
            placeholder="08098765432"
            {...register('alternatePhone')}
            error={fieldError(errors.alternatePhone?.message)}
          />
        </div>
        <Input
          label="Email address"
          type="email"
          {...register('email')}
          error={fieldError(errors.email?.message)}
        />
        <Textarea
          label="Residential address"
          rows={3}
          {...register('profile.currentAddress')}
          error={fieldError(errors.profile?.currentAddress?.message)}
          required
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="City / town"
            {...register('profile.currentCity')}
            error={fieldError(errors.profile?.currentCity?.message)}
          />
          <div className="min-w-0">
            <SearchableSelect
              label="State"
              value={profile?.currentStateId ?? ''}
              onChange={(value) => {
                const state = states.find((item) => item.id === value);
                setValue('profile.currentStateId', value);
                setValue('profile.currentState', state?.name ?? '');
              }}
              options={[{ value: '', label: 'Select state' }, ...stateOptions]}
            />
            <FieldMessage message={errors.profile?.currentStateId?.message} />
          </div>
        </div>
      </FormSection>

      <FormSection
        title="Identification"
        description="Standard KYC — NIN, passport, driver's licence, or voter's card."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <SearchableSelect
            label="ID type"
            value={profile?.idType ?? 'nin'}
            onChange={(value) =>
              setValue(
                'profile.idType',
                value as CreateResidentInput['profile']['idType'],
              )
            }
            options={RESIDENT_ID_TYPES.map((item) => ({
              value: item.value,
              label: item.label,
            }))}
          />
          <Input
            label="ID number"
            placeholder={
              profile?.idType === 'nin' ? '11-digit NIN' : 'Enter ID number'
            }
            {...register('profile.idNumber')}
            error={fieldError(errors.profile?.idNumber?.message)}
            required
          />
        </div>
      </FormSection>

      <FormSection title="Employment & income">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Occupation"
            {...register('profile.occupation')}
            error={fieldError(errors.profile?.occupation?.message)}
            required
          />
          <Input
            label="Employer / business name"
            {...register('profile.employerName')}
            error={fieldError(errors.profile?.employerName?.message)}
          />
        </div>
        <Textarea
          label="Employer / business address"
          rows={2}
          {...register('profile.employerAddress')}
          error={fieldError(errors.profile?.employerAddress?.message)}
        />
        <Input
          label="Monthly income (₦)"
          type="number"
          min={0}
          step="0.01"
          {...register('profile.monthlyIncome', { valueAsNumber: true })}
          error={fieldError(errors.profile?.monthlyIncome?.message)}
        />
      </FormSection>

      <FormSection
        title="Next of kin"
        description="Required reference contact in Nigeria tenancy applications."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full name"
            {...register('profile.nextOfKin.fullName')}
            error={fieldError(errors.profile?.nextOfKin?.fullName?.message)}
            required
          />
          <SearchableSelect
            label="Relationship"
            value={profile?.nextOfKin?.relationship ?? ''}
            onChange={(value) =>
              setValue('profile.nextOfKin.relationship', value)
            }
            options={[
              { value: '', label: 'Select relationship' },
              ...RESIDENT_RELATIONSHIPS.map((item) => ({
                value: item,
                label: item,
              })),
            ]}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Phone"
            {...register('profile.nextOfKin.phone')}
            error={fieldError(errors.profile?.nextOfKin?.phone?.message)}
            required
          />
          <Textarea
            label="Address"
            rows={2}
            {...register('profile.nextOfKin.address')}
            error={fieldError(errors.profile?.nextOfKin?.address?.message)}
          />
        </div>
      </FormSection>

      <FormSection
        title="Emergency contact"
        description="Optional if different from next of kin."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full name"
            {...register('profile.emergencyContact.fullName')}
            error={fieldError(
              errors.profile?.emergencyContact?.fullName?.message,
            )}
          />
          <SearchableSelect
            label="Relationship"
            value={profile?.emergencyContact?.relationship ?? ''}
            onChange={(value) =>
              setValue('profile.emergencyContact.relationship', value)
            }
            options={[
              { value: '', label: 'Select relationship' },
              ...RESIDENT_RELATIONSHIPS.map((item) => ({
                value: item,
                label: item,
              })),
            ]}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Phone"
            {...register('profile.emergencyContact.phone')}
            error={fieldError(errors.profile?.emergencyContact?.phone?.message)}
          />
          <Textarea
            label="Address"
            rows={2}
            {...register('profile.emergencyContact.address')}
            error={fieldError(
              errors.profile?.emergencyContact?.address?.message,
            )}
          />
        </div>
      </FormSection>

      <FormSection
        title="Previous landlord"
        description="Reference from your last rental (optional)."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Landlord name"
            {...register('profile.previousLandlord.fullName')}
          />
          <Input
            label="Landlord phone"
            {...register('profile.previousLandlord.phone')}
          />
        </div>
        <Textarea
          label="Previous property address"
          rows={2}
          {...register('profile.previousLandlord.address')}
        />
      </FormSection>

      <FormSection
        title="Guarantor"
        description="Optional — often required for commercial or high-value rentals."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full name"
            {...register('profile.guarantor.fullName')}
            error={fieldError(errors.profile?.guarantor?.fullName?.message)}
          />
          <Input
            label="Phone"
            {...register('profile.guarantor.phone')}
            error={fieldError(errors.profile?.guarantor?.phone?.message)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Occupation"
            {...register('profile.guarantor.occupation')}
          />
          <Textarea
            label="Address"
            rows={2}
            {...register('profile.guarantor.address')}
          />
        </div>
      </FormSection>

      <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-200/80 bg-white pt-4 dark:border-slate-700/80 dark:bg-slate-900">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? submittingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}
