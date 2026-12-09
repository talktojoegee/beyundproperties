'use client';

import { ApiError } from '@saas/api-client';
import type { TenantPortalResidentDto } from '@saas/types';
import { notifyTransactionError, notifyTransactionSuccess } from '@saas/ui';
import { FormEvent, ReactNode, useState } from 'react';
import { buttonClass, controlClass } from '../desk/ui';
import { useChangePortalPassword } from '../../lib/tenant-portal';

const LABEL: Record<string, string> = {
  male: 'Male',
  female: 'Female',
  other: 'Other',
  single: 'Single',
  married: 'Married',
  divorced: 'Divorced',
  widowed: 'Widowed',
  nin: 'NIN',
  passport: 'International passport',
  drivers_license: "Driver's licence",
  voters_card: "Voter's card",
};

function show(value?: string | number | null) {
  if (value == null || value === '') return '—';
  return LABEL[String(value)] ?? String(value);
}

function showDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function PortalProfileDetails({
  resident,
  since,
}: {
  resident: TenantPortalResidentDto;
  since: string | null;
}) {
  const changePassword = useChangePortalPassword();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [tab, setTab] = useState<TabId>('personal');
  const profile = resident.profile ?? {};
  const fullName = [resident.firstName, resident.middleName, resident.lastName]
    .filter(Boolean)
    .join(' ');

  async function handlePassword(event: FormEvent) {
    event.preventDefault();
    try {
      await changePassword.mutateAsync({ currentPassword, newPassword });
      notifyTransactionSuccess('Password updated');
      setCurrentPassword('');
      setNewPassword('');
    } catch (error) {
      notifyTransactionError(
        'Could not change password',
        error instanceof ApiError ? error.message : undefined,
      );
    }
  }

  const view = {
    personal: (
      <FactGrid>
        <Fact label="Full name" value={fullName} />
        <Fact label="Email" value={show(resident.email)} />
        <Fact label="Tenant ID" value={resident.portalCode} />
        <Fact label="Since" value={show(since)} />
        <Fact label="Date of birth" value={showDate(profile.dateOfBirth)} />
        <Fact label="Gender" value={show(profile.gender)} />
        <Fact label="Marital status" value={show(profile.maritalStatus)} />
        <Fact label="Nationality" value={show(profile.nationality)} />
        <Fact label="State of origin" value={show(profile.stateOfOrigin)} />
        <Fact label="LGA" value={show(profile.lga)} />
      </FactGrid>
    ),
    contact: (
      <FactGrid>
        <Fact label="Phone" value={show(resident.phone)} />
        <Fact label="Alternate phone" value={show(resident.alternatePhone)} />
        <Fact label="Address" value={show(profile.currentAddress)} />
        <Fact label="City" value={show(profile.currentCity)} />
        <Fact label="State" value={show(profile.currentState)} />
      </FactGrid>
    ),
    work: (
      <FactGrid>
        <Fact label="ID type" value={show(profile.idType)} />
        <Fact label="ID number" value={show(profile.idNumber)} />
        <Fact label="Occupation" value={show(profile.occupation)} />
        <Fact label="Employer" value={show(profile.employerName)} />
        <Fact label="Employer address" value={show(profile.employerAddress)} />
        <Fact label="Occupants" value={show(profile.numberOfOccupants)} />
      </FactGrid>
    ),
    people: (
      <div className="grid gap-2">
        <PersonCard title="Next of kin" value={profile.nextOfKin} />
        <PersonCard
          title="Emergency contact"
          value={profile.emergencyContact}
        />
        <PersonCard
          title="Previous landlord"
          value={profile.previousLandlord}
        />
        <PersonCard
          title="Guarantor"
          value={profile.guarantor}
          withOccupation
        />
      </div>
    ),
  } as const;

  return (
    <article
      id="profile-details"
      className="desk-card flex max-h-[34rem] flex-col overflow-hidden rounded-[1.75rem]"
    >
      <div className="px-4 pt-4">
        <p className="text-sm font-semibold text-ink">Tenant details</p>
        <p className="mt-0.5 text-xs text-muted">
          Kept by your property manager
        </p>
      </div>
      <div
        role="tablist"
        aria-label="Tenant details"
        className="mt-3 flex flex-wrap gap-1 px-4"
      >
        {TABS.map((item) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(item.id)}
              className={
                selected
                  ? 'shrink-0 rounded-full bg-orange px-3 py-1 text-xs font-semibold text-white'
                  : 'shrink-0 rounded-full bg-cream px-3 py-1 text-xs font-semibold text-ink-soft hover:text-ink'
              }
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {tab === 'password' ? (
        <form
          onSubmit={handlePassword}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
            <Field label="Current password">
              <input
                className={controlClass}
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
              />
            </Field>
            <Field label="New password">
              <input
                className={controlClass}
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
              />
            </Field>
            <p className="text-xs leading-5 text-muted">
              Use at least 8 characters with an uppercase letter, a lowercase
              letter, and a number.
            </p>
          </div>
          <div className="flex gap-2 border-t border-line px-4 py-3">
            <button
              type="submit"
              className={buttonClass('night', 'h-10 flex-1')}
              disabled={
                changePassword.isPending ||
                !currentPassword ||
                newPassword.length < 8
              }
            >
              {changePassword.isPending ? 'Updating…' : 'Update'}
            </button>
            <button
              type="button"
              className={buttonClass('line', 'h-10 flex-1')}
              onClick={() => {
                setCurrentPassword('');
                setNewPassword('');
              }}
            >
              Reset
            </button>
          </div>
        </form>
      ) : (
        <div
          role="tabpanel"
          className="min-h-0 flex-1 overflow-y-auto px-4 py-3"
        >
          {view[tab]}
        </div>
      )}
    </article>
  );
}

const TABS: { id: TabId; label: string }[] = [
  { id: 'personal', label: 'Personal' },
  { id: 'contact', label: 'Contact' },
  { id: 'work', label: 'Work' },
  { id: 'people', label: 'People' },
  { id: 'password', label: 'Password' },
];

type TabId = 'personal' | 'contact' | 'work' | 'people' | 'password';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-ink-soft">
        {label}
      </span>
      {children}
    </label>
  );
}

function FactGrid({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-2 gap-x-3 gap-y-3">{children}</dl>;
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium break-words text-ink">
        {value}
      </dd>
    </div>
  );
}

function PersonCard({
  title,
  value,
  withOccupation = false,
}: {
  title: string;
  value?: {
    fullName?: string | null;
    relationship?: string | null;
    phone?: string | null;
    address?: string | null;
    occupation?: string | null;
  } | null;
  withOccupation?: boolean;
}) {
  const meta = [show(value?.relationship), show(value?.phone)].filter(
    (item) => item !== '—',
  );
  return (
    <div className="rounded-2xl bg-cream px-3 py-2.5">
      <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
        {title}
      </p>
      <p className="mt-1 text-sm font-semibold break-words text-ink">
        {show(value?.fullName)}
      </p>
      <p className="text-xs break-words text-muted">
        {meta.length ? meta.join(' · ') : '—'}
      </p>
      {value?.address ? (
        <p className="text-xs break-words text-ink-soft">{value.address}</p>
      ) : null}
      {withOccupation && value?.occupation ? (
        <p className="text-xs break-words text-ink-soft">{value.occupation}</p>
      ) : null}
    </div>
  );
}
