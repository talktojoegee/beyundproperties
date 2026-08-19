'use client';

import {
  HR_EMPLOYEE_GENDERS,
  HR_EMPLOYEE_STATUSES,
  getHrEmploymentTypeLabel,
  getHrTaxStatusLabel,
} from '@saas/constants';
import type { HrEmployeeProfileDto } from '@saas/types';
import {
  Badge,
  Button,
  Card,
  CardBody,
  formatCurrency,
  formatDisplayDate,
} from '@saas/ui';
import {
  Briefcase,
  Building2,
  Calendar,
  Check,
  Copy,
  GraduationCap,
  Home,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Receipt,
  User,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { resolveApiAssetUrl } from '../../lib/property-utils';
import { EmployeeAuditTrailCard } from './employee-audit-trail';
import { EmployeeProfileDocumentsTab } from './employee-profile-documents-tab';
import { EmployeeProfileLeavesTab } from './employee-profile-leaves-tab';
import { EmployeeProfilePayslipsTab } from './employee-profile-payslips-tab';
import { EmployeeProfileSecurityTab } from './employee-profile-security-tab';

type ProfileTab =
  | 'personal'
  | 'job'
  | 'payslips'
  | 'documents'
  | 'leave'
  | 'security';

const BASE_TAB_ITEMS: { id: ProfileTab; label: string }[] = [
  { id: 'personal', label: 'Personal Information' },
  { id: 'job', label: 'Job Information' },
  { id: 'payslips', label: 'Payslips' },
  { id: 'documents', label: 'Documents' },
  { id: 'leave', label: 'Leaves' },
];

function isProfileTab(value: string | null): value is ProfileTab {
  return (
    value === 'personal' ||
    value === 'job' ||
    value === 'payslips' ||
    value === 'documents' ||
    value === 'leave' ||
    value === 'security'
  );
}

function formatStatus(status: string) {
  return (
    HR_EMPLOYEE_STATUSES.find((item) => item.value === status)?.label ??
    status.replace('_', ' ')
  );
}

function displayValue(value: string | null | undefined) {
  return value?.trim() ? value : '—';
}

function displayDate(value: string | null | undefined) {
  return value ? formatDisplayDate(value) : '—';
}

function genderLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    HR_EMPLOYEE_GENDERS.find((item) => item.value === value)?.label ??
    value.replace(/_/g, ' ')
  );
}

function ProfileInfoRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <span className="mt-0.5 text-slate-400">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
          {value}
        </p>
      </div>
    </div>
  );
}

