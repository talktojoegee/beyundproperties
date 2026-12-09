'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { getListing, listings } from './catalog';
import { ListingCard } from './listing-card';
import { useSavedHomes } from './saved-homes';
import { SiteFrame } from './site-frame';
import { PageIntro } from './ui';

export function SavedPage() {
  const saved = useSavedHomes((state) => state.saved);
  const hydrate = useSavedHomes((state) => state.hydrate);
  useEffect(() => {
    hydrate();
  }, [hydrate]);
  const homes = saved
    .map((slug) => getListing(slug))
    .filter((listing): listing is (typeof listings)[number] => listing != null);

  return (
    <SiteFrame>
      <PageIntro
        kicker="Saved"
        title="Homes you kept in this browser."
        lede="They stay on this device until you remove them. Nothing is sent until you enquire."
      />
      <div className="mx-auto max-w-6xl px-5 pb-16 md:px-8">
        {homes.length === 0 ? (
          <p className="text-muted">
            Nothing saved yet.{' '}
            <Link href="/homes" className="font-semibold text-orange-deep">
              Open the book
            </Link>
            .
          </p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {homes.map((listing) => (
              <ListingCard key={listing.slug} listing={listing} />
            ))}
          </div>
        )}
      </div>
    </SiteFrame>
  );
}
