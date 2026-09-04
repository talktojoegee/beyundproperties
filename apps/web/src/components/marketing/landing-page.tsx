'use client';

import { navigateAfterAuth, useAuth } from '@saas/web-auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AddonExplorer } from './addon-explorer';
import { FaqSection } from './faq-section';
import {
  AIShowcase,
  AnalyticsShowcase,
  BusinessFitSection,
  IntegrationsSection,
  SecuritySection,
  WorkflowShowcase,
} from './feature-sections';
import { FinalCta } from './final-cta';
import { HeroSection } from './hero-section';
import { HowItWorks } from './how-it-works';
import { LandingFooter } from './landing-footer';
import { LandingNavbar } from './landing-navbar';
import { PricingPhilosophy } from './pricing-philosophy';
import { UseCasesSection } from './use-cases';
import { ValueProposition } from './value-proposition';

export function LandingPage() {
  const router = useRouter();
  const { hydrated, isAuthenticated } = useAuth();

  useEffect(() => {
    if (hydrated && isAuthenticated) {
      navigateAfterAuth(router);
    }
  }, [hydrated, isAuthenticated, router]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="landing-page min-h-screen">
      <LandingNavbar />
      <main>
        <HeroSection />
        <ValueProposition />
        <HowItWorks />
        <AddonExplorer />
        <BusinessFitSection />
        <WorkflowShowcase />
        <AIShowcase />
        <AnalyticsShowcase />
        <IntegrationsSection />
        <SecuritySection />
        <PricingPhilosophy />
        <UseCasesSection />
        <FaqSection />
        <FinalCta />
      </main>
      <LandingFooter />
    </div>
  );
}
