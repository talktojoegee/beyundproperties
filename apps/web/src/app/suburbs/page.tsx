import type { Metadata } from 'next';
import Link from 'next/link';
import { suburbs } from '../../components/desk/catalog';
import { SiteFrame } from '../../components/desk/site-frame';
import { PageIntro } from '../../components/desk/ui';

export const metadata: Metadata = { title: 'Suburbs — Beyund' };

export default function SuburbsPage() {
  return (
    <SiteFrame>
      <PageIntro
        kicker="Suburbs"
        title="Where the book actually is."
        lede="Inner Melbourne and the bay. We name the street, the tram, and the kind of price you should expect."
      />
      <div className="mx-auto grid max-w-6xl gap-5 px-5 pb-16 sm:grid-cols-2 md:px-8">
        {suburbs.map((suburb) => (
          <article
            key={suburb.slug}
            className="overflow-hidden rounded-3xl bg-paper ring-1 ring-line"
          >
            <img
              src={suburb.image}
              alt=""
              className="h-48 w-full object-cover"
            />
            <div className="p-5">
              <h2 className="font-serif text-3xl">
                <Link
                  href={`/suburbs/${suburb.slug}`}
                  className="hover:text-orange-deep"
                >
                  {suburb.name}
                </Link>
              </h2>
              <p className="mt-2 text-muted">{suburb.line}</p>
              <p className="mt-3 text-sm text-ink-soft">{suburb.tram}</p>
            </div>
          </article>
        ))}
      </div>
    </SiteFrame>
  );
}
