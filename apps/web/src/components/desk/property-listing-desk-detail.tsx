'use client';

import { ApiError } from '@saas/api-client';
import type {
  PublicPropertyListingCardDto,
  PublicPropertyListingDto,
} from '@saas/types';
import { cn, CurrencyDisplay } from '@saas/ui';
import {
  Bath,
  BedDouble,
  Heart,
  MapPin,
  Ruler,
  Share2,
  Star,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getListingPriceDisplay,
  getListingTypeLabel,
} from '../../lib/property-listing-utils';
import {
  formatInspectionSlot,
  parseListingMetadata,
} from '../../lib/property-listing-metadata';
import { listingGalleryPhotos } from '../../lib/listing-cover-image';
import { publicApiRequest } from '../../lib/public-api';
import {
  amenityIcon,
  listingPropertyFeatures,
} from '../../lib/listing-detail-labels';
import { TurnstileWidget } from '../marketing/turnstile-widget';
import { PublicPropertyListingCard } from './public-property-listing-card';
import { useSavedHomes } from './saved-homes';
import { SiteFrame } from './site-frame';
import { buttonClass, controlClass } from './ui';

type InquiryConfig = {
  turnstileSiteKey: string | null;
  captchaRequired: boolean;
};

function plainDescription(html: string | null | undefined) {
  if (!html) return null;
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function PropertyListingDeskDetail({
  listing,
  similar,
}: {
  listing: PublicPropertyListingDto;
  similar: PublicPropertyListingCardDto[];
}) {
  const viewRecorded = useRef(false);
  const formStartedAt = useRef(Date.now());
  const [heroIndex, setHeroIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [inquiryConfig, setInquiryConfig] = useState<InquiryConfig | null>(
    null,
  );
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [honeypot, setHoneypot] = useState('');
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryMessage, setInquiryMessage] = useState('');

  const saved = useSavedHomes((state) => state.saved);
  const toggleSaved = useSavedHomes((state) => state.toggleSaved);
  const hydrateSaved = useSavedHomes((state) => state.hydrate);
  const isSaved = saved.includes(listing.slug);

  const metadata = useMemo(
    () => parseListingMetadata(listing.metadata),
    [listing.metadata],
  );

  const photos = listingGalleryPhotos(
    listing.slug,
    listing.property.images.map((image) => image.url),
  );
  const hero = photos[heroIndex] ?? photos[0];
  const thumbs = photos.slice(0, 5);
  const location = [listing.property.city, listing.property.state]
    .filter(Boolean)
    .join(', ');
  const priceDisplay = getListingPriceDisplay(listing);
  const description = plainDescription(listing.description);
  const propertyFeatures = listingPropertyFeatures(listing);
  const amenities = listing.property.amenities ?? [];
  const captchaRequired = inquiryConfig?.captchaRequired === true;
  const agentName =
    metadata.assignedAgent?.name ?? listing.tenantName ?? 'Property team';
  const agentEmail = metadata.assignedAgent?.email;
  const mapsQuery = encodeURIComponent(location || listing.title);

  useEffect(() => {
    hydrateSaved();
  }, [hydrateSaved]);

  useEffect(() => {
    void publicApiRequest<InquiryConfig>(
      '/public/property-listings/inquiry-config',
    )
      .then(setInquiryConfig)
      .catch(() =>
        setInquiryConfig({ turnstileSiteKey: null, captchaRequired: false }),
      );
  }, []);

  useEffect(() => {
    if (viewRecorded.current) return;
    viewRecorded.current = true;
    void publicApiRequest(`/public/property-listings/${listing.slug}/view`, {
      method: 'POST',
    }).catch(() => undefined);
  }, [listing.slug]);

  async function submitInquiry(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);

    if (captchaRequired && !turnstileToken) {
      setFormError('Complete the security check before sending.');
      return;
    }

    setSubmitting(true);
    try {
      await publicApiRequest(
        `/public/property-listings/${listing.slug}/inquiries`,
        {
          method: 'POST',
          body: JSON.stringify({
            name: inquiryName.trim(),
            email: inquiryEmail.trim() || undefined,
            phone: inquiryPhone.trim() || undefined,
            message: inquiryMessage.trim() || undefined,
            website: honeypot,
            startedAt: formStartedAt.current,
            turnstileToken: turnstileToken ?? undefined,
          }),
        },
      );
      setSent(true);
      setHoneypot('');
      setTurnstileToken(null);
      setTurnstileResetKey((value) => value + 1);
      setInquiryName('');
      setInquiryEmail('');
      setInquiryPhone('');
      setInquiryMessage('');
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : 'Could not send your message.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SiteFrame>
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-6 md:px-8 md:pt-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)]">
          <div className="min-w-0 space-y-8">
            <div className="grid gap-3 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              <div className="relative overflow-hidden rounded-[1.75rem] bg-night">
                <img
                  src={hero}
                  alt=""
                  className="aspect-[4/3] w-full object-cover md:aspect-auto md:min-h-[22rem]"
                />
                <div className="absolute right-3 top-3 flex gap-2">
                  <button
                    type="button"
                    aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
                    onClick={() => toggleSaved(listing.slug)}
                    className="grid size-11 place-items-center rounded-full bg-paper/90 text-ink shadow-soft"
                  >
                    <Heart
                      className={cn(
                        'size-5',
                        isSaved && 'fill-orange text-orange',
                      )}
                    />
                  </button>
                  <button
                    type="button"
                    aria-label="Share listing"
                    className="grid size-11 place-items-center rounded-full bg-paper/90 text-ink shadow-soft"
                    onClick={() => {
                      const url = window.location.href;
                      if (navigator.share) {
                        void navigator.share({ title: listing.title, url });
                      } else {
                        void navigator.clipboard.writeText(url);
                      }
                    }}
                  >
                    <Share2 className="size-5" />
                  </button>
                </div>
                <span className="absolute left-4 top-4 rounded-full bg-orange px-3 py-1 text-xs font-semibold text-white">
                  {getListingTypeLabel(listing.listingType)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {thumbs.map((src, index) => (
                  <button
                    key={`${src}-${index}`}
                    type="button"
                    onClick={() => setHeroIndex(index)}
                    className={cn(
                      'relative overflow-hidden rounded-2xl ring-2 ring-transparent',
                      heroIndex === index && 'ring-orange',
                    )}
                  >
                    <img
                      src={src}
                      alt=""
                      className="aspect-square w-full object-cover"
                    />
                    {index === thumbs.length - 1 &&
                    photos.length > thumbs.length ? (
                      <span className="absolute inset-0 grid place-items-center bg-ink/45 text-lg font-semibold text-white">
                        +{photos.length - thumbs.length}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-orange">
                  {listing.tenantName}
                </p>
                <h1 className="mt-1 font-serif text-4xl leading-tight text-ink md:text-5xl">
                  {listing.title}
                </h1>
                {listing.headline ? (
                  <p className="mt-2 text-muted">{listing.headline}</p>
                ) : null}
                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-ink-soft">
                  {location ? (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-4 text-orange" />
                      {location}
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1 text-ink">
                    <Star className="size-4 fill-gold text-gold" />
                    5.0
                  </span>
                </div>
                <ListingFacts listing={listing} />
              </div>
              <div className="text-right">
                {priceDisplay.amount ? (
                  <>
                    <CurrencyDisplay
                      amount={priceDisplay.amount}
                      currency={listing.currency}
                      className="font-serif text-3xl font-semibold text-ink"
                    />
                    {priceDisplay.period ? (
                      <p className="text-sm text-muted">
                        {priceDisplay.period}
                      </p>
                    ) : null}
                  </>
                ) : (
                  <p className="text-sm text-muted">
                    {priceDisplay.emptyLabel}
                  </p>
                )}
              </div>
            </div>

            <section>
              <h2 className="font-serif text-2xl text-ink">
                Property description
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-soft md:text-base">
                {description ??
                  'Contact the listing team for a full brief on this home — layout, finishes, and move-in terms.'}
              </p>
            </section>

            {propertyFeatures.length > 0 ? (
              <section>
                <h2 className="font-serif text-2xl text-ink">Features</h2>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {propertyFeatures.map((feature) => {
                    const Icon = feature.icon;
                    return (
                      <li
                        key={feature.label}
                        className="flex items-center gap-2 rounded-2xl bg-paper px-4 py-3 text-sm font-medium text-ink ring-1 ring-line"
                      >
                        <Icon className="size-4 shrink-0 text-orange" />
                        {feature.label}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}

            {amenities.length > 0 ? (
              <section>
                <h2 className="font-serif text-2xl text-ink">Amenities</h2>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {amenities.map((amenity) => {
                    const Icon = amenityIcon(amenity);
                    return (
                      <li
                        key={amenity}
                        className="flex items-center gap-2 rounded-2xl bg-paper px-4 py-3 text-sm font-medium text-ink ring-1 ring-line"
                      >
                        <Icon className="size-4 shrink-0 text-orange" />
                        {amenity}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}

            <section className="overflow-hidden rounded-[1.75rem] ring-1 ring-line">
              <div className="border-b border-line bg-cream-deep px-5 py-4">
                <h2 className="font-serif text-xl text-ink">House address</h2>
                <p className="mt-1 text-sm text-muted">
                  {location || 'Address on request'}
                </p>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block bg-cream px-5 py-10 text-center text-sm font-semibold text-orange hover:underline"
              >
                Open in Google Maps
              </a>
            </section>
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <div className="desk-card rounded-[1.75rem] p-5">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                Meet your agent
              </p>
              <p className="mt-2 font-serif text-2xl text-ink">{agentName}</p>
              {agentEmail ? (
                <a
                  href={`mailto:${agentEmail}`}
                  className="mt-1 block text-sm text-orange"
                >
                  {agentEmail}
                </a>
              ) : null}
              {(metadata.inspectionSlots ?? []).length > 0 ? (
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-semibold text-muted">
                    Schedule a tour
                  </p>
                  {metadata.inspectionSlots?.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      className="w-full rounded-2xl border border-line px-3 py-2 text-left text-sm hover:border-orange/40"
                      onClick={() =>
                        setInquiryMessage(
                          `I would like to tour: ${slot.label} (${formatInspectionSlot(slot.startsAt, slot.durationMinutes)}).`,
                        )
                      }
                    >
                      <span className="font-medium text-ink">{slot.label}</span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {formatInspectionSlot(
                          slot.startsAt,
                          slot.durationMinutes,
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <Link
                  href="#inquiry"
                  className={buttonClass('line', 'mt-4 w-full')}
                >
                  Schedule a tour
                </Link>
              )}
              <a
                href={agentEmail ? `mailto:${agentEmail}` : '#inquiry'}
                className={buttonClass('primary', 'mt-3 w-full')}
              >
                Contact agent
              </a>
            </div>

            <div id="inquiry" className="desk-card rounded-[1.75rem] p-5">
              <h2 className="font-serif text-xl text-ink">Send a message</h2>
              <p className="mt-1 text-sm text-muted">
                Your enquiry goes to {listing.tenantName ?? 'the property team'}
                .
              </p>
              {sent ? (
                <p className="mt-4 rounded-2xl bg-orange-soft px-4 py-3 text-sm text-orange-deep">
                  Message sent — the team will reply shortly.
                </p>
              ) : (
                <form
                  onSubmit={submitInquiry}
                  className="relative mt-4 space-y-3"
                >
                  {formError ? (
                    <p className="rounded-2xl bg-orange-soft px-3 py-2 text-sm text-orange-deep">
                      {formError}
                    </p>
                  ) : null}
                  <label className="sr-only" aria-hidden>
                    Leave blank
                    <input
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(event) => setHoneypot(event.target.value)}
                      className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
                    />
                  </label>
                  <input
                    required
                    placeholder="Full name"
                    value={inquiryName}
                    onChange={(event) => setInquiryName(event.target.value)}
                    className={controlClass}
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    value={inquiryEmail}
                    onChange={(event) => setInquiryEmail(event.target.value)}
                    className={controlClass}
                  />
                  <input
                    placeholder="Phone number"
                    value={inquiryPhone}
                    onChange={(event) => setInquiryPhone(event.target.value)}
                    className={controlClass}
                  />
                  <textarea
                    rows={4}
                    placeholder="How can an agent help?"
                    value={inquiryMessage}
                    onChange={(event) => setInquiryMessage(event.target.value)}
                    className={cn(controlClass, 'h-auto rounded-3xl py-3')}
                  />
                  {inquiryConfig?.turnstileSiteKey ? (
                    <TurnstileWidget
                      siteKey={inquiryConfig.turnstileSiteKey}
                      onToken={setTurnstileToken}
                      resetKey={turnstileResetKey}
                    />
                  ) : null}
                  <button
                    type="submit"
                    disabled={
                      submitting || (captchaRequired && !turnstileToken)
                    }
                    className={buttonClass('night', 'w-full')}
                  >
                    {submitting ? 'Sending…' : 'Send message'}
                  </button>
                </form>
              )}
            </div>
          </aside>
        </div>

        {similar.length > 0 ? (
          <section className="mt-16 border-t border-line pt-12">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-serif text-3xl text-ink">
                Explore similar homes
              </h2>
              <Link
                href="/listings"
                className="text-sm font-semibold text-orange"
              >
                View all
              </Link>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((item) => (
                <PublicPropertyListingCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </SiteFrame>
  );
}

function ListingFacts({ listing }: { listing: PublicPropertyListingDto }) {
  const facts = [
    listing.property.bedrooms != null
      ? { icon: BedDouble, label: `${listing.property.bedrooms} beds` }
      : null,
    listing.property.bathrooms
      ? { icon: Bath, label: `${listing.property.bathrooms} baths` }
      : null,
    listing.property.areaSqft
      ? { icon: Ruler, label: `${listing.property.areaSqft} sq ft` }
      : null,
  ].filter(Boolean) as { icon: typeof BedDouble; label: string }[];

  if (facts.length === 0) return null;

  return (
    <div className="mt-4 flex flex-wrap gap-3">
      {facts.map((fact) => {
        const Icon = fact.icon;
        return (
          <span
            key={fact.label}
            className="inline-flex items-center gap-1.5 rounded-full bg-cream-deep px-3 py-1 text-sm text-ink-soft"
          >
            <Icon className="size-4" />
            {fact.label}
          </span>
        );
      })}
    </div>
  );
}
