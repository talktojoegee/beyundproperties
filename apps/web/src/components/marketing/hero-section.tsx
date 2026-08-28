import { ArrowRight, Sparkles } from 'lucide-react';
import { DashboardMockup } from './dashboard-mockup';
import { MarketingCtaLink } from './marketing-cta-link';

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pt-8 pb-16 sm:pt-12 sm:pb-20 lg:pb-24">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-brand-500/10 blur-3xl" />
        <div className="absolute top-32 right-0 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200/80 bg-white/70 px-3 py-1 text-xs font-semibold text-brand-700 shadow-sm backdrop-blur dark:border-brand-900/50 dark:bg-brand-950/30 dark:text-brand-300">
            <Sparkles className="h-3.5 w-3.5" />
            One SaaS. Your Business. Your Choice.
          </div>

          <h1 className="text-balance text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
            Run Your Business{' '}
            <span className="bg-gradient-to-r from-brand-600 via-brand-500 to-orange-500 bg-clip-text text-transparent">
              Your Way.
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
