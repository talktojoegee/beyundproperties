import type { Metadata } from 'next';
import Link from 'next/link';
import { agents } from '../../components/desk/catalog';
import { SiteFrame } from '../../components/desk/site-frame';
import { PageIntro, buttonClass } from '../../components/desk/ui';

export const metadata: Metadata = { title: 'About — Beyund' };

const figures = [
  { n: '420', l: 'Homes under management' },
  { n: '11', l: 'Years on Collins Street' },
  { n: '91%', l: 'Renewals accepted' },
  { n: '18', l: 'Median days to lease' },
];

export default function AboutPage() {
  return (
    <SiteFrame>
      <PageIntro
        kicker="The house"
        title="A Melbourne desk that stays after settlement."
        lede="Beyund buys, leases, sells, and then answers the phone. The last part is the point."
      />
      <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-2 md:px-8">
        <img
          src="/photos/house-dusk.jpg"
          alt="A house the desk sold"
          className="h-80 w-full rounded-3xl object-cover"
        />
        <div className="space-y-4 text-ink-soft">
          <p>
            We started with one South Yarra building and a promise not to vanish
            once the lease was signed. The book is larger now. The promise is
            the same.
          </p>
          <p>
            Residents get a named manager, a renewal they can read, and a repair
            that has a date. Owners get a statement that matches the rent.
            Buyers get a price, not an auction dressed up as a process.
          </p>
          <p>
            The office is on Collins Street. The homes are across the inner
            suburbs and down to Brighton. We do not pretend to cover the state.
          </p>
        </div>
      </div>
      <dl className="mx-auto mt-10 grid max-w-6xl grid-cols-2 gap-3 px-5 md:grid-cols-4 md:px-8">
        {figures.map((item) => (
          <div
            key={item.l}
            className="rounded-3xl bg-paper p-5 ring-1 ring-line"
          >
            <dt className="font-serif text-4xl tabular-nums">{item.n}</dt>
            <dd className="mt-1 text-sm text-muted">{item.l}</dd>
          </div>
        ))}
      </dl>
      <section className="mx-auto max-w-6xl px-5 py-14 md:px-8">
        <h2 className="font-serif text-3xl">
          The people you will actually meet
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {agents.map((agent) => (
            <article
              key={agent.id}
              className="rounded-3xl bg-paper p-5 ring-1 ring-line"
            >
              <p className="grid size-12 place-items-center rounded-full bg-orange-soft font-semibold">
                {agent.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')}
              </p>
              <h3 className="mt-3 font-serif text-2xl">{agent.name}</h3>
              <p className="text-sm text-orange-deep">{agent.role}</p>
              <p className="mt-2 text-sm text-muted">{agent.bio}</p>
            </article>
          ))}
        </div>
        <Link href="/agents" className={`${buttonClass('line')} mt-6`}>
          Contact a person
        </Link>
      </section>
    </SiteFrame>
  );
}
