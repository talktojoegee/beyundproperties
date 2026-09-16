'use client';

import {
  useAssignMemberRole,
  useAssignableRoles,
  useInstalledAddons,
  usePermissions,
  useTenantMembershipAccess,
  useUnassignMemberRole,
} from '@saas/hooks';
import { PERMISSIONS, isReadableAddonEntitlement } from '@saas/constants';
import type { MembershipAccessMemberDto, RoleSummaryDto } from '@saas/types';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  Dialog,
  EmptyRow,
  Input,
  Label,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { Loader2, Shield, UserPlus, X } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

function memberDisplayName(member: MembershipAccessMemberDto) {
  const name = [member.firstName, member.lastName].filter(Boolean).join(' ');
  return name || member.email;
}

function roleTone(role: RoleSummaryDto): 'gray' | 'brand' | 'blue' | 'violet' {
  if (role.kind === 'addon') return 'violet';
  if (role.kind === 'system') return 'blue';
  return 'brand';
}

function roleKindLabel(role: RoleSummaryDto) {
  if (role.kind === 'addon') return 'Addon';
  if (role.kind === 'system') return 'System';
  return 'Custom';
}

export function TeamAccessPanel() {
  const { data: authorization, isLoading: authLoading } = usePermissions();
  const canManage =
    authorization?.permissions.includes(PERMISSIONS.USER_UPDATE) ?? false;

  const membersQuery = useTenantMembershipAccess(canManage);
  const assignableQuery = useAssignableRoles(canManage);
  const installedQuery = useInstalledAddons(canManage);
  const assignRole = useAssignMemberRole();
  const unassignRole = useUnassignMemberRole();

  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedMembershipId, setSelectedMembershipId] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState('');

  const activeAddonTitles = useMemo(() => {
    return (installedQuery.data ?? [])
      .filter((addon) => isReadableAddonEntitlement(addon))
      .map((addon) => addon.addonName || addon.addonSlug)
      .sort((a, b) => a.localeCompare(b));
  }, [installedQuery.data]);

  const members = useMemo(() => {
    const rows = membersQuery.data ?? [];
    const query = search.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((member) => {
      const haystack = [
        member.email,
        member.firstName,
        member.lastName,
        ...member.roles.map((role) => role.name),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [membersQuery.data, search]);

  const assignableForMember = useMemo(() => {
    const member = (membersQuery.data ?? []).find(
      (row) => row.membershipId === selectedMembershipId,
    );
    const assigned = new Set(member?.roles.map((role) => role.id) ?? []);
    return (assignableQuery.data ?? []).filter(
      (role) => role.assignable && !assigned.has(role.id),
    );
  }, [assignableQuery.data, membersQuery.data, selectedMembershipId]);

  function openAssignDialog(membershipId?: string) {
    setSelectedMembershipId(membershipId ?? '');
    setSelectedRoleId('');
    setDialogOpen(true);
  }

  async function handleAssign() {
    if (!selectedMembershipId || !selectedRoleId) return;
    await assignRole.mutateAsync({
      membershipId: selectedMembershipId,
      roleId: selectedRoleId,
    });
    setDialogOpen(false);
    setSelectedRoleId('');
  }

  if (authLoading) {
    return (
      <Card>
        <CardBody className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Checking access…
        </CardBody>
      </Card>
    );
  }

  if (!canManage) {
    return (
      <Card>
        <CardBody className="space-y-2">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            You don’t have permission to manage team access
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Ask a workspace owner or administrator with{' '}
            <code className="text-xs">user:update</code> to assign roles.
          </p>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team access"
        description="Assign job roles and active-addon roles to members. Addon roles appear only for addons currently active on this workspace."
        action={
          <Button type="button" onClick={() => openAssignDialog()}>
            <UserPlus className="mr-2 h-4 w-4" />
            Assign role
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        <Link
          href="/dashboard/settings"
          className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
        >
          Workspace settings
        </Link>
        <span className="rounded-full bg-brand-600 px-3 py-1.5 text-xs font-medium text-white">
          Team access
        </span>
        <Link
          href="/dashboard/settings/roles"
          className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
        >
          Roles & permissions
        </Link>
      </div>

      {activeAddonTitles.length > 0 ? (
        <Card>
          <CardBody className="space-y-2">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-slate-400" />
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Active addons ({activeAddonTitles.length})
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeAddonTitles.map((title) => (
                <Badge key={title} tone="violet">
                  {title}
                </Badge>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              Only roles for these addons can be assigned. Installing an addon
              grants its role to current members; you can then remove or re-add
              it per person.
            </p>
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-sm flex-1 space-y-1.5">
              <Label htmlFor="team-access-search">Search members</Label>
              <Input
                id="team-access-search"
                value={search}
                placeholder="Name, email, or role…"
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <p className="text-xs text-slate-500">
              {members.length} member{members.length === 1 ? '' : 's'}
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Member</Th>
                  <Th>Roles</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {membersQuery.isLoading ? (
                  <EmptyRow colSpan={4} message="Loading members…" />
                ) : members.length === 0 ? (
                  <EmptyRow
                    colSpan={4}
                    message="No members match your search."
                  />
                ) : (
                  members.map((member, index) => (
                    <tr key={member.membershipId}>
                      <SerialTd index={index} />
                      <Td>
                        <div className="min-w-[12rem]">
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {memberDisplayName(member)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {member.email}
                          </p>
                          {member.isOwner ? (
                            <Badge tone="amber" className="mt-1">
                              Owner
                            </Badge>
                          ) : null}
                        </div>
                      </Td>
                      <Td>
                        <div className="flex max-w-xl flex-wrap gap-1.5">
                          {member.roles.length === 0 ? (
                            <span className="text-xs text-slate-400">
                              No roles
                            </span>
                          ) : (
                            member.roles.map((role) => (
                              <span
                                key={role.id}
                                className="inline-flex items-center gap-1"
                              >
                                <Badge tone={roleTone(role)}>
                                  {role.name}
                                  <span className="ml-1 opacity-70">
                                    · {roleKindLabel(role)}
                                  </span>
                                </Badge>
                                {role.removable &&
                                !(
                                  !member.isOwner && role.slug === 'employee'
                                ) ? (
                                  <button
                                    type="button"
                                    title={`Remove ${role.name}`}
                                    disabled={unassignRole.isPending}
                                    onClick={() =>
                                      void unassignRole.mutateAsync({
                                        membershipId: member.membershipId,
                                        roleId: role.id,
                                      })
                                    }
                                    className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-white/10"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                ) : null}
                              </span>
                            ))
                          )}
                        </div>
                      </Td>
                      <Td className="text-right">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => openAssignDialog(member.membershipId)}
                        >
                          Assign
                        </Button>
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>
        </CardBody>
      </Card>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Assign role"
        description="Choose a member and a role. Addon roles are limited to addons active on this workspace."
        size="md"
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="assign-member">Member</Label>
            <SearchableSelect
              id="assign-member"
              value={selectedMembershipId}
              placeholder="Select member"
              searchPlaceholder="Search members…"
              options={(membersQuery.data ?? []).map((member) => ({
                value: member.membershipId,
                label: memberDisplayName(member),
                description: member.email,
              }))}
              onChange={(value) => {
                setSelectedMembershipId(value);
                setSelectedRoleId('');
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="assign-role">Role</Label>
            <SearchableSelect
              id="assign-role"
              value={selectedRoleId}
              placeholder={
                selectedMembershipId ? 'Select role' : 'Select a member first'
              }
              searchPlaceholder="Search roles…"
              disabled={!selectedMembershipId}
              emptyMessage="No assignable roles left for this member"
              options={assignableForMember.map((role) => ({
                value: role.id,
                label: role.name,
                description: `${roleKindLabel(role)}${
                  role.addonSlug ? ` · ${role.addonSlug}` : ''
                }`,
              }))}
              onChange={setSelectedRoleId}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={
                !selectedMembershipId || !selectedRoleId || assignRole.isPending
              }
              onClick={() => void handleAssign()}
            >
              {assignRole.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Assign role
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
