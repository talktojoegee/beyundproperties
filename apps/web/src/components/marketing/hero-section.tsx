import { ArrowRight } from 'lucide-react';
import { DashboardMockup } from './dashboard-mockup';
import { MarketingCtaLink } from './marketing-cta-link';

export function HeroSection() {
  return (
    <section className="border-b border-slate-200 pt-8 pb-16 sm:pt-12 sm:pb-20 lg:pb-24 dark:border-slate-800">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div>
          <p className="mb-5 inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            Modular business platform
          </p>

          <h1 className="text-balance text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
            Run your business{' '}
            <span className="text-brand-600 dark:text-brand-400">
              your way.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-slate-600 dark:text-slate-300">
            Powerful business software built around the way your organization
            actually works. Start with what you need, add more when you need it,
            and pay only for the capabilities you use.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <MarketingCtaLink href="/register" size="lg">
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </MarketingCtaLink>
            <MarketingCtaLink href="#addons" variant="outline" size="lg">
              Explore Addons
            </MarketingCtaLink>
          </div>

          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            Start small. Scale without switching platforms.{' '}
            <span className="block sm:inline">
              No unnecessary bundles. No paying for features you don&apos;t use.
            </span>
          </p>
        </div>

        <DashboardMockup />
      </div>
    </section>
  );
}
