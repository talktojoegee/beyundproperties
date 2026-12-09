import { ArrowRight } from 'lucide-react';
import { MarketingCtaLink } from './marketing-cta-link';
import { SectionHeading } from './section-heading';

export function PricingPhilosophy() {
  return (
    <section id="pricing" className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Pricing philosophy"
          title="Pay for the modules your portfolio needs."
          description="Core tools are included. Free and premium addons install from the marketplace — premium modules include a 7-day trial."
        />

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Traditional software
            </p>
            <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
              Pay for the whole bundle
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {[
                'Feature A',
                'Feature B',
                'Feature C',
                'Feature D',
                'Feature E',
                'Feature F',
                'Feature G',
              ].map((item) => (
                <li key={item}>✓ {item}</li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-slate-500">
              Even if you only need A + D.
            </p>
          </article>

          <article className="rounded-2xl border border-brand-200 bg-brand-50 p-6 dark:border-brand-700/50 dark:bg-slate-900 dark:shadow-[inset_0_0_0_1px_rgba(192,0,0,0.18)]">
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-300">
              This platform
            </p>
            <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
              Modular by design
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <li>✓ Core: HR and Property Settings included</li>
              <li>✓ Free addons: Estates, AI Assistant, and more</li>
              <li>✓ Premium: Properties, CRM, Payroll, Communications</li>
              <li>✓ 7-day trials on paid modules before you subscribe</li>
            </ul>
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
              Browse the in-app marketplace to install, trial, and subscribe —
              only activate what your team actually uses.
            </p>
            <p className="mt-4 text-sm font-medium text-brand-700 dark:text-brand-300">
              Invite managers and agents and grow your stack as the portfolio
              grows.
            </p>
          </article>
        </div>

        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
            Build the property stack your portfolio actually needs.
          </h3>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Focused on real estate — without the bloat of a generic ERP.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <MarketingCtaLink href="/register" size="lg">
              Get Started
              <ArrowRight className="h-4 w-4" />
            </MarketingCtaLink>
            <MarketingCtaLink href="#addons" variant="outline" size="lg">
              Explore property modules
            </MarketingCtaLink>
          </div>
        </div>
      </div>
    </section>
  );
}
