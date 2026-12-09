import type { PaginatedDto, PublicPropertyListingCardDto } from '@saas/types';
import Link from 'next/link';
import { listingsBrowseHref } from '../../lib/listings-public-url';
import { PublicPropertyListingCard } from './public-property-listing-card';
import { SiteFrame } from './site-frame';
import { PageIntro, buttonClass, controlClass } from './ui';

type ListingTypeFilter = 'all' | 'sale' | 'rent' | 'lease';

const TYPE_OPTIONS: { value: ListingTypeFilter; label: string }[] = [
  { value: 'all', label: 'All types' },
  { value: 'rent', label: 'For rent' },
  { value: 'lease', label: 'For lease' },
  { value: 'sale', label: 'For sale' },
];

export function PropertyListingsPublicPage({
  result,
  page,
  q,
  listingType,
}: {
  result: PaginatedDto<PublicPropertyListingCardDto>;
  page: number;
  q: string;
  listingType: ListingTypeFilter;
}) {
  const items = result.data;
  const meta = result.meta;

  return (
    <SiteFrame>
      <PageIntro
        kicker="Property listing"
        title="Homes published by property companies on Beyund."
        lede="Each listing comes from a company workspace. Enquire on the listing and your message goes straight to that team."
      />
      <div className="mx-auto max-w-6xl px-5 pb-16 md:px-8">
        <form
          action="/listings"
          method="get"
          className="grid gap-3 rounded-3xl bg-paper p-4 ring-1 ring-line md:grid-cols-4"
        >
          <label className="md:col-span-2">
            <span className="sr-only">Search</span>
            <input
              name="q"
              defaultValue={q}
              className={controlClass}
              placeholder="City, title, or company listing"
            />
          </label>
          <select
            name="type"
            defaultValue={listingType}
            className={controlClass}
            aria-label="Listing type"
          >
            {TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button type="submit" className={buttonClass('primary')}>
            Search listings
          </button>
        </form>

        <p className="mt-6 text-sm text-muted">
          {meta.total} published listing{meta.total === 1 ? '' : 's'}
        </p>

        {items.length === 0 ? (
          <div className="mt-8 rounded-3xl bg-paper px-6 py-12 text-center ring-1 ring-line">
            <p className="font-serif text-2xl text-ink">No listings match</p>
            <p className="mt-2 text-sm text-muted">
              Try another city or listing type, or list your own portfolio.
            </p>
            <Link
              href="/register"
              className={`${buttonClass('primary')} mt-6 inline-flex`}
            >
              List your properties
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((listing) => (
              <PublicPropertyListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}

        {meta.totalPages > 1 ? (
          <nav
            className="mt-10 flex flex-wrap items-center justify-center gap-2"
            aria-label="Listings pagination"
          >
            {page > 1 ? (
              <Link
                href={listingsBrowseHref({
                  page: page - 1,
                  q,
                  type: listingType,
                })}
                className={buttonClass('line', 'h-10 px-4')}
              >
                Previous
              </Link>
            ) : (
              <span
                className={buttonClass(
                  'line',
                  'h-10 cursor-not-allowed px-4 opacity-40',
                )}
              >
                Previous
              </span>
            )}
            <span className="px-3 text-sm text-muted">
              Page {meta.page} of {meta.totalPages}
            </span>
            {page < meta.totalPages ? (
              <Link
                href={listingsBrowseHref({
                  page: page + 1,
                  q,
                  type: listingType,
                })}
                className={buttonClass('line', 'h-10 px-4')}
              >
                Next
              </Link>
            ) : (
              <span
                className={buttonClass(
                  'line',
                  'h-10 cursor-not-allowed px-4 opacity-40',
                )}
              >
                Next
              </span>
            )}
          </nav>
        ) : null}
      </div>
    </SiteFrame>
  );
}
