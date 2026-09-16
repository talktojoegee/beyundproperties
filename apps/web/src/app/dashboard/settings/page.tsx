'use client';

import {
  useTenantSettings,
  useUpdateTenantSettings,
  useUploadTenantAsset,
  type TenantAssetType,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import { UpdateTenantSettingsInput } from '@saas/validation';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  ImageUploadField,
  Input,
  Textarea,
} from '@saas/ui';
import { CreditCard, Globe, Palette, Search, UserCircle } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { resolveApiAssetUrl } from '../../../lib/property-utils';

type SettingsTab = 'branding' | 'profile' | 'seo' | 'payments';

const TABS: Array<{
  id: SettingsTab;
  label: string;
  description: string;
  icon: typeof Palette;
}> = [
  {
    id: 'branding',
    label: 'Brand',
    description: 'Logo, colors, and visual identity',
    icon: Palette,
  },
  {
    id: 'profile',
    label: 'Profile',
    description: 'Organization details and contact info',
    icon: UserCircle,
  },
  {
    id: 'seo',
    label: 'SEO & discovery',
    description: 'Search and social metadata',
    icon: Search,
  },
  {
    id: 'payments',
    label: 'Online payments',
    description: 'Paystack keys for invoice checkout',
    icon: CreditCard,
  },
];

const SETTINGS_LINKS = [
  { href: '/dashboard/settings', label: 'Workspace' },
  { href: '/dashboard/settings/team-access', label: 'Team access' },
  { href: '/dashboard/settings/roles', label: 'Roles & permissions' },
] as const;

