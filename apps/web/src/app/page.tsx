import type { Metadata } from 'next';
import { DeskHome } from '../components/desk/desk-home';
import { fetchLandingAddonPrices } from '../lib/landing-addon-prices';
import {
  fetchPlatformPublicSettings,
  splitKeywords,
} from '../lib/platform-public-settings';

/** Cache marketing home; platform settings/prices refresh periodically. */
export const revalidate = 300;

const siteUrl =
  process.env['NEXT_PUBLIC_APP_URL'] ?? 'https://saasproperties.com';

const FALLBACK_DESCRIPTION =
  'Property and real estate software for listings, tenancy, ownership, rent collection, CRM, and portfolio ops — in one connected workspace.';

const FALLBACK_KEYWORDS = [
  'property management software',
  'real estate software Nigeria',
  'tenancy management',
  'rent collection software',
  'estate management',
  'property CRM',
  'landlord software',
  'portfolio management',
];

export async function generateMetadata(): Promise<Metadata> {
  const settings = await fetchPlatformPublicSettings();
  const title =
    settings.metaTitle?.trim() ||
    `Property & Real Estate Workspace | ${settings.name}`;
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
    '@type': 'RealEstateAgent',
    name: settings.name || 'Beyund',
    description:
      settings.metaDescription?.trim() ||
      'Melbourne homes for rent, longer lease, and private sale, with a resident desk that stays after the keys change hands.',
    ...(settings.logoUrl ? { image: settings.logoUrl } : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <DeskHome
        currencyCode={settings.defaultCurrency || 'NGN'}
        priceOverrides={livePrices}
      />
    </>
  );
}
