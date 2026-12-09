import type { Metadata } from 'next';
import Link from 'next/link';
import { articles, pretty } from '../../components/desk/catalog';
import { SiteFrame } from '../../components/desk/site-frame';
import { PageIntro } from '../../components/desk/ui';

export const metadata: Metadata = { title: 'Notes — Beyund' };

export default function InsightsPage() {
  return (
    <SiteFrame>
      <PageIntro
        kicker="Notes"
        title="Short writing from the desk."
        lede="How we buy a block, how a renewal is priced, and one home we held."
      />
      <div className="mx-auto grid max-w-6xl gap-6 px-5 pb-16 md:px-8">
        {articles.map((article) => (
          <article
            key={article.slug}
            className="grid overflow-hidden rounded-3xl bg-paper ring-1 ring-line md:grid-cols-[18rem_minmax(0,1fr)]"
          >
            <img
              src={article.image}
              alt=""
              className="h-52 w-full object-cover md:h-full"
            />
            <div className="p-6">
              <p className="text-sm text-muted">
                {pretty(article.date)} · {article.minutes} min ·{' '}
                {article.author}
              </p>
              <h2 className="mt-2 font-serif text-3xl">
                <Link
                  href={`/insights/${article.slug}`}
                  className="hover:text-orange-deep"
                >
                  {article.title}
                </Link>
              </h2>
              <p className="mt-3 text-muted">{article.lede}</p>
            </div>
          </article>
        ))}
      </div>
    </SiteFrame>
  );
}
