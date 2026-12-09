'use client';

import {
  useArchivePropertyListing,
  usePublishPropertyListing,
  useRecordPropertyListingView,
  useSubmitPropertyListingInquiry,
  useUnpublishPropertyListing,
  useUpdatePropertyListing,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import type { PropertyListingDetailDto } from '@saas/types';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ColorStatCard,
  DatePicker,
  Dialog,
  Input,
  Label,
  RichTextContent,
  cn,
  showAlert,
} from '@saas/ui';
import {
  Archive,
  Bath,
  BedDouble,
  CalendarClock,
  Check,
  Copy,
  Eye,
  ExternalLink,
  Link2,
  Mail,
  MapPin,
  Maximize2,
  MessageSquare,
  Phone,
  PlayCircle,
  Share2,
  Sparkles,
  Upload,
  UserCircle,
  Video,
  LayoutDashboard,
  Building2,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PropertyImageCarousel } from './property-image-carousel';
import { ListingPriceDetail } from './listing-price-display';
import {
  formatListingExpiry,
  getListingStatusBadgeTone,
  getListingStatusLabel,
  getListingTypeLabel,
} from '../../lib/property-listing-utils';
import { propertyHref } from '../../lib/property-utils';
import {
  createInspectionSlot,
  createListingVideo,
  formatInspectionSlot,
  getExpiryProgress,
  getListingShareUrl,
  getVideoEmbedUrl,
  mergeListingMetadata,
  parseListingMetadata,
  type ListingAssignedAgent,
  type ListingInspectionSlot,
} from '../../lib/property-listing-metadata';

type TabKey = 'overview' | 'media' | 'leads' | 'promote';

function TabButton({
  active,
  label,
  icon: Icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: typeof Eye;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all',
        active
          ? 'bg-brand-600 text-white'
          : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100',
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function SpecChip({
  icon: Icon,
  label,
}: {
  icon: typeof BedDouble;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/50 bg-white/70 px-3 py-1.5 text-xs font-medium text-slate-700 backdrop-blur-sm dark:border-white/10 dark:bg-white/10 dark:text-slate-200">
      <Icon className="h-3.5 w-3.5 text-brand-600" />
      {label}
    </span>
  );
}

function ShareButton({
  label,
  onClick,
  className,
}: {
  label: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]',
        className,
      )}
    >
      <Share2 className="h-4 w-4" />
      {label}
    </button>
  );
}

