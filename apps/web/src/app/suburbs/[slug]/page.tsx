import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSuburb, listings } from '../../../components/desk/catalog';
import { ListingCard } from '../../../components/desk/listing-card';
import { SiteFrame } from '../../../components/desk/site-frame';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const suburb = getSuburb(slug);
  return { title: suburb ? `${suburb.name} — Beyund` : 'Beyund' };
}

export default async function SuburbPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const suburb = getSuburb(slug);
  if (!suburb) notFound();
  const homes = listings.filter(
    (listing) => listing.suburbSlug === suburb.slug,
  );

  return (
    <SiteFrame>
      <article className="mx-auto max-w-6xl px-5 py-12 md:px-8">
        <p className="text-sm text-muted">
          <Link href="/suburbs" className="hover:text-ink">
            Suburbs
          </Link>
        </p>
        <div className="mt-4 grid items-center gap-8 lg:grid-cols-2">
          <img
            src={suburb.image}
            alt=""
            className="h-80 w-full rounded-3xl object-cover"
          />
          <div>
            <h1 className="font-serif text-5xl">{suburb.name}</h1>
            <p className="mt-4 text-lg text-ink-soft">{suburb.body}</p>
            <dl className="mt-6 space-y-2 text-sm">
              <div>
                <dt className="text-muted">Getting there</dt>
                <dd>{suburb.tram}</dd>
              </div>
              <div>
                <dt className="text-muted">The money</dt>
                <dd>{suburb.median}</dd>
              </div>
            </dl>
          </div>
        </div>
        <h2 className="mt-12 font-serif text-3xl">On the book now</h2>
        {homes.length ? (
          <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {homes.map((listing) => (
              <ListingCard key={listing.slug} listing={listing} />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-muted">
            Nothing listed in {suburb.name} today.
          </p>
        )}
      </article>
    </SiteFrame>
  );
}
