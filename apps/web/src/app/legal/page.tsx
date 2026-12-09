import type { Metadata } from 'next';
import { SiteFrame } from '../../components/desk/site-frame';
import { PageIntro } from '../../components/desk/ui';

export const metadata: Metadata = { title: 'Privacy and terms — Beyund' };

export default function LegalPage() {
  return (
    <SiteFrame>
      <PageIntro
        kicker="Legal"
        title="Privacy and terms."
        lede="What we keep, and what we will not do with a home you asked about."
      />
      <div className="mx-auto max-w-3xl space-y-4 px-5 pb-16 text-ink-soft md:px-8">
        <p>
          Enquiry details stay with the person you wrote to. We do not sell a
          waiting list, and we do not add you to a weekly mailout because you
          opened a home.
        </p>
        <p>
          Saved homes live in this browser. Signing in to the resident desk or
          the owner workspace is a separate account on this platform.
        </p>
        <p>
          Listing prices are the desk&apos;s current figures. A private sale can
          move. A weekly rent is not comparable with an annual lease or a sale
          price.
        </p>
      </div>
    </SiteFrame>
  );
}
