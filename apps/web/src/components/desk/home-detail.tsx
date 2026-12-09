'use client';

import { Bath, BedDouble, Car, Ruler } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  getAgent,
  getListing,
  intentLabel,
  money,
  pretty,
  priceLabel,
  similarListings,
} from './catalog';
import { ListingCard } from './listing-card';
import { SiteFrame } from './site-frame';
import { buttonClass } from './ui';

export function HomeDetail({ slug }: { slug: string }) {
  const listing = getListing(slug);
  const [index, setIndex] = useState(0);
  const [sent, setSent] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');

  if (!listing) {
    return (
      <SiteFrame>
        <div className="mx-auto max-w-3xl px-5 py-20">
          <h1 className="font-serif text-4xl">That home is not on the book.</h1>
          <Link href="/homes" className={`${buttonClass('line')} mt-6`}>
            Back to the book
          </Link>
        </div>
      </SiteFrame>
    );
  }

  const agent = getAgent(listing.agentId);
  const photo = listing.images[index] ?? listing.images[0];
  const similar = similarListings(listing);

  return (
    <SiteFrame>
      <article className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-12">
        <p className="text-sm text-muted">
          <Link href="/homes" className="hover:text-ink">
            The book
          </Link>
          <span> / </span>
          <Link
            href={`/suburbs/${listing.suburbSlug}`}
            className="hover:text-ink"
          >
            {listing.suburb}
          </Link>
        </p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-orange-deep">
              {intentLabel[listing.intent]}
            </p>
            <h1 className="mt-1 font-serif text-4xl md:text-6xl">
              {listing.title}
            </h1>
            <p className="mt-2 text-muted">{listing.address}</p>
          </div>
          <p className="font-serif text-3xl tabular-nums">
            {priceLabel(listing)}
          </p>
        </div>
        <div className="mt-6 grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,0.7fr)]">
          <img
            src={photo}
            alt=""
            className="h-72 w-full rounded-3xl object-cover md:h-[32rem]"
          />
          <div className="grid grid-cols-4 gap-3 lg:grid-cols-2">
            {listing.images.map((image, imageIndex) => (
              <button
                key={image}
                type="button"
                className="overflow-hidden rounded-2xl ring-2 ring-transparent focus-visible:ring-orange"
                onClick={() => setIndex(imageIndex)}
              >
                <img
                  src={image}
                  alt=""
                  className="h-20 w-full object-cover md:h-28"
                />
              </button>
            ))}
          </div>
        </div>
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Fact
                icon={<BedDouble className="size-4" />}
                label={
                  listing.beds > 0 ? `${listing.beds} bedrooms` : 'Open plan'
                }
              />
              <Fact
                icon={<Bath className="size-4" />}
                label={`${listing.baths} bathrooms`}
              />
              <Fact
                icon={<Ruler className="size-4" />}
                label={`${listing.sqm} m²`}
              />
              <Fact
                icon={<Car className="size-4" />}
                label={listing.parking ? `${listing.parking} car` : 'No car'}
              />
            </dl>
            <div className="mt-8 space-y-4 text-base text-ink-soft">
              <p>{listing.blurb}</p>
              {listing.story.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <h2 className="mt-8 font-serif text-2xl">In the home</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {listing.amenities.map((item) => (
                <li
                  key={item}
                  className="rounded-full bg-paper px-3 py-2 text-sm ring-1 ring-line"
                >
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-muted">
              Built {listing.year}. Available {pretty(listing.available)}.
              {listing.bond ? ` Bond ${money(listing.bond)}.` : ''}
            </p>
          </div>
          <aside className="h-fit rounded-3xl bg-paper p-5 ring-1 ring-line">
            <p className="text-sm text-muted">{agent.role}</p>
            <h2 className="mt-1 font-serif text-2xl">{agent.name}</h2>
            <p className="mt-2 text-sm text-ink-soft">{agent.focus}</p>
            <p className="mt-3 text-sm">
              <a className="hover:text-orange-deep" href={`tel:${agent.phone}`}>
                {agent.phone}
              </a>
            </p>
            {sent ? (
              <p className="mt-6 rounded-3xl bg-orange-soft px-4 py-3 text-sm">
                Sent. {agent.name.split(' ')[0]} will reply to {email}.
              </p>
            ) : (
              <form
                className="mt-6 space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!email.includes('@') || !name.trim()) return;
                  setSent(true);
                }}
              >
                <input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your name"
                  className="h-12 w-full rounded-full border border-line px-4"
                />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Email"
                  className="h-12 w-full rounded-full border border-line px-4"
                />
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={
                    listing.intent === 'sale'
                      ? 'Ask for a private inspection'
                      : 'Ask to apply or inspect'
                  }
                  className="h-28 w-full rounded-3xl border border-line px-4 py-3"
                />
                <button className={buttonClass()} type="submit">
                  {listing.intent === 'sale' ? 'Request inspection' : 'Apply'}
                </button>
              </form>
            )}
          </aside>
        </div>
        {similar.length ? (
          <section className="mt-14">
            <h2 className="font-serif text-3xl">Nearby on the book</h2>
            <div className="mt-4 grid gap-5 md:grid-cols-3">
              {similar.map((item) => (
                <ListingCard key={item.slug} listing={item} />
              ))}
            </div>
          </section>
        ) : null}
      </article>
    </SiteFrame>
  );
}

function Fact({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="rounded-2xl bg-paper p-3 ring-1 ring-line">
      <div className="text-orange-deep">{icon}</div>
      <p className="mt-2 text-sm font-medium">{label}</p>
    </div>
  );
}
