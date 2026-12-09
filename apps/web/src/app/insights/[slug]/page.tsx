import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { articles, getArticle, pretty } from '../../../components/desk/catalog';
import { SiteFrame } from '../../../components/desk/site-frame';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  return { title: article ? `${article.title} — Beyund` : 'Beyund' };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();
  const others = articles.filter((item) => item.slug !== article.slug);

  return (
    <SiteFrame>
      <article className="mx-auto max-w-3xl px-5 py-12 md:px-8">
        <p className="text-sm text-muted">
          <Link href="/insights" className="hover:text-ink">
            Notes
          </Link>{' '}
          · {pretty(article.date)} · {article.minutes} min
        </p>
        <h1 className="mt-3 font-serif text-4xl md:text-6xl">
          {article.title}
        </h1>
        <p className="mt-4 text-lg text-muted">{article.lede}</p>
        <img
          src={article.image}
          alt=""
          className="mt-8 h-80 w-full rounded-3xl object-cover"
        />
        <div className="mt-8 space-y-4 text-lg text-ink-soft">
          {article.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <p className="mt-8 text-sm text-muted">Written by {article.author}</p>
        <aside className="mt-12 border-t border-line pt-6">
          <h2 className="font-serif text-2xl">More notes</h2>
          <ul className="mt-3 space-y-2">
            {others.map((item) => (
              <li key={item.slug}>
                <Link
                  href={`/insights/${item.slug}`}
                  className="font-medium hover:text-orange-deep"
                >
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </article>
    </SiteFrame>
  );
}
