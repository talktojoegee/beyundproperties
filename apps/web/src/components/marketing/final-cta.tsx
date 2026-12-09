import { ArrowRight } from 'lucide-react';
import { MarketingCtaLink } from './marketing-cta-link';

export function FinalCta() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-brand-600 px-6 py-12 text-center text-white sm:px-10 dark:border-brand-800">
          <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to run your properties from one workspace?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-brand-50 sm:text-base">
            Listings, tenants, rent, and your team — connected so you spend less
            time chasing records and more time filling units.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <MarketingCtaLink href="/register" variant="inverse" size="lg">
              Create your property workspace
              <ArrowRight className="h-4 w-4" />
            </MarketingCtaLink>
            <MarketingCtaLink
              href="#addons"
              variant="outline"
              size="lg"
              className="border-white/40 bg-transparent text-white hover:bg-white/10"
            >
              Explore property modules
            </MarketingCtaLink>
          </div>
        </div>
      </div>
    </section>
  );
}