export function PropertyListingDetailView({
  listing,
}: {
  listing: PropertyListingDetailDto;
}) {
  const publish = usePublishPropertyListing();
  const unpublish = useUnpublishPropertyListing();
  const archive = useArchivePropertyListing();
  const updateListing = useUpdatePropertyListing();
  const recordView = useRecordPropertyListingView();
  const submitInquiry = useSubmitPropertyListingInquiry();
  const viewRecorded = useRef(false);

  const [tab, setTab] = useState<TabKey>('overview');
  const [actionError, setActionError] = useState<string | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const [virtualTourDraft, setVirtualTourDraft] = useState('');
  const [videoUrlDraft, setVideoUrlDraft] = useState('');
  const [videoTitleDraft, setVideoTitleDraft] = useState('');
  const [agentDraft, setAgentDraft] = useState<ListingAssignedAgent>({
    name: '',
    email: '',
    phone: '',
    title: 'Sales Agent',
  });
  const [slotLabel, setSlotLabel] = useState('Open house');
  const [slotDate, setSlotDate] = useState('');
  const [slotTime, setSlotTime] = useState('10:00');

  const [inquiryName, setInquiryName] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);

  const metadata = useMemo(
    () => parseListingMetadata(listing.metadata),
    [listing.metadata],
  );

  useEffect(() => {
    setVirtualTourDraft(metadata.virtualTourUrl ?? '');
    setAgentDraft({
      name: metadata.assignedAgent?.name ?? '',
      email: metadata.assignedAgent?.email ?? '',
      phone: metadata.assignedAgent?.phone ?? '',
      title: metadata.assignedAgent?.title ?? 'Sales Agent',
    });
  }, [listing.id, metadata.assignedAgent, metadata.virtualTourUrl]);

  useEffect(() => {
    if (viewRecorded.current) {
      return;
    }
    viewRecorded.current = true;
    recordView.mutate(listing.id);
  }, [listing.id, recordView]);

  const busy =
    publish.isPending ||
    unpublish.isPending ||
    archive.isPending ||
    updateListing.isPending ||
    submitInquiry.isPending;

  const expiryProgress = getExpiryProgress(
    listing.publishedAt,
    listing.expiresAt,
  );
  const expiryLabel = formatListingExpiry(listing.expiresAt);
  const shareUrl = getListingShareUrl(listing.slug);
  const shareText = `${listing.title} — ${getListingTypeLabel(listing.listingType)}`;
  const location = [listing.property.city, listing.property.state]
    .filter(Boolean)
    .join(', ');

  async function runAction(
    action: () => Promise<unknown>,
    fallback: string,
    success?: string,
  ) {
    setActionError(null);
    try {
      await action();
      if (success) {
        showAlert({ type: 'success', title: success });
      }
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : fallback);
    }
  }

  async function saveMetadata(
    patch: Parameters<typeof mergeListingMetadata>[1],
    successMessage: string,
  ) {
    await runAction(
      () =>
        updateListing.mutateAsync({
          id: listing.id,
          input: {
            metadata: mergeListingMetadata(listing.metadata, patch),
          },
        }),
      'Failed to save listing settings.',
      successMessage,
    );
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      showAlert({ type: 'success', title: 'Listing link copied' });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showAlert({ type: 'error', title: 'Could not copy link' });
    }
  }

  function openShare(target: 'whatsapp' | 'twitter' | 'facebook' | 'email') {
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(shareText);
    const urls = {
      whatsapp: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      email: `mailto:?subject=${encodedText}&body=${encodedText}%0A%0A${encodedUrl}`,
    };
    window.open(urls[target], '_blank', 'noopener,noreferrer');
  }

  async function handleInquirySubmit() {
    const slot = metadata.inspectionSlots?.find(
      (item) => item.id === selectedSlotId,
    );
    const message = [
      inquiryMessage.trim(),
      slot
        ? `Requested inspection: ${slot.label} (${formatInspectionSlot(slot.startsAt, slot.durationMinutes)})`
        : null,
    ]
      .filter(Boolean)
      .join('\n\n');

    await runAction(
      () =>
        submitInquiry.mutateAsync({
          id: listing.id,
          input: {
            name: inquiryName.trim(),
            email: inquiryEmail.trim() || undefined,
            phone: inquiryPhone.trim() || undefined,
            message: message || undefined,
          },
        }),
      'Failed to submit inquiry.',
      'Inquiry sent — a CRM lead and contact were created.',
    );

    setInquiryName('');
    setInquiryEmail('');
    setInquiryPhone('');
    setInquiryMessage('');
    setSelectedSlotId(null);
  }

  function requestInspectionSlot(slot: ListingInspectionSlot) {
    setSelectedSlotId(slot.id);
    setTab('leads');
    setInquiryMessage(
      `I would like to schedule an inspection for "${slot.label}".`,
    );
  }

  const tourEmbed = metadata.virtualTourUrl
    ? (getVideoEmbedUrl(metadata.virtualTourUrl) ?? metadata.virtualTourUrl)
    : null;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-white/40 bg-slate-900 shadow-2xl shadow-slate-900/20">
        <div className="absolute inset-0">
          {listing.property.images.length > 0 ? (
            <PropertyImageCarousel
              images={listing.property.images}
              className="h-full [&>div]:h-full [&>div>div]:aspect-auto [&>div>div]:min-h-[320px] [&>div>div]:rounded-none [&>div>div]:border-0"
            />
          ) : (
            <div className="flex min-h-[320px] items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900 text-slate-400">
              No photos yet
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-900/10" />
        </div>

        <div className="relative z-10 flex min-h-[320px] flex-col justify-between p-5 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <Badge tone={getListingStatusBadgeTone(listing.status)}>
                {getListingStatusLabel(listing.status)}
              </Badge>
              <Badge tone="brand">
                {getListingTypeLabel(listing.listingType)}
              </Badge>
              {listing.isFeatured ? (
                <Badge tone="amber">
                  <Sparkles className="mr-1 h-3 w-3" />
                  Featured
                </Badge>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/listings/${listing.slug}`}
                target="_blank"
                rel="noreferrer"
              >
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                >
                  <ExternalLink className="h-4 w-4" />
                  Public page
                </Button>
              </Link>
              {listing.property.images.length > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                  onClick={() => setGalleryOpen(true)}
                >
                  <Maximize2 className="h-4 w-4" />
                  Gallery
                </Button>
              ) : null}
              {listing.status === 'draft' ||
              listing.status === 'unpublished' ||
              listing.status === 'expired' ? (
                <Button
                  size="sm"
                  loading={publish.isPending}
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () => publish.mutateAsync(listing.id),
                      'Failed to publish listing.',
                      'Listing published',
                    )
                  }
                >
                  <Upload className="h-4 w-4" />
                  Publish
                </Button>
              ) : null}
              {listing.status === 'published' ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                  loading={unpublish.isPending}
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () => unpublish.mutateAsync(listing.id),
                      'Failed to unpublish listing.',
                      'Listing unpublished',
                    )
                  }
                >
                  Unpublish
                </Button>
              ) : null}
              {!['archived', 'sold', 'rented'].includes(listing.status) ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                  loading={archive.isPending}
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () => archive.mutateAsync(listing.id),
                      'Failed to archive listing.',
                      'Listing archived',
                    )
                  }
                >
                  <Archive className="h-4 w-4" />
                  Archive
                </Button>
              ) : null}
            </div>
          </div>

          <div className="mt-auto space-y-4 pt-8">
            {listing.listingCode ? (
              <p className="text-xs font-medium uppercase tracking-wider text-white/60">
                {listing.listingCode}
              </p>
            ) : null}
            <div>
              <h1 className="text-2xl font-bold text-white sm:text-3xl">
                {listing.title}
              </h1>
              {listing.headline ? (
                <p className="mt-2 max-w-2xl text-base text-white/80">
                  {listing.headline}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {listing.property.bedrooms != null ? (
                <SpecChip
                  icon={BedDouble}
                  label={`${listing.property.bedrooms} bed${listing.property.bedrooms === 1 ? '' : 's'}`}
                />
              ) : null}
              {listing.property.bathrooms ? (
                <SpecChip
                  icon={Bath}
                  label={`${listing.property.bathrooms} bath`}
                />
              ) : null}
              {location ? <SpecChip icon={MapPin} label={location} /> : null}
              <Link
                href={propertyHref({
                  id: listing.propertyId,
                  slug: listing.property.slug,
                })}
              >
                <SpecChip icon={Building2} label={listing.property.name} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ColorStatCard
          label="Listing views"
          value={listing.viewCount}
          hint="Tracked on each visit"
          color="brand"
          icon={<Eye className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Inquiries"
          value={listing.inquiryCount}
          hint="Creates CRM leads"
          color="emerald"
          icon={<MessageSquare className="h-5 w-5" />}
          onClick={() => setTab('leads')}
        />
        <ColorStatCard
          label="Listing price"
          value={
            listing.listingType === 'rent' || listing.listingType === 'lease'
              ? listing.rentalPrice
                ? `₦${Number(listing.rentalPrice).toLocaleString()}`
                : 'On request'
              : listing.price
                ? `₦${Number(listing.price).toLocaleString()}`
                : 'On request'
          }
          hint={getListingTypeLabel(listing.listingType)}
          color="violet"
          icon={<Sparkles className="h-5 w-5" />}
        />
        <ColorStatCard
          label={expiryLabel ?? 'No expiry'}
          value={
            expiryProgress != null ? `${Math.round(expiryProgress)}%` : 'Open'
          }
          hint={
            listing.expiresAt
              ? `Until ${new Date(listing.expiresAt).toLocaleDateString()}`
              : 'Runs until archived'
          }
          color="amber"
          icon={<CalendarClock className="h-5 w-5" />}
        />
      </div>

      <div className="flex gap-2 overflow-x-auto rounded-2xl border border-white/50 bg-white/50 p-2 backdrop-blur-md dark:border-white/10 dark:bg-white/5">
        <TabButton
          active={tab === 'overview'}
          label="Overview"
          icon={LayoutDashboard}
          onClick={() => setTab('overview')}
        />
        <TabButton
          active={tab === 'media'}
          label="Media & tours"
          icon={Video}
          onClick={() => setTab('media')}
        />
        <TabButton
          active={tab === 'leads'}
          label="Inquiries"
          icon={MessageSquare}
          onClick={() => setTab('leads')}
        />
        <TabButton
          active={tab === 'promote'}
          label="Share & promote"
          icon={Share2}
          onClick={() => setTab('promote')}
        />
      </div>

      {tab === 'overview' ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]">
          <Card>
            <CardHeader
              title="Advertisement"
              description="Marketing copy shown to prospects"
            />
            <CardBody className="space-y-5">
              {listing.description ? (
                <RichTextContent
                  html={listing.description}
                  className="prose prose-sm max-w-none text-slate-600 dark:prose-invert dark:text-slate-300"
                />
              ) : (
                <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700">
                  No description yet. Edit the listing to add marketing copy.
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Property
                  </p>
                  <Link
                    href={propertyHref({
                      id: listing.propertyId,
                      slug: listing.property.slug,
                    })}
                    className="mt-1 block font-medium text-brand-600 hover:underline"
                  >
                    {listing.property.name}
                  </Link>
                  {listing.property.propertyCode ? (
                    <p className="mt-1 text-xs text-slate-500">
                      {listing.property.propertyCode}
                    </p>
                  ) : null}
                </div>
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Estate
                  </p>
                  <p className="mt-1 font-medium text-slate-800 dark:text-slate-100">
                    {listing.property.estateName ?? 'Not linked to an estate'}
                  </p>
                </div>
              </div>
            </CardBody>
          </Card>

          <div className="space-y-5">
            <Card>
              <CardHeader title="Pricing" />
              <CardBody>
                <ListingPriceDetail
                  listingType={listing.listingType}
                  price={listing.price}
                  rentalPrice={listing.rentalPrice}
                  currency={listing.currency}
                />
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="Schedule" />
              <CardBody className="space-y-4">
                <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                  <p>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      Published:
                    </span>{' '}
                    {listing.publishedAt
                      ? new Date(listing.publishedAt).toLocaleString()
                      : 'Not published'}
                  </p>
                  <p>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      Expires:
                    </span>{' '}
                    {listing.expiresAt
                      ? new Date(listing.expiresAt).toLocaleString()
                      : 'No expiry'}
                  </p>
                </div>
                {expiryProgress != null ? (
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-slate-500">
                      <span>Campaign progress</span>
                      <span>{Math.round(expiryProgress)}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-brand-600 transition-all duration-700"
                        style={{ width: `${expiryProgress}%` }}
                      />
                    </div>
                  </div>
                ) : null}
              </CardBody>
            </Card>

            {listing.listingType === 'sale' ? (
              <Card>
                <CardHeader
                  title={
                    <span className="flex items-center gap-2">
                      <UserCircle className="h-4 w-4 text-brand-600" />
                      Assigned agent
                    </span>
                  }
                />
                <CardBody className="space-y-3">
                  {metadata.assignedAgent?.name ? (
                    <div className="flex items-center gap-3 rounded-xl bg-brand-50/80 p-4 dark:bg-brand-950/30">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-lg font-bold text-white">
                        {metadata.assignedAgent.name
                          .split(' ')
                          .map((part) => part[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {metadata.assignedAgent.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {metadata.assignedAgent.title ?? 'Sales Agent'}
                        </p>
                        {metadata.assignedAgent.phone ? (
                          <p className="mt-1 flex items-center gap-1 text-sm text-brand-600">
                            <Phone className="h-3.5 w-3.5" />
                            {metadata.assignedAgent.phone}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">
                      No agent assigned yet.
                    </p>
                  )}
                  <div className="grid gap-3">
                    <Input
                      placeholder="Agent name"
                      value={agentDraft.name}
                      onChange={(event) =>
                        setAgentDraft((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                    />
                    <Input
                      placeholder="Phone"
                      value={agentDraft.phone ?? ''}
                      onChange={(event) =>
                        setAgentDraft((current) => ({
                          ...current,
                          phone: event.target.value,
                        }))
                      }
                    />
                    <Input
                      placeholder="Email"
                      value={agentDraft.email ?? ''}
                      onChange={(event) =>
                        setAgentDraft((current) => ({
                          ...current,
                          email: event.target.value,
                        }))
                      }
                    />
                    <Button
                      type="button"
                      size="sm"
                      loading={updateListing.isPending}
                      disabled={!agentDraft.name.trim() || busy}
                      onClick={() =>
                        saveMetadata(
                          {
                            assignedAgent: {
                              name: agentDraft.name.trim(),
                              phone: agentDraft.phone?.trim() || undefined,
                              email: agentDraft.email?.trim() || undefined,
                              title: agentDraft.title,
                            },
                          },
                          'Agent saved',
                        )
                      }
                    >
                      Save agent
                    </Button>
                  </div>
                </CardBody>
              </Card>
            ) : null}
          </div>
        </div>
      ) : null}

      {tab === 'media' ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Virtual tour"
              description="Matterport, YouTube walkthrough, or 360° link"
            />
            <CardBody className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="https://my.matterport.com/show/..."
                  value={virtualTourDraft}
                  onChange={(event) => setVirtualTourDraft(event.target.value)}
                />
                <Button
                  type="button"
                  disabled={busy}
                  loading={updateListing.isPending}
                  onClick={() =>
                    saveMetadata(
                      { virtualTourUrl: virtualTourDraft.trim() || undefined },
                      'Virtual tour saved',
                    )
                  }
                >
                  Save
                </Button>
              </div>
              {tourEmbed ? (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black dark:border-slate-700">
                  <iframe
                    src={tourEmbed}
                    title="Virtual tour"
                    className="aspect-video w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 px-6 py-12 text-center dark:border-slate-700">
                  <LayoutDashboard className="mb-3 h-10 w-10 text-slate-300" />
                  <p className="text-sm text-slate-500">
                    Add a tour link to embed a walkthrough preview.
                  </p>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Inspection slots"
              description="Let prospects request a viewing time"
            />
            <CardBody className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Label</Label>
                  <Input
                    value={slotLabel}
                    onChange={(event) => setSlotLabel(event.target.value)}
                  />
                </div>
                <div>
                  <Label>Date</Label>
                  <DatePicker
                    value={slotDate}
                    onChange={setSlotDate}
                    min={new Date().toISOString().slice(0, 10)}
                  />
                </div>
                <div>
                  <Label>Time</Label>
                  <Input
                    type="time"
                    value={slotTime}
                    onChange={(event) => setSlotTime(event.target.value)}
                  />
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!slotLabel.trim() || !slotDate || busy}
                onClick={() => {
                  const startsAt = new Date(`${slotDate}T${slotTime}:00`);
                  const nextSlot = createInspectionSlot(
                    slotLabel.trim(),
                    startsAt.toISOString(),
                  );
                  saveMetadata(
                    {
                      inspectionSlots: [
                        ...(metadata.inspectionSlots ?? []),
                        nextSlot,
                      ],
                    },
                    'Inspection slot added',
                  );
                  setSlotDate('');
                }}
              >
                Add slot
              </Button>

              <div className="space-y-2">
                {(metadata.inspectionSlots ?? []).length === 0 ? (
                  <p className="text-sm text-slate-500">No slots scheduled.</p>
                ) : (
                  metadata.inspectionSlots?.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                    >
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-100">
                          {slot.label}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatInspectionSlot(
                            slot.startsAt,
                            slot.durationMinutes,
                          )}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => requestInspectionSlot(slot)}
                        >
                          Preview request
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            saveMetadata(
                              {
                                inspectionSlots:
                                  metadata.inspectionSlots?.filter(
                                    (item) => item.id !== slot.id,
                                  ),
                              },
                              'Slot removed',
                            )
                          }
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardBody>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader
              title="Listing videos"
              description="YouTube, Vimeo, or direct MP4 links"
            />
            <CardBody className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Input
                  className="min-w-[200px] flex-1"
                  placeholder="Video URL"
                  value={videoUrlDraft}
                  onChange={(event) => setVideoUrlDraft(event.target.value)}
                />
                <Input
                  className="min-w-[160px]"
                  placeholder="Title (optional)"
                  value={videoTitleDraft}
                  onChange={(event) => setVideoTitleDraft(event.target.value)}
                />
                <Button
                  type="button"
                  disabled={!videoUrlDraft.trim() || busy}
                  onClick={() => {
                    const video = createListingVideo(
                      videoUrlDraft.trim(),
                      videoTitleDraft.trim() || undefined,
                    );
                    saveMetadata(
                      {
                        videos: [...(metadata.videos ?? []), video],
                      },
                      'Video added',
                    );
                    setVideoUrlDraft('');
                    setVideoTitleDraft('');
                  }}
                >
                  <PlayCircle className="h-4 w-4" />
                  Add video
                </Button>
              </div>

              {(metadata.videos ?? []).length === 0 ? (
                <p className="text-sm text-slate-500">No videos added yet.</p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {metadata.videos?.map((video) => {
                    const embed = getVideoEmbedUrl(video.url);
                    return (
                      <div
                        key={video.id}
                        className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700"
                      >
                        {embed ? (
                          /\.(mp4|webm|ogg)(\?|$)/i.test(video.url) ? (
                            <video
                              src={video.url}
                              controls
                              className="aspect-video w-full bg-black"
                            />
                          ) : (
                            <iframe
                              src={embed}
                              title={video.title ?? 'Listing video'}
                              className="aspect-video w-full"
                              allowFullScreen
                            />
                          )
                        ) : (
                          <a
                            href={video.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex aspect-video items-center justify-center bg-slate-100 text-brand-600 dark:bg-slate-800"
                          >
                            <ExternalLink className="mr-2 h-4 w-4" />
                            Open video
                          </a>
                        )}
                        <div className="flex items-center justify-between gap-2 p-3">
                          <p className="truncate text-sm font-medium">
                            {video.title ?? 'Listing video'}
                          </p>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              saveMetadata(
                                {
                                  videos: metadata.videos?.filter(
                                    (item) => item.id !== video.id,
                                  ),
                                },
                                'Video removed',
                              )
                            }
                          >
                            Remove
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardBody>
          </Card>

          {listing.property.images.length > 0 ? (
            <Card className="lg:col-span-2">
              <CardHeader
                title={`Property gallery (${listing.property.images.length})`}
              />
              <CardBody>
                <PropertyImageCarousel images={listing.property.images} />
              </CardBody>
            </Card>
          ) : null}
        </div>
      ) : null}

      {tab === 'leads' ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(320px,1fr)]">
          <Card>
            <CardHeader
              title="Public inquiry form"
              description="Submissions create CRM leads automatically"
            />
            <CardBody className="space-y-4">
              {listing.status !== 'published' ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Publish this listing to accept live inquiries. You can still
                  preview the form below.
                </div>
              ) : null}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="inquiry-name">Full name</Label>
                  <Input
                    id="inquiry-name"
                    value={inquiryName}
                    onChange={(event) => setInquiryName(event.target.value)}
                    placeholder="Ada Okonkwo"
                  />
                </div>
                <div>
                  <Label htmlFor="inquiry-email">Email</Label>
                  <Input
                    id="inquiry-email"
                    type="email"
                    value={inquiryEmail}
                    onChange={(event) => setInquiryEmail(event.target.value)}
                    placeholder="ada@example.com"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="inquiry-phone">Phone</Label>
                  <Input
                    id="inquiry-phone"
                    value={inquiryPhone}
                    onChange={(event) => setInquiryPhone(event.target.value)}
                    placeholder="+234 ..."
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="inquiry-message">Message</Label>
                  <textarea
                    id="inquiry-message"
                    rows={4}
                    value={inquiryMessage}
                    onChange={(event) => setInquiryMessage(event.target.value)}
                    placeholder="I'm interested in this property..."
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
                  />
                </div>
              </div>
              {selectedSlotId ? (
                <p className="text-xs text-brand-600">
                  Inspection slot selected — it will be included in the inquiry.
                </p>
              ) : null}
              <Button
                type="button"
                loading={submitInquiry.isPending}
                disabled={!inquiryName.trim() || busy}
                onClick={handleInquirySubmit}
              >
                <MessageSquare className="h-4 w-4" />
                Send inquiry
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Inspection requests" />
            <CardBody className="space-y-3">
              {(metadata.inspectionSlots ?? []).length === 0 ? (
                <p className="text-sm text-slate-500">
                  Add inspection slots under Media & tours to let prospects pick
                  a time.
                </p>
              ) : (
                metadata.inspectionSlots?.map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => requestInspectionSlot(slot)}
                    className={cn(
                      'w-full rounded-xl border p-4 text-left transition hover:border-brand-300 hover:bg-brand-50/50 dark:hover:bg-brand-950/20',
                      selectedSlotId === slot.id
                        ? 'border-brand-400 bg-brand-50 dark:bg-brand-950/30'
                        : 'border-slate-200 dark:border-slate-700',
                    )}
                  >
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {slot.label}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatInspectionSlot(
                        slot.startsAt,
                        slot.durationMinutes,
                      )}
                    </p>
                  </button>
                ))
              )}
            </CardBody>
          </Card>
        </div>
      ) : null}

      {tab === 'promote' ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Share listing"
              description="Public link — no login required for prospects"
            />
            <CardBody className="space-y-4">
              <div className="rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3 text-sm text-brand-800 dark:border-brand-900/40 dark:bg-brand-950/30 dark:text-brand-200">
                Share the public URL below. The dashboard link requires staff
                login.
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <Link2 className="h-4 w-4 shrink-0 text-slate-400" />
                <p className="min-w-0 flex-1 truncate text-sm text-slate-600 dark:text-slate-300">
                  {shareUrl}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={copyShareLink}
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <ShareButton
                  label="WhatsApp"
                  className="bg-[#25D366]"
                  onClick={() => openShare('whatsapp')}
                />
                <ShareButton
                  label="X / Twitter"
                  className="bg-slate-900"
                  onClick={() => openShare('twitter')}
                />
                <ShareButton
                  label="Facebook"
                  className="bg-[#1877F2]"
                  onClick={() => openShare('facebook')}
                />
                <ShareButton
                  label="Email"
                  className="bg-brand-600"
                  onClick={() => openShare('email')}
                />
              </div>
              {typeof navigator !== 'undefined' && 'share' in navigator ? (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={async () => {
                    try {
                      await navigator.share({
                        title: listing.title,
                        text: shareText,
                        url: shareUrl,
                      });
                    } catch {
                      // user cancelled
                    }
                  }}
                >
                  <Share2 className="h-4 w-4" />
                  Share via device
                </Button>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Promotion tips" />
            <CardBody className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
              <p className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                Feature this listing to pin it at the top of your catalog.
              </p>
              <p className="flex items-start gap-2">
                <Video className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                Add a walkthrough video under Media & tours to boost engagement.
              </p>
              <p className="flex items-start gap-2">
                <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                Schedule open-house slots so inquiries include a preferred time.
              </p>
              <p className="flex items-start gap-2">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
                Every inquiry creates a CRM lead and contact linked to this
                listing.
              </p>
              <Link
                href="/dashboard/crm/leads"
                className="inline-flex text-sm font-medium text-brand-600 hover:underline"
              >
                View leads in CRM →
              </Link>
            </CardBody>
          </Card>
        </div>
      ) : null}

      <Dialog
        open={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        title="Property gallery"
        size="xl"
      >
        <PropertyImageCarousel images={listing.property.images} />
      </Dialog>

      {actionError ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {actionError}
        </div>
      ) : null}
    </div>
  );
}
