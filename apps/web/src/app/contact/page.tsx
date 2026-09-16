import type { Metadata } from 'next';
import { ContactPage } from '../../components/marketing/contact-page';

const siteUrl =
  process.env['NEXT_PUBLIC_APP_URL'] ?? 'https://saasproperties.com';

export const metadata: Metadata = {
  title: 'Contact Us | Workspace Engine',
  description:
    'Get in touch with the Workspace Engine team for product questions, partnerships, and onboarding support.',
  alternates: {
    canonical: `${siteUrl.replace(/\/$/, '')}/contact`,
  },
  openGraph: {
    title: 'Contact Us | Workspace Engine',
    description:
      'Reach Workspace Engine for sales, support, and partnership enquiries.',
    type: 'website',
    url: `${siteUrl.replace(/\/$/, '')}/contact`,
    siteName: 'Workspace Engine',
  },
};

export default function ContactRoutePage() {
  return <ContactPage />;
}