export default function SettingsPage() {
  const { data, isLoading } = useTenantSettings();
  const updateSettings = useUpdateTenantSettings();
  const uploadAsset = useUploadTenantAsset();
  const [activeTab, setActiveTab] = useState<SettingsTab>('branding');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [uploadingAsset, setUploadingAsset] = useState<TenantAssetType | null>(
    null,
  );

  const [name, setName] = useState('');
  const [branding, setBranding] = useState({
    tagline: '',
    primaryColor: '#dc2626',
    logoUrl: '',
    faviconUrl: '',
  });
  const [profile, setProfile] = useState({
    legalName: '',
    supportEmail: '',
    supportPhone: '',
    websiteUrl: '',
    address: '',
    timezone: '',
  });
  const [seo, setSeo] = useState({
    metaTitle: '',
    metaDescription: '',
    keywords: '',
    ogImageUrl: '',
    allowIndexing: true,
  });
  const [payments, setPayments] = useState({
    enabled: false,
    paystackPublicKey: '',
    paystackSecretKey: '',
    hasSecretKey: false,
  });

  useEffect(() => {
    if (!data) {
      return;
    }

    setName(data.name ?? '');
    setBranding({
      tagline: data.branding?.tagline ?? '',
      primaryColor: data.branding?.primaryColor ?? '#dc2626',
      logoUrl: data.branding?.logoUrl ?? '',
      faviconUrl: data.branding?.faviconUrl ?? '',
    });
    setProfile({
      legalName: data.profile?.legalName ?? '',
      supportEmail: data.profile?.supportEmail ?? '',
      supportPhone: data.profile?.supportPhone ?? '',
      websiteUrl: data.profile?.websiteUrl ?? '',
      address: data.profile?.address ?? '',
      timezone: data.profile?.timezone ?? '',
    });
    setSeo({
      metaTitle: data.seo?.metaTitle ?? '',
      metaDescription: data.seo?.metaDescription ?? '',
      keywords: data.seo?.keywords ?? '',
      ogImageUrl: data.seo?.ogImageUrl ?? '',
      allowIndexing: data.seo?.allowIndexing ?? true,
    });
    setPayments({
      enabled: data.payments?.enabled ?? false,
      paystackPublicKey: data.payments?.paystackPublicKey ?? '',
      paystackSecretKey: '',
      hasSecretKey: data.payments?.hasSecretKey ?? false,
    });
  }, [data]);

  async function saveSection(input: UpdateTenantSettingsInput) {
    setError(null);
    setSuccess(null);

    try {
      await updateSettings.mutateAsync(input);
      setSuccess('Settings saved.');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to save settings.',
      );
    }
  }

  async function savePayments() {
    if (payments.enabled) {
      if (!payments.paystackPublicKey.trim()) {
        setError(
          'Paystack public key is required when online payments are enabled.',
        );
        return;
      }
      if (!payments.paystackSecretKey.trim() && !payments.hasSecretKey) {
        setError(
          'Paystack secret key is required the first time you enable online payments.',
        );
        return;
      }
      if (!payments.paystackPublicKey.trim().startsWith('pk_')) {
        setError('Paystack public key must start with pk_test_ or pk_live_.');
        return;
      }
      if (
        payments.paystackSecretKey.trim() &&
        !payments.paystackSecretKey.trim().startsWith('sk_')
      ) {
        setError('Paystack secret key must start with sk_test_ or sk_live_.');
        return;
      }
    }

    await saveSection({
      payments: {
        enabled: payments.enabled,
        paystackPublicKey: payments.paystackPublicKey,
        ...(payments.paystackSecretKey
          ? { paystackSecretKey: payments.paystackSecretKey }
          : {}),
      },
    });

    setPayments((current) => ({
      ...current,
      paystackSecretKey: '',
      hasSecretKey:
        current.hasSecretKey || Boolean(current.paystackSecretKey.trim()),
    }));
  }

  async function handleAssetUpload(assetType: TenantAssetType, file: File) {
    setError(null);
    setSuccess(null);
    setUploadingAsset(assetType);

    try {
      const result = await uploadAsset.mutateAsync({ assetType, file });

      if (assetType === 'logo') {
        setBranding((current) => ({ ...current, logoUrl: result.url }));
      } else if (assetType === 'favicon') {
        setBranding((current) => ({ ...current, faviconUrl: result.url }));
      } else {
        setSeo((current) => ({ ...current, ogImageUrl: result.url }));
      }

      setSuccess('Image uploaded.');
    } catch (err) {
      throw err instanceof ApiError ? new Error(err.message) : err;
    } finally {
      setUploadingAsset(null);
    }
  }

  async function handleAssetRemove(
    assetType: TenantAssetType,
    field: 'logoUrl' | 'faviconUrl' | 'ogImageUrl',
  ) {
    setError(null);
    setSuccess(null);

    try {
      if (field === 'ogImageUrl') {
        await updateSettings.mutateAsync({ seo: { ...seo, ogImageUrl: '' } });
        setSeo((current) => ({ ...current, ogImageUrl: '' }));
      } else {
        await updateSettings.mutateAsync({
          branding: { ...branding, [field]: '' },
        });
        setBranding((current) => ({ ...current, [field]: '' }));
      }
      setSuccess('Image removed.');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to remove image.',
      );
    }
  }

  const busy = isLoading || updateSettings.isPending || uploadAsset.isPending;

  return (
    <>
      <PageHeader
        title="Settings"
        description="Configure your organization profile, branding, payments, and discovery settings."
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {SETTINGS_LINKS.map((link) => {
          const active = link.href === '/dashboard/settings';
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <Card>
          <CardBody className="space-y-1 p-2">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setError(null);
                    setSuccess(null);
                  }}
                  className={`flex w-full cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-300 ${
                    active
                      ? 'bg-brand-500/10 text-brand-700 shadow-sm ring-1 ring-brand-500/20 backdrop-blur-sm dark:bg-brand-500/15 dark:text-brand-300'
                      : 'text-slate-600 hover:bg-white/50 dark:text-slate-300 dark:hover:bg-white/5'
                  }`}
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    <span className="block text-sm font-medium">
                      {tab.label}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      {tab.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </CardBody>
        </Card>

        <div className="space-y-4">
          {isLoading ? (
            <Card>
              <CardBody>
                <p className="text-sm text-slate-500">Loading settings...</p>
              </CardBody>
            </Card>
          ) : (
            <>
              {activeTab === 'branding' && (
                <Card>
                  <CardHeader
                    title="Brand settings"
                    description="Customize how your organization appears across the platform."
                  />
                  <CardBody className="space-y-4">
                    <Input
                      label="Organization name"
                      name="tenantDisplayName"
                      placeholder="Your organization name"
                      value={name}
                      disabled={busy}
                      onChange={(event) => setName(event.target.value)}
                    />
                    <Input
                      label="Tagline"
                      placeholder="Short description shown in headers"
                      value={branding.tagline}
                      disabled={busy}
                      onChange={(event) =>
                        setBranding((current) => ({
                          ...current,
                          tagline: event.target.value,
                        }))
                      }
                    />
                    <div className="grid gap-4 sm:grid-cols-[120px_minmax(0,1fr)]">
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                          Primary color
                        </label>
                        <input
                          type="color"
                          value={branding.primaryColor}
                          disabled={busy}
                          onChange={(event) =>
                            setBranding((current) => ({
                              ...current,
                              primaryColor: event.target.value,
                            }))
                          }
                          className="h-10 w-full cursor-pointer rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900"
                        />
                      </div>
                      <Input
                        label="Primary color (hex)"
                        name="primaryColor"
                        value={branding.primaryColor}
                        disabled={busy}
                        onChange={(event) =>
                          setBranding((current) => ({
                            ...current,
                            primaryColor: event.target.value,
                          }))
                        }
                      />
                    </div>
                    <ImageUploadField
                      label="Logo"
                      description="Shown in the sidebar and login screens. Leave empty to use the platform default logo."
                      value={branding.logoUrl}
                      previewUrl={
                        branding.logoUrl
                          ? resolveApiAssetUrl(branding.logoUrl)
                          : undefined
                      }
                      preview="square"
                      disabled={busy}
                      loading={uploadingAsset === 'logo'}
                      onUpload={(file) => handleAssetUpload('logo', file)}
                      onRemove={() => handleAssetRemove('logo', 'logoUrl')}
                    />
                    <ImageUploadField
                      label="Favicon"
                      description="Browser tab icon for your organization."
                      value={branding.faviconUrl}
                      previewUrl={
                        branding.faviconUrl
                          ? resolveApiAssetUrl(branding.faviconUrl)
                          : undefined
                      }
                      preview="icon"
                      accept="image/png,image/jpeg,image/webp,image/x-icon,image/vnd.microsoft.icon,.ico"
                      disabled={busy}
                      loading={uploadingAsset === 'favicon'}
                      onUpload={(file) => handleAssetUpload('favicon', file)}
                      onRemove={() =>
                        handleAssetRemove('favicon', 'faviconUrl')
                      }
                    />
                    <Button
                      loading={busy}
                      onClick={() =>
                        saveSection({
                          name,
                          branding,
                        })
                      }
                    >
                      Save brand settings
                    </Button>
                  </CardBody>
                </Card>
              )}

              {activeTab === 'profile' && (
                <Card>
                  <CardHeader
                    title="Organization profile"
                    description="Contact details and business information for your tenant."
                  />
                  <CardBody className="space-y-4">
                    <Input
                      label="Legal name"
                      name="legalName"
                      value={profile.legalName}
                      disabled={busy}
                      onChange={(event) =>
                        setProfile((current) => ({
                          ...current,
                          legalName: event.target.value,
                        }))
                      }
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label="Support email"
                        type="email"
                        name="supportEmail"
                        value={profile.supportEmail}
                        disabled={busy}
                        onChange={(event) =>
                          setProfile((current) => ({
                            ...current,
                            supportEmail: event.target.value,
                          }))
                        }
                      />
                      <Input
                        label="Support phone"
                        name="supportPhone"
                        value={profile.supportPhone}
                        disabled={busy}
                        onChange={(event) =>
                          setProfile((current) => ({
                            ...current,
                            supportPhone: event.target.value,
                          }))
                        }
                      />
                    </div>
                    <Input
                      label="Website URL"
                      placeholder="https://..."
                      value={profile.websiteUrl}
                      disabled={busy}
                      onChange={(event) =>
                        setProfile((current) => ({
                          ...current,
                          websiteUrl: event.target.value,
                        }))
                      }
                    />
                    <Textarea
                      label="Business address"
                      name="address"
                      rows={3}
                      value={profile.address}
                      disabled={busy}
                      onChange={(event) =>
                        setProfile((current) => ({
                          ...current,
                          address: event.target.value,
                        }))
                      }
                    />
                    <Input
                      label="Timezone"
                      placeholder="e.g. Europe/London"
                      value={profile.timezone}
                      disabled={busy}
                      onChange={(event) =>
                        setProfile((current) => ({
                          ...current,
                          timezone: event.target.value,
                        }))
                      }
                    />
                    <Button
                      loading={busy}
                      onClick={() => saveSection({ profile })}
                    >
                      Save profile
                    </Button>
                  </CardBody>
                </Card>
              )}

              {activeTab === 'seo' && (
                <Card>
                  <CardHeader
                    title="SEO & discovery"
                    description="Control how your organization appears in search engines and social previews."
                  />
                  <CardBody className="space-y-4">
                    <Input
                      label="Meta title"
                      placeholder="Up to 120 characters"
                      value={seo.metaTitle}
                      disabled={busy}
                      onChange={(event) =>
                        setSeo((current) => ({
                          ...current,
                          metaTitle: event.target.value,
                        }))
                      }
                    />
                    <Textarea
                      label="Meta description"
                      rows={3}
                      placeholder="Brief summary for search results"
                      value={seo.metaDescription}
                      disabled={busy}
                      onChange={(event) =>
                        setSeo((current) => ({
                          ...current,
                          metaDescription: event.target.value,
                        }))
                      }
                    />
                    <Input
                      label="Keywords"
                      placeholder="property, real estate, rentals"
                      value={seo.keywords}
                      disabled={busy}
                      onChange={(event) =>
                        setSeo((current) => ({
                          ...current,
                          keywords: event.target.value,
                        }))
                      }
                    />
                    <ImageUploadField
                      label="Open Graph image"
                      description="Preview image for social sharing and discovery."
                      value={seo.ogImageUrl}
                      previewUrl={
                        seo.ogImageUrl
                          ? resolveApiAssetUrl(seo.ogImageUrl)
                          : undefined
                      }
                      preview="wide"
                      disabled={busy}
                      loading={uploadingAsset === 'og-image'}
                      onUpload={(file) => handleAssetUpload('og-image', file)}
                      onRemove={() =>
                        handleAssetRemove('og-image', 'ogImageUrl')
                      }
                    />
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={seo.allowIndexing}
                        disabled={busy}
                        onChange={(event) =>
                          setSeo((current) => ({
                            ...current,
                            allowIndexing: event.target.checked,
                          }))
                        }
                        className="h-4 w-4 rounded border-slate-300 text-brand-600"
                      />
                      Allow search engines to index public pages
                    </label>
                    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400">
                      <Globe className="h-4 w-4 shrink-0" />
                      Public discovery settings apply to tenant-facing pages
                      when published.
                    </div>
                    <Button loading={busy} onClick={() => saveSection({ seo })}>
                      Save SEO settings
                    </Button>
                  </CardBody>
                </Card>
              )}

              {activeTab === 'payments' && (
                <Card>
                  <CardHeader
                    title="Online payment integration"
                    description="Connect Paystack to accept card and bank payments on public invoice pages."
                  />
                  <CardBody className="space-y-4">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={payments.enabled}
                        disabled={busy}
                        onChange={(event) =>
                          setPayments((current) => ({
                            ...current,
                            enabled: event.target.checked,
                          }))
                        }
                        className="h-4 w-4 rounded border-slate-300 text-brand-600"
                      />
                      Enable online payments for invoices
                    </label>
                    <Input
                      label="Paystack public key"
                      name="paystackPublicKey"
                      placeholder="pk_test_..."
                      value={payments.paystackPublicKey}
                      disabled={busy}
                      onChange={(event) =>
                        setPayments((current) => ({
                          ...current,
                          paystackPublicKey: event.target.value,
                        }))
                      }
                    />
                    <Input
                      label="Paystack secret key"
                      name="paystackSecretKey"
                      type="password"
                      placeholder={
                        payments.hasSecretKey
                          ? 'Leave blank to keep existing secret key'
                          : 'sk_test_...'
                      }
                      value={payments.paystackSecretKey}
                      disabled={busy}
                      onChange={(event) =>
                        setPayments((current) => ({
                          ...current,
                          paystackSecretKey: event.target.value,
                        }))
                      }
                    />
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400">
                      Use your Paystack test keys while developing. Customers
                      will see the Paystack inline checkout when they pay an
                      invoice online. Your secret key is stored securely and
                      never shown again after saving.
                    </div>
                    <Button loading={busy} onClick={() => void savePayments()}>
                      Save payment settings
                    </Button>
                  </CardBody>
                </Card>
              )}
            </>
          )}

          {error && (
            <div className="rounded-2xl border border-rose-200/60 bg-rose-50/80 px-4 py-3 text-sm text-rose-700 backdrop-blur-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-2xl border border-emerald-200/60 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-700 backdrop-blur-sm">
              {success}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
