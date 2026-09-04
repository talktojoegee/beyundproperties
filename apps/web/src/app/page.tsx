import type { Metadata } from 'next';
import { LandingPage } from '../components/marketing/landing-page';

const siteUrl =
  process.env['NEXT_PUBLIC_APP_URL'] ?? 'https://saasproperties.com';

export const metadata: Metadata = {
  title: 'Your Business. Your Way. | Workspace Engine',
  description:
    'Manage your business from one powerful platform. Choose the features you need, add powerful addons as you grow, and pay only for what you use.',
  keywords: [
    'business management software',
    'modular SaaS',
    'property management',
    'logistics software',
    'workflow approvals',
    'HR payroll',
    'CRM',
    'Nigeria business software',
  ],
  openGraph: {
    title: 'Your Business. Your Way. | Workspace Engine',
    description:
      'Manage your business from one powerful platform. Choose the features you need, add powerful addons as you grow, and pay only for what you use.',
    type: 'website',
    url: siteUrl,
    siteName: 'Workspace Engine',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Your Business. Your Way. | Workspace Engine',
    description:
      'Manage your business from one powerful platform. Choose the features you need, add powerful addons as you grow, and pay only for what you use.',
  },
  alternates: {
    canonical: siteUrl,
  },
};

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Workspace Engine',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    description: 'Modular addons with pay-for-what-you-use pricing',
  },
  description:
    'Modular business management platform with addons for property, HR, CRM, logistics, workflow, accounting, and AI.',
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <LandingPage />
    </>
  );
}