function InfoCard({
  icon,
  iconClassName,
  title,
  editHref,
  children,
}: {
  icon: ReactNode;
  iconClassName: string;
  title: string;
  editHref: string;
  children: ReactNode;
}) {
  return (
    <Card className="overflow-hidden border-slate-200/80 shadow-sm dark:border-slate-800">
      <CardBody className="p-0">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-full ${iconClassName}`}
            >
              {icon}
            </span>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h3>
          </div>
          <Link
            href={editHref}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            aria-label={`Edit ${title}`}
          >
            <Pencil className="h-4 w-4" />
          </Link>
        </div>
        <div className="px-5 py-1">{children}</div>
      </CardBody>
    </Card>
  );
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-3.5 last:border-0 dark:border-slate-800">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-right text-sm font-medium text-slate-900 dark:text-slate-100">
        {value}
      </span>
    </div>
  );
}

function ProfileTabButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  if (active) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="shrink-0 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-brand-600/25"
      >
        {label}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 rounded-full px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
    >
      {label}
    </button>
  );
}

function ProfileSidebar({
  profile,
  editHref,
}: {
  profile: HrEmployeeProfileDto;
  editHref: string;
}) {
  const profilePicture = profile.documents.find(
    (document) => document.type === 'profile_picture',
  );
  const employeeId =
    profile.employeeNumber ?? profile.id.slice(0, 8).toUpperCase();
  const [copied, setCopied] = useState(false);

  async function copyId() {
    try {
      await navigator.clipboard.writeText(employeeId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <Card className="overflow-hidden border-slate-200/80 shadow-sm dark:border-slate-800">
      <div className="relative h-28 bg-gradient-to-br from-violet-100 via-sky-50 to-rose-100 dark:from-violet-950/40 dark:via-slate-900 dark:to-sky-950/30">
        <svg
          className="absolute inset-0 h-full w-full text-white/40"
          viewBox="0 0 400 120"
          preserveAspectRatio="none"
          aria-hidden
        >
          <path
            d="M0,80 C80,40 120,100 200,60 C280,20 320,90 400,50 L400,0 L0,0 Z"
            fill="currentColor"
          />
          <path
            d="M0,120 C100,90 150,110 250,75 C330,45 360,100 400,85 L400,120 Z"
            fill="currentColor"
            opacity="0.5"
          />
        </svg>
      </div>

      <CardBody className="relative px-5 pb-6 pt-0">
        <div className="-mt-14 flex flex-col items-center text-center">
          <div className="relative">
            {profilePicture ? (
              <img
                src={resolveApiAssetUrl(profilePicture.url)}
                alt={`${profile.firstName} ${profile.lastName}`}
                className="h-28 w-28 rounded-full border-4 border-white object-cover shadow-md dark:border-slate-900"
              />
            ) : (
              <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-slate-200 text-3xl font-semibold text-slate-600 shadow-md dark:border-slate-900 dark:bg-slate-700 dark:text-slate-200">
                {profile.firstName.charAt(0)}
                {profile.lastName.charAt(0)}
              </div>
            )}
            <Link
              href={editHref}
              className="absolute bottom-1 right-1 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:text-brand-600 dark:border-slate-700 dark:bg-slate-800"
              aria-label="Edit profile photo"
            >
              <Pencil className="h-3.5 w-3.5" />
            </Link>
          </div>

          <h2 className="mt-4 text-xl font-semibold text-slate-900 dark:text-slate-100">
            {profile.firstName} {profile.lastName}
          </h2>

          <div className="mt-2 flex items-center gap-2">
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {employeeId}
            </span>
            <button
              type="button"
              onClick={() => void copyId()}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              aria-label="Copy employee ID"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          </div>

          {profile.jobTitle ? (
            <Badge tone="blue" className="mt-3">
              {profile.jobTitle}
            </Badge>
          ) : null}
          {profile.isWorkspaceOwner ? (
            <Badge tone="brand" className="mt-2">
              Super admin
            </Badge>
          ) : null}
        </div>

        <div className="mt-6 divide-y divide-slate-100 dark:divide-slate-800">
          <ProfileInfoRow
            icon={<Mail className="h-4 w-4" />}
            label="Email"
            value={displayValue(profile.email)}
          />
          <ProfileInfoRow
            icon={<Phone className="h-4 w-4" />}
            label="Mobile Phone"
            value={displayValue(profile.phone)}
          />
          <ProfileInfoRow
            icon={<MapPin className="h-4 w-4" />}
            label="Department"
            value={displayValue(profile.departmentName)}
          />
          <ProfileInfoRow
            icon={<User className="h-4 w-4" />}
            label="Gender"
            value={displayValue(genderLabel(profile.gender) ?? undefined)}
          />
          <ProfileInfoRow
            icon={<MapPin className="h-4 w-4" />}
            label="Nationality"
            value={displayValue(profile.nationality)}
          />
          <ProfileInfoRow
            icon={<Calendar className="h-4 w-4" />}
            label="Hire date"
            value={displayDate(profile.hireDate)}
          />
          <ProfileInfoRow
            icon={<Briefcase className="h-4 w-4" />}
            label="Status"
            value={formatStatus(profile.status)}
          />
          <ProfileInfoRow
            icon={<Building2 className="h-4 w-4" />}
            label="Employment type"
            value={displayValue(
              getHrEmploymentTypeLabel(profile.employmentType) ?? undefined,
            )}
          />
        </div>
      </CardBody>
    </Card>
  );
}

function PersonalTab({
  profile,
  editHref,
}: {
  profile: HrEmployeeProfileDto;
  editHref: string;
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <InfoCard
          icon={<GraduationCap className="h-4 w-4 text-violet-600" />}
          iconClassName="bg-violet-100 dark:bg-violet-950/50"
          title="Professional Information"
          editHref={editHref}
        >
          <DetailRow label="Job title" value={displayValue(profile.jobTitle)} />
          <DetailRow
            label="Department"
            value={displayValue(profile.departmentName)}
          />
          <DetailRow
            label="Level of Education"
            value={displayValue(profile.educationLevel)}
          />
          <DetailRow label="Degree" value={displayValue(profile.degree)} />
          <DetailRow label="Notes" value={displayValue(profile.notes)} />
        </InfoCard>

        <InfoCard
          icon={<Home className="h-4 w-4 text-sky-600" />}
          iconClassName="bg-sky-100 dark:bg-sky-950/50"
          title="Home Address"
          editHref={editHref}
        >
          <DetailRow
            label="Address"
            value={displayValue(profile.addressLine1)}
          />
          <DetailRow
            label="Address (cont.)"
            value={displayValue(profile.addressLine2)}
          />
          <DetailRow label="City" value={displayValue(profile.city)} />
          <DetailRow
            label="Postal code"
            value={displayValue(profile.postalCode)}
          />
        </InfoCard>

        <InfoCard
          icon={<Receipt className="h-4 w-4 text-amber-600" />}
          iconClassName="bg-amber-100 dark:bg-amber-950/50"
          title="Tax Information"
          editHref={editHref}
        >
          <DetailRow
            label="Tax Number"
            value={displayValue(profile.taxNumber)}
          />
          <DetailRow
            label="Tax office"
            value={displayValue(profile.taxOffice)}
          />
          <DetailRow
            label="Tax status"
            value={displayValue(
              getHrTaxStatusLabel(profile.taxStatus) ?? undefined,
            )}
          />
        </InfoCard>
      </div>

      <EmployeeAuditTrailCard employeeId={profile.id} />
    </div>
  );
}

function JobTab({
  profile,
  editHref,
}: {
  profile: HrEmployeeProfileDto;
  editHref: string;
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <InfoCard
        icon={<Briefcase className="h-4 w-4 text-brand-600" />}
        iconClassName="bg-brand-100 dark:bg-brand-950/50"
        title="Role & department"
        editHref={editHref}
      >
        <DetailRow label="Job title" value={displayValue(profile.jobTitle)} />
        <DetailRow
          label="Department"
          value={displayValue(profile.departmentName)}
        />
        <DetailRow
          label="Employee number"
          value={displayValue(profile.employeeNumber)}
        />
        <DetailRow label="Status" value={formatStatus(profile.status)} />
      </InfoCard>

      <InfoCard
        icon={<Calendar className="h-4 w-4 text-emerald-600" />}
        iconClassName="bg-emerald-100 dark:bg-emerald-950/50"
        title="Employment details"
        editHref={editHref}
      >
        <DetailRow label="Hire date" value={displayDate(profile.hireDate)} />
        <DetailRow
          label="Employment type"
          value={displayValue(
            getHrEmploymentTypeLabel(profile.employmentType) ?? undefined,
          )}
        />
        <DetailRow label="Work email" value={displayValue(profile.email)} />
        <DetailRow label="Work phone" value={displayValue(profile.phone)} />
      </InfoCard>

      <InfoCard
        icon={<Wallet className="h-4 w-4 text-emerald-600" />}
        iconClassName="bg-emerald-100 dark:bg-emerald-950/50"
        title="Salary information"
        editHref={editHref}
      >
        <DetailRow
          label="Base salary"
          value={
            profile.baseSalary != null
              ? formatCurrency(profile.baseSalary, {
                  currency: profile.salaryCurrency ?? 'NGN',
                })
              : '—'
          }
        />
        <DetailRow
          label="Pay frequency"
          value={displayValue(profile.payFrequency ?? undefined)}
        />
        <DetailRow
          label="Currency"
          value={displayValue(profile.salaryCurrency ?? undefined)}
        />
        <DetailRow
          label="Account name"
          value={displayValue(profile.accountName ?? undefined)}
        />
        <DetailRow label="Bank" value={displayValue(profile.bankName ?? undefined)} />
        <DetailRow
          label="Account number"
          value={displayValue(profile.accountNumber ?? undefined)}
        />
        <DetailRow
          label="Sort code"
          value={displayValue(profile.sortCode ?? undefined)}
        />
        {profile.entitlements.payroll && profile.payrollSummary?.lastPayDate ? (
          <DetailRow
            label="Last pay date"
            value={displayDate(profile.payrollSummary.lastPayDate)}
          />
        ) : null}
      </InfoCard>
    </div>
  );
}

export function EmployeeProfileView({
  profile,
}: {
  profile: HrEmployeeProfileDto;
}) {
  const editHref = `/dashboard/hr/employees/${profile.id}/edit`;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<ProfileTab>('personal');

  const tabItems = useMemo(() => {
    const items = [...BASE_TAB_ITEMS];
    if (profile.isSelfView) {
      items.push({ id: 'security', label: 'Security' });
    }
    return items;
  }, [profile.isSelfView]);

  useEffect(() => {
    if (!isProfileTab(requestedTab)) {
      setActiveTab('personal');
      return;
    }

    if (requestedTab === 'security' && !profile.isSelfView) {
      setActiveTab('personal');
      return;
    }

    setActiveTab(requestedTab);
  }, [profile.isSelfView, requestedTab]);

  function handleTabChange(tab: ProfileTab) {
    setActiveTab(tab);
    const params = new URLSearchParams(searchParams.toString());
    if (tab === 'personal') {
      params.delete('tab');
    } else {
      params.set('tab', tab);
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <div className="space-y-6">
      <nav className="text-sm text-slate-500">
        <Link
          href="/dashboard/hr/employees"
          className="transition hover:text-slate-700 dark:hover:text-slate-300"
        >
          Employees
        </Link>
        <span className="mx-2">/</span>
        <span className="font-medium text-slate-900 dark:text-slate-100">
          Employee Profile
        </span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">
        <ProfileSidebar profile={profile} editHref={editHref} />

        <div className="min-w-0 space-y-4">
          <div className="overflow-x-auto rounded-2xl bg-slate-100/80 p-1.5 dark:bg-slate-800/50">
            <div className="flex w-max min-w-full gap-1">
              {tabItems.map((tab) => (
                <ProfileTabButton
                  key={tab.id}
                  active={activeTab === tab.id}
                  label={tab.label}
                  onClick={() => handleTabChange(tab.id)}
                />
              ))}
            </div>
          </div>

          {activeTab === 'personal' ? (
            <PersonalTab profile={profile} editHref={editHref} />
          ) : null}
          {activeTab === 'job' ? (
            <JobTab profile={profile} editHref={editHref} />
          ) : null}
          {activeTab === 'payslips' ? (
            <EmployeeProfilePayslipsTab profile={profile} />
          ) : null}
          {activeTab === 'documents' ? (
            <EmployeeProfileDocumentsTab
              profile={profile}
              editHref={editHref}
            />
          ) : null}
          {activeTab === 'leave' ? (
            <EmployeeProfileLeavesTab profile={profile} />
          ) : null}
          {activeTab === 'security' && profile.isSelfView ? (
            <EmployeeProfileSecurityTab />
          ) : null}
        </div>
      </div>
    </div>
  );
}
