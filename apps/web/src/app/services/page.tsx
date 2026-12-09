import type { Metadata } from 'next';
import Link from 'next/link';
import { services, steps } from '../../components/desk/catalog';
import { SiteFrame } from '../../components/desk/site-frame';
import { PageIntro, buttonClass } from '../../components/desk/ui';

export const metadata: Metadata = { title: 'Services — Beyund' };

export default function ServicesPage() {
  return (
    <SiteFrame>
      <PageIntro
        kicker="Services"
        title="Four ways to work with the house."
        lede="Acquisition, leasing, management, and private sale. You can use one. Most owners eventually use two."
      />
      <div className="mx-auto grid max-w-6xl gap-5 px-5 pb-8 md:grid-cols-2 md:px-8">
        {services.map((service, index) => (
          <article
            key={service.title}
            className="rounded-3xl bg-paper p-6 ring-1 ring-line"
          >
            <p className="text-sm font-semibold text-orange-deep">
              0{index + 1}
            </p>
            <h2 className="mt-2 font-serif text-3xl">{service.title}</h2>
            <p className="mt-3 text-muted">{service.body}</p>
          </article>
        ))}
      </div>
      <section className="mx-auto grid max-w-6xl gap-8 px-5 py-10 md:grid-cols-2 md:px-8">
        <img
          src="/photos/office.jpg"
          alt="The Collins Street desk"
          className="h-80 w-full rounded-3xl object-cover"
        />
        <div>
          <h2 className="font-serif text-4xl">The sequence</h2>
          <ol className="mt-4 space-y-4">
            {steps.map((step) => (
              <li key={step.n}>
                <p className="font-medium">{step.title}</p>
                <p className="text-sm text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
          <Link href="/contact" className={`${buttonClass()} mt-6`}>
            Talk to the desk
          </Link>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 pb-16 md:px-8">
        <div className="rounded-3xl bg-night p-6 text-paper md:p-10">
          <h2 className="font-serif text-3xl">Management, plainly</h2>
          <p className="mt-3 max-w-xl text-night-muted">
            5.5% of rent collected, plus GST. A vacant letting is two
            weeks&apos; rent. Statements show both on the same page as the
            money.
          </p>
          <Link href="/login" className={`${buttonClass()} mt-6`}>
            Open the owner desk
          </Link>
        </div>
      </section>
    </SiteFrame>
  );
}
