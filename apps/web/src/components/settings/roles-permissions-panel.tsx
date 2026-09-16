'use client';

import {
  useAssignablePermissionCatalog,
  useCreateCustomRole,
  useDeleteCustomRole,
  useInstalledAddons,
  useManageableRoles,
  usePermissions,
  useResetRoleToDefault,
  useSetRolePermissions,
} from '@saas/hooks';
import {
  PERMISSIONS,
  isCorePermissionModule,
  isReadableAddonEntitlement,
} from '@saas/constants';
import type { PermissionDefinitionDto, RoleSummaryDto } from '@saas/types';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  Dialog,
  Input,
  Label,
  SearchableSelect,
  Textarea,
} from '@saas/ui';
import { Check, Loader2, Plus, RotateCcw, Shield, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

function slugifyRoleName(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
}

function moduleTitle(module: string) {
  return module
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function SettingsSubnav({
  active,
}: {
  active: 'workspace' | 'team' | 'roles';
}) {
  const links = [
    {
      id: 'workspace' as const,
      href: '/dashboard/settings',
      label: 'Workspace',
    },
    {
      id: 'team' as const,
      href: '/dashboard/settings/team-access',
      label: 'Team access',
    },
    {
      id: 'roles' as const,
      href: '/dashboard/settings/roles',
      label: 'Roles & permissions',
    },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {links.map((link) => (
        <Link
          key={link.id}
          href={link.href}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
            active === link.id
              ? 'bg-brand-600 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          {link.label}
        </Link>
      ))}
    </div>
  );
}

function RoleListItem({
  role,
  active,
  canDelete,
  onSelect,
  onDelete,
}: {
  role: RoleSummaryDto;
  active: boolean;
  canDelete: boolean;
  onSelect: () => void;
  onDelete?: () => void;
}) {
  return (
    <div
      className={`flex items-start gap-2 rounded-xl px-2 py-2 ${
        active
          ? 'bg-brand-500/10 ring-1 ring-brand-500/20'
          : 'hover:bg-slate-50 dark:hover:bg-white/5'
      }`}
    >
      <button
        type="button"
        className="min-w-0 flex-1 text-left"
        onClick={onSelect}
      >
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
            {role.name}
          </span>
          {role.kind === 'system' && !role.isOverride ? (
            <Badge tone="gray">Default</Badge>
          ) : null}
          {role.isOverride ? <Badge tone="violet">Customized</Badge> : null}
          {role.editable === false ? (
            <Badge tone="amber">Read-only</Badge>
          ) : null}
        </span>
        <span className="mt-0.5 block text-xs text-slate-500">
          {role.permissionSlugs.length} permission
          {role.permissionSlugs.length === 1 ? '' : 's'}
        </span>
      </button>
      {canDelete && role.kind === 'custom' && onDelete ? (
        <button
          type="button"
          title="Delete role"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
          onClick={onDelete}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function RolesPermissionsPanel() {
  const { data: authorization, isLoading: authLoading } = usePermissions();
  const canRead =
    authorization?.permissions.includes(PERMISSIONS.ROLE_READ) ?? false;
  const canCreate =
    authorization?.permissions.includes(PERMISSIONS.ROLE_CREATE) ?? false;
  const canUpdate =
    authorization?.permissions.includes(PERMISSIONS.ROLE_UPDATE) ?? false;
  const canDelete =
    authorization?.permissions.includes(PERMISSIONS.ROLE_DELETE) ?? false;

  const rolesQuery = useManageableRoles(canRead);
  const catalogQuery = useAssignablePermissionCatalog(canRead);
  const installedQuery = useInstalledAddons(canRead);
  const createRole = useCreateCustomRole();
  const deleteRole = useDeleteCustomRole();
  const setPermissions = useSetRolePermissions();
  const resetRole = useResetRoleToDefault();

  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [draftSlugs, setDraftSlugs] = useState<string[]>([]);
  const [moduleFilter, setModuleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);

  const defaultRoles = useMemo(
    () =>
      (rolesQuery.data ?? []).filter(
        (role) =>
          role.kind === 'system' ||
          (role.isSystem && !role.slug.startsWith('addon-')),
      ),
    [rolesQuery.data],
  );
  const customRoles = useMemo(
    () =>
      (rolesQuery.data ?? []).filter(
        (role) =>
          role.kind === 'custom' || (!role.isSystem && role.kind !== 'addon'),
      ),
    [rolesQuery.data],
  );

  const selectedRole = useMemo(
    () =>
      (rolesQuery.data ?? []).find((role) => role.id === selectedRoleId) ??
      null,
    [rolesQuery.data, selectedRoleId],
  );

  useEffect(() => {
    if (!selectedRoleId && rolesQuery.data?.length) {
      setSelectedRoleId(rolesQuery.data[0]!.id);
    }
  }, [rolesQuery.data, selectedRoleId]);

  useEffect(() => {
    if (
      selectedRoleId &&
      rolesQuery.data &&
      !rolesQuery.data.some((role) => role.id === selectedRoleId)
    ) {
      setSelectedRoleId(rolesQuery.data[0]?.id ?? '');
    }
  }, [rolesQuery.data, selectedRoleId]);

  useEffect(() => {
    if (!selectedRole) {
      setDraftSlugs([]);
      return;
    }
    setDraftSlugs([...selectedRole.permissionSlugs].sort());
  }, [selectedRole]);

  const activeAddons = useMemo(() => {
    return (installedQuery.data ?? [])
      .filter((addon) => isReadableAddonEntitlement(addon))
      .map((addon) => ({
        slug: addon.addonSlug,
        name: addon.addonName || moduleTitle(addon.addonSlug),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [installedQuery.data]);

  const activeAddonSlugs = useMemo(
    () => new Set(activeAddons.map((addon) => addon.slug)),
    [activeAddons],
  );

  const activeAddonTitles = useMemo(
    () => activeAddons.map((addon) => addon.name),
    [activeAddons],
  );

  const addonNameBySlug = useMemo(() => {
    const map = new Map<string, string>();
    for (const addon of activeAddons) {
      map.set(addon.slug, addon.name);
    }
    return map;
  }, [activeAddons]);

  const moduleSelectOptions = useMemo(
    () => [
      { value: '', label: 'All active addons' },
      ...activeAddons.map((addon) => ({
        value: addon.slug,
        label: addon.name,
      })),
    ],
    [activeAddons],
  );

  useEffect(() => {
    if (moduleFilter && !activeAddonSlugs.has(moduleFilter)) {
      setModuleFilter('');
    }
  }, [activeAddonSlugs, moduleFilter]);

  const scopedCatalog = useMemo(() => {
    const catalog = catalogQuery.data ?? [];
    return catalog.filter((permission) => {
      if (isCorePermissionModule(permission.module)) {
        // Core workspace permissions stay available under "All", not in the
        // addon module picker.
        return !moduleFilter;
      }
      if (!activeAddonSlugs.has(permission.module)) {
        return false;
      }
      if (moduleFilter && permission.module !== moduleFilter) {
        return false;
      }
      return true;
    });
  }, [activeAddonSlugs, catalogQuery.data, moduleFilter]);

  const groupedPermissions = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = scopedCatalog.filter((permission) => {
      if (!query) return true;
      return (
        permission.name.toLowerCase().includes(query) ||
        permission.slug.toLowerCase().includes(query) ||
        permission.module.toLowerCase().includes(query) ||
        (addonNameBySlug.get(permission.module) ?? '')
          .toLowerCase()
          .includes(query)
      );
    });

    const groups = new Map<string, PermissionDefinitionDto[]>();
    for (const permission of filtered) {
      const list = groups.get(permission.module) ?? [];
      list.push(permission);
      groups.set(permission.module, list);
    }

    return [...groups.entries()].sort(([left], [right]) => {
      const leftAddon = activeAddonSlugs.has(left);
      const rightAddon = activeAddonSlugs.has(right);
      if (leftAddon !== rightAddon) {
        return leftAddon ? -1 : 1;
      }
      const leftLabel = addonNameBySlug.get(left) ?? moduleTitle(left);
      const rightLabel = addonNameBySlug.get(right) ?? moduleTitle(right);
      return leftLabel.localeCompare(rightLabel);
    });
  }, [activeAddonSlugs, addonNameBySlug, scopedCatalog, search]);

  const dirty = useMemo(() => {
    if (!selectedRole) return false;
    const current = [...selectedRole.permissionSlugs].sort().join('|');
    const draft = [...draftSlugs].sort().join('|');
    return current !== draft;
  }, [draftSlugs, selectedRole]);

  const canEditSelected = Boolean(canUpdate && selectedRole?.editable);

  function togglePermission(slug: string) {
    if (!canEditSelected) return;
    setDraftSlugs((current) =>
      current.includes(slug)
        ? current.filter((item) => item !== slug)
        : [...current, slug].sort(),
    );
  }

  function toggleModule(
    module: string,
    permissions: PermissionDefinitionDto[],
  ) {
    if (!canEditSelected) return;
    const slugs = permissions.map((item) => item.slug);
    const allSelected = slugs.every((slug) => draftSlugs.includes(slug));
    setDraftSlugs((current) => {
      if (allSelected) {
        return current.filter((slug) => !slugs.includes(slug));
      }
      return [...new Set([...current, ...slugs])].sort();
    });
  }

  async function handleSave() {
    if (!selectedRole || !canEditSelected) return;
    const updated = await setPermissions.mutateAsync({
      roleId: selectedRole.id,
      permissionSlugs: draftSlugs,
    });
    // Copy-on-write may return a new tenant override id.
    setSelectedRoleId(updated.id);
  }

  async function handleReset() {
    if (!selectedRole?.isOverride || !canUpdate) return;
    const confirmed = window.confirm(
      `Reset “${selectedRole.name}” to the platform default permissions?`,
    );
    if (!confirmed) return;
    const updated = await resetRole.mutateAsync(selectedRole.id);
    setSelectedRoleId(updated.id);
  }

  async function handleCreate() {
    if (!canCreate) return;
    const slug = newSlug || slugifyRoleName(newName);
    if (!newName.trim() || !slug) return;
    const created = await createRole.mutateAsync({
      name: newName.trim(),
      slug,
      description: newDescription.trim() || undefined,
      permissionSlugs: [],
    });
    setCreateOpen(false);
    setNewName('');
    setNewSlug('');
    setNewDescription('');
    setSlugTouched(false);
    setSelectedRoleId(created.id);
  }

  async function handleDelete(role: RoleSummaryDto) {
    if (!canDelete || role.kind !== 'custom') return;
    const confirmed = window.confirm(
      `Delete custom role “${role.name}”? Members will lose this role.`,
    );
    if (!confirmed) return;
    await deleteRole.mutateAsync(role.id);
    if (selectedRoleId === role.id) {
      setSelectedRoleId('');
    }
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

  if (!canRead) {
    return (
      <Card>
        <CardBody className="space-y-2">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            You don’t have permission to manage roles
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Ask an administrator with <code className="text-xs">role:read</code>{' '}
            access.
          </p>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles & permissions"
        description="Review default job roles and custom roles. Saving changes to a default role creates a workspace-only override — other tenants keep the platform template."
        action={
          canCreate ? (
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              New role
            </Button>
          ) : null
        }
      />

      <SettingsSubnav active="roles" />

      {activeAddonTitles.length > 0 ? (
        <Card>
          <CardBody className="space-y-2">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-slate-400" />
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Permission catalog scoped to active addons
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
              Core workspace permissions (users, roles, billing, etc.) are
              always available. Platform-only permissions are excluded.
            </p>
          </CardBody>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card>
          <CardBody className="space-y-4 p-3">
            {rolesQuery.isLoading ? (
              <p className="px-2 py-4 text-sm text-slate-500">Loading…</p>
            ) : rolesQuery.isError ? (
              <p className="px-2 py-4 text-sm text-rose-600 dark:text-rose-400">
                Could not load roles. Refresh the page or try again in a moment.
              </p>
            ) : (
              <>
                <div className="space-y-2">
                  <p className="px-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Default roles
                  </p>
                  {defaultRoles.length === 0 ? (
                    <p className="px-2 py-2 text-sm text-slate-500">
                      No default roles available.
                    </p>
                  ) : (
                    defaultRoles.map((role) => (
                      <RoleListItem
                        key={role.id}
                        role={role}
                        active={role.id === selectedRoleId}
                        canDelete={false}
                        onSelect={() => setSelectedRoleId(role.id)}
                      />
                    ))
                  )}
                </div>

                <div className="space-y-2">
                  <p className="px-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Custom roles
                  </p>
                  {customRoles.length === 0 ? (
                    <p className="px-2 py-2 text-sm text-slate-500">
                      No custom roles yet. Create one to start assigning
                      permissions.
                    </p>
                  ) : (
                    customRoles.map((role) => (
                      <RoleListItem
                        key={role.id}
                        role={role}
                        active={role.id === selectedRoleId}
                        canDelete={canDelete}
                        onSelect={() => setSelectedRoleId(role.id)}
                        onDelete={() => void handleDelete(role)}
                      />
                    ))
                  )}
                </div>
              </>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-4">
            {!selectedRole ? (
              <p className="text-sm text-slate-500">
                Select a default or custom role to manage its permissions.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                        {selectedRole.name}
                      </h3>
                      {selectedRole.kind === 'system' &&
                      !selectedRole.isOverride ? (
                        <Badge tone="gray">Platform default</Badge>
                      ) : null}
                      {selectedRole.isOverride ? (
                        <Badge tone="violet">Workspace override</Badge>
                      ) : null}
                    </div>
                    <p className="text-sm text-slate-500">
                      {selectedRole.description || `Slug: ${selectedRole.slug}`}
                    </p>
                    {selectedRole.kind === 'system' && selectedRole.editable ? (
                      <p className="mt-1 text-xs text-slate-500">
                        Saving creates or updates a workspace-only copy. Other
                        tenants keep the platform template.
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="brand">{draftSlugs.length} selected</Badge>
                    {selectedRole.isOverride && canUpdate ? (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={resetRole.isPending || dirty}
                        onClick={() => void handleReset()}
                      >
                        {resetRole.isPending ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <RotateCcw className="mr-2 h-4 w-4" />
                        )}
                        Reset to platform default
                      </Button>
                    ) : null}
                    {canEditSelected ? (
                      <Button
                        type="button"
                        disabled={!dirty || setPermissions.isPending}
                        onClick={() => void handleSave()}
                      >
                        {setPermissions.isPending ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Check className="mr-2 h-4 w-4" />
                        )}
                        Save permissions
                      </Button>
                    ) : null}
                  </div>
                </div>

                {!canUpdate ? (
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    You can view permissions but need{' '}
                    <code className="text-xs">role:update</code> to change them.
                  </p>
                ) : selectedRole.editable === false ? (
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    This role is read-only. Owner access cannot be changed from
                    the workspace UI.
                  </p>
                ) : null}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="perm-search">Search permissions</Label>
                    <Input
                      id="perm-search"
                      value={search}
                      placeholder="Name or slug…"
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="perm-module">Addon</Label>
                    <SearchableSelect
                      id="perm-module"
                      value={moduleFilter}
                      placeholder="All active addons"
                      searchPlaceholder="Search addons…"
                      emptyMessage="No active addons"
                      options={moduleSelectOptions}
                      onChange={setModuleFilter}
                    />
                  </div>
                </div>

                {catalogQuery.isLoading ? (
                  <p className="text-sm text-slate-500">Loading catalog…</p>
                ) : activeAddons.length === 0 && moduleFilter ? (
                  <p className="text-sm text-slate-500">
                    Activate an addon to manage its permissions here.
                  </p>
                ) : groupedPermissions.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No permissions match these filters.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {groupedPermissions.map(([module, permissions]) => {
                      const allSelected = permissions.every((item) =>
                        draftSlugs.includes(item.slug),
                      );
                      const groupTitle =
                        addonNameBySlug.get(module) ??
                        (isCorePermissionModule(module)
                          ? `Workspace · ${moduleTitle(module)}`
                          : moduleTitle(module));
                      return (
                        <div
                          key={module}
                          className="overflow-hidden rounded-xl border border-slate-200 dark:border-white/10"
                        >
                          <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-white/10 dark:bg-slate-900/60">
                            <div>
                              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {groupTitle}
                              </p>
                              <p className="text-xs text-slate-500">
                                {permissions.length} permission
                                {permissions.length === 1 ? '' : 's'}
                              </p>
                            </div>
                            {canEditSelected ? (
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                  toggleModule(module, permissions)
                                }
                              >
                                {allSelected ? 'Clear module' : 'Select module'}
                              </Button>
                            ) : null}
                          </div>
                          <ul className="divide-y divide-slate-100 dark:divide-white/5">
                            {permissions.map((permission) => {
                              const checked = draftSlugs.includes(
                                permission.slug,
                              );
                              return (
                                <li key={permission.id}>
                                  <label
                                    className={`flex items-start gap-3 px-4 py-3 ${
                                      canEditSelected
                                        ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5'
                                        : 'cursor-default opacity-80'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                                      checked={checked}
                                      disabled={!canEditSelected}
                                      onChange={() =>
                                        togglePermission(permission.slug)
                                      }
                                    />
                                    <span className="min-w-0">
                                      <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                                        {permission.name}
                                      </span>
                                      <span className="block text-xs text-slate-500">
                                        {permission.slug}
                                        {permission.description
                                          ? ` · ${permission.description}`
                                          : ''}
                                      </span>
                                    </span>
                                  </label>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </CardBody>
        </Card>
      </div>

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create custom role"
        description="Custom roles are workspace-specific and can be assigned from Team access."
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="role-name">Name</Label>
            <Input
              id="role-name"
              value={newName}
              onChange={(event) => {
                const value = event.target.value;
                setNewName(value);
                if (!slugTouched) {
                  setNewSlug(slugifyRoleName(value));
                }
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="role-slug">Slug</Label>
            <Input
              id="role-slug"
              value={newSlug}
              onChange={(event) => {
                setSlugTouched(true);
                setNewSlug(slugifyRoleName(event.target.value));
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="role-description">Description</Label>
            <Textarea
              id="role-description"
              value={newDescription}
              onChange={(event) => setNewDescription(event.target.value)}
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={
                !newName.trim() ||
                !(newSlug || slugifyRoleName(newName)) ||
                createRole.isPending
              }
              onClick={() => void handleCreate()}
            >
              {createRole.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Create role
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
