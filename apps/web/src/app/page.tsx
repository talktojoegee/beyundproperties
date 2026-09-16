import type { Metadata } from 'next';
import { LandingPage } from '../components/marketing/landing-page';
import { fetchLandingAddonPrices } from '../lib/landing-addon-prices';
import {
  fetchPlatformPublicSettings,
  splitKeywords,
} from '../lib/platform-public-settings';

export const dynamic = 'force-dynamic';

const siteUrl =
  process.env['NEXT_PUBLIC_APP_URL'] ?? 'https://saasproperties.com';

const FALLBACK_DESCRIPTION =
  'Manage your business from one powerful platform. Choose the features you need, add powerful addons as you grow, and pay only for what you use.';

const FALLBACK_KEYWORDS = [
  'business management software',
  'modular SaaS',
  'property management',
  'logistics software',
  'workflow approvals',
  'HR payroll',
  'CRM',
  'Nigeria business software',
];

export async function generateMetadata(): Promise<Metadata> {
  const settings = await fetchPlatformPublicSettings();
  const title =
    settings.metaTitle?.trim() || `Your Business. Your Way. | ${settings.name}`;
  const description = settings.metaDescription?.trim() || FALLBACK_DESCRIPTION;
  const keywords = splitKeywords(settings.keywords);
  const images = settings.ogImageUrl ? [settings.ogImageUrl] : undefined;

  return {
    title,
    description,
    keywords: keywords.length > 0 ? keywords : FALLBACK_KEYWORDS,
    robots: settings.allowIndexing
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      title,
      description,
      type: 'website',
      url: siteUrl,
      siteName: settings.name,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(images ? { images } : {}),
    },
    alternates: {
      canonical: siteUrl,
    },
    ...(settings.faviconUrl
      ? {
          icons: {
            icon: [{ url: settings.faviconUrl }],
            shortcut: [settings.faviconUrl],
            apple: [{ url: settings.faviconUrl }],
          },
        }
      : {}),
  };
}

export default async function HomePage() {
  const [settings, livePrices] = await Promise.all([
    fetchPlatformPublicSettings(),
    fetchLandingAddonPrices(),
  ]);
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: settings.name,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: settings.defaultCurrency || 'NGN',
      description: 'Modular addons with pay-for-what-you-use pricing',
    },
    description:
      settings.metaDescription?.trim() ||
      'Modular business management platform with addons for property, HR, CRM, logistics, workflow, accounting, and AI.',
    ...(settings.logoUrl ? { image: settings.logoUrl } : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <LandingPage
        currencyCode={settings.defaultCurrency || 'NGN'}
        priceOverrides={livePrices}
      />
    </>
  );
}
