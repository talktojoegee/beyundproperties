'use client';

import { ApiError } from '@saas/api-client';
import type { PublicPropertyListingDto } from '@saas/types';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  RichTextContent,
  cn,
  showAlert,
} from '@saas/ui';
import {
  Bath,
  BedDouble,
  Building2,
  CalendarClock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Ruler,
  Sparkles,
  UserCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PropertyImageCarousel } from './property-image-carousel';
import { ListingPriceDetail } from './listing-price-display';
import { publicApiRequest } from '../../lib/public-api';
import {
  formatInspectionSlot,
  getVideoEmbedUrl,
  parseListingMetadata,
} from '../../lib/property-listing-metadata';
import { getListingTypeLabel } from '../../lib/property-listing-utils';

export function PropertyListingPublicView({
  listingId,
}: {
  listingId: string;
}) {
  const [listing, setListing] = useState<PublicPropertyListingDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const viewRecorded = useRef(false);

  const [inquiryName, setInquiryName] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);

  const metadata = useMemo(
    () => parseListingMetadata(listing?.metadata),
    [listing?.metadata],
  );

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await publicApiRequest<PublicPropertyListingDto>(
          `/public/property-listings/${listingId}`,
        );
        if (!cancelled) {
          setListing(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'This listing is unavailable.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [listingId]);

  useEffect(() => {
    if (!listing || viewRecorded.current) {
      return;
    }
    viewRecorded.current = true;
    void publicApiRequest(`/public/property-listings/${listingId}/view`, {
      method: 'POST',
    }).catch(() => undefined);
  }, [listing, listingId]);

  async function handleInquirySubmit() {
    if (!listing) {
      return;
    }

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

    setSubmitting(true);
    try {
      await publicApiRequest(
        `/public/property-listings/${listingId}/inquiries`,
        {
          method: 'POST',
          body: JSON.stringify({
            name: inquiryName.trim(),
            email: inquiryEmail.trim() || undefined,
            phone: inquiryPhone.trim() || undefined,
            message: message || undefined,
          }),
        },
      );
      showAlert({
        type: 'success',
        title: 'Inquiry sent',
        message: 'We will get back to you shortly.',
      });
      setInquiryName('');
      setInquiryEmail('');
      setInquiryPhone('');
      setInquiryMessage('');
      setSelectedSlotId(null);
    } catch (err) {
      showAlert({
        type: 'error',
        title: 'Could not send inquiry',
        message: err instanceof ApiError ? err.message : 'Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
        <Card className="max-w-md text-center">
          <CardBody className="space-y-3 py-10">
            <Building2 className="mx-auto h-10 w-10 text-slate-300" />
            <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Listing unavailable
            </h1>
            <p className="text-sm text-slate-500">
              {error ??
                'This property listing may have expired or been removed.'}
            </p>
          </CardBody>
        </Card>
      </div>
    );
  }

  const location = [listing.property.city, listing.property.state]
    .filter(Boolean)
    .join(', ');
  const tourEmbed = metadata.virtualTourUrl
    ? (getVideoEmbedUrl(metadata.virtualTourUrl) ?? metadata.virtualTourUrl)
    : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 via-slate-50 to-white dark:from-slate-950 dark:via-slate-950 dark:to-slate-900">
      <header className="border-b border-white/40 bg-white/70 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              {listing.tenantName ?? 'Property Listing'}
            </p>
            <p className="text-sm text-slate-500">
              Browse available properties
            </p>
          </div>
          <Badge tone="brand">{getListingTypeLabel(listing.listingType)}</Badge>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        <section className="overflow-hidden rounded-3xl border border-white/50 bg-slate-900 shadow-2xl">
          {listing.property.images.length > 0 ? (
            <PropertyImageCarousel
              images={listing.property.images}
              name={listing.tenantName}
            />
          ) : (
            <div className="flex aspect-[16/9] items-center justify-center text-slate-400">
              No photos available
            </div>
          )}
        </section>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]">
          <div className="space-y-5">
            <div>
              {listing.listingCode ? (
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  {listing.listingCode}
                </p>
              ) : null}
              <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-slate-100">
                {listing.title}
              </h1>
              {listing.headline ? (
                <p className="mt-2 text-lg text-slate-600 dark:text-slate-300">
                  {listing.headline}
                </p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2">
                {listing.isFeatured ? (
                  <Badge tone="amber">
                    <Sparkles className="mr-1 h-3 w-3" />
                    Featured
                  </Badge>
                ) : null}
                {listing.property.bedrooms != null ? (
                  <Badge tone="gray">
                    <BedDouble className="mr-1 h-3 w-3" />
                    {listing.property.bedrooms} beds
                  </Badge>
                ) : null}
                {listing.property.bathrooms ? (
                  <Badge tone="gray">
                    <Bath className="mr-1 h-3 w-3" />
                    {listing.property.bathrooms} baths
                  </Badge>
                ) : null}
                {listing.property.areaSqft ? (
                  <Badge tone="gray">
                    <Ruler className="mr-1 h-3 w-3" />
                    {listing.property.areaSqft} sqft
                  </Badge>
                ) : null}
              </div>
              {location ? (
                <p className="mt-3 flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <MapPin className="h-4 w-4 text-brand-600" />
                  {location}
                  {listing.property.estateName
                    ? ` · ${listing.property.estateName}`
                    : ''}
                </p>
              ) : null}
            </div>

            <Card>
              <CardHeader title="About this property" />
              <CardBody>
                {listing.description ? (
                  <RichTextContent
                    html={listing.description}
                    className="prose prose-sm max-w-none text-slate-600 dark:prose-invert dark:text-slate-300"
                  />
                ) : (
                  <p className="text-sm text-slate-500">
                    Contact us for more details about this property.
                  </p>
                )}
              </CardBody>
            </Card>

            {tourEmbed ? (
              <Card>
                <CardHeader title="Virtual tour" />
                <CardBody className="overflow-hidden rounded-2xl p-0">
                  <iframe
                    src={tourEmbed}
                    title="Virtual tour"
                    className="aspect-video w-full"
                    allowFullScreen
                  />
                </CardBody>
              </Card>
            ) : null}

            {(metadata.videos ?? []).length > 0 ? (
              <Card>
                <CardHeader title="Videos" />
                <CardBody className="grid gap-4 md:grid-cols-2">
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
                              title={video.title ?? 'Property video'}
                              className="aspect-video w-full"
                              allowFullScreen
                            />
                          )
                        ) : null}
                        {video.title ? (
                          <p className="p-3 text-sm font-medium">
                            {video.title}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </CardBody>
              </Card>
            ) : null}
          </div>

          <div className="space-y-5 lg:sticky lg:top-6 lg:self-start">
            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-slate-900/60">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Asking price
                </p>
                <div className="mt-2">
                  <ListingPriceDetail
                    listingType={listing.listingType}
                    price={listing.price}
                    rentalPrice={listing.rentalPrice}
                    currency={listing.currency}
                  />
                </div>
              </div>
              <CardBody className="space-y-4">
                {metadata.assignedAgent?.name ? (
                  <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                    <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase text-slate-400">
                      <UserCircle className="h-4 w-4" />
                      Your agent
                    </p>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {metadata.assignedAgent.name}
                    </p>
                    {metadata.assignedAgent.phone ? (
                      <a
                        href={`tel:${metadata.assignedAgent.phone}`}
                        className="mt-2 flex items-center gap-2 text-sm text-brand-600 hover:underline"
                      >
                        <Phone className="h-4 w-4" />
                        {metadata.assignedAgent.phone}
                      </a>
                    ) : null}
                    {metadata.assignedAgent.email ? (
                      <a
                        href={`mailto:${metadata.assignedAgent.email}`}
                        className="mt-1 flex items-center gap-2 text-sm text-brand-600 hover:underline"
                      >
                        <Mail className="h-4 w-4" />
                        {metadata.assignedAgent.email}
                      </a>
                    ) : null}
                  </div>
                ) : null}

                {(metadata.inspectionSlots ?? []).length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase text-slate-400">
                      Book an inspection
                    </p>
                    {metadata.inspectionSlots?.map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => {
                          setSelectedSlotId(slot.id);
                          setInquiryMessage(
                            `I would like to schedule an inspection for "${slot.label}".`,
                          );
                        }}
                        className={cn(
                          'w-full rounded-xl border p-3 text-left transition hover:border-brand-300',
                          selectedSlotId === slot.id
                            ? 'border-brand-400 bg-brand-50 dark:bg-brand-950/30'
                            : 'border-slate-200 dark:border-slate-700',
                        )}
                      >
                        <p className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100">
                          <CalendarClock className="h-4 w-4 text-brand-600" />
                          {slot.label}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatInspectionSlot(
                            slot.startsAt,
                            slot.durationMinutes,
                          )}
                        </p>
                      </button>
                    ))}
                  </div>
                ) : null}

                <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Send an inquiry
                  </p>
                  <input
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
                    placeholder="Full name"
                    value={inquiryName}
                    onChange={(event) => setInquiryName(event.target.value)}
                  />
                  <input
                    type="email"
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
                    placeholder="Email"
                    value={inquiryEmail}
                    onChange={(event) => setInquiryEmail(event.target.value)}
                  />
                  <input
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
                    placeholder="Phone"
                    value={inquiryPhone}
                    onChange={(event) => setInquiryPhone(event.target.value)}
                  />
                  <textarea
                    rows={3}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
                    placeholder="Your message"
                    value={inquiryMessage}
                    onChange={(event) => setInquiryMessage(event.target.value)}
                  />
                  <Button
                    type="button"
                    className="w-full"
                    loading={submitting}
                    disabled={!inquiryName.trim()}
                    onClick={handleInquirySubmit}
                  >
                    <MessageSquare className="h-4 w-4" />
                    Send inquiry
                  </Button>
                </div>
              </CardBody>
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400 dark:border-slate-800">
        Powered by {listing.tenantName ?? 'Workspace Engine'}
      </footer>
    </div>
  );
}
