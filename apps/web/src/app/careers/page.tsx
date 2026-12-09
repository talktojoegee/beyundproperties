import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFrame } from '../../components/desk/site-frame';
import { PageIntro, buttonClass } from '../../components/desk/ui';

export const metadata: Metadata = { title: 'Careers — Beyund' };

const roles = [
  {
    title: 'Resident manager',
    body: 'The person residents already have a name for. Repairs, renewals, and the notice conversation.',
  },
  {
    title: 'Leasing associate',
    body: 'Photographs that match the rooms, and applications answered inside a day.',
  },
];

export default function CareersPage() {
  return (
    <SiteFrame>
      <PageIntro
        kicker="Careers"
        title="Work at the desk, not in a call centre."
        lede="Collins Street, a named book of homes, and no script for a conversation that should be a person."
      />
      <div className="mx-auto grid max-w-6xl gap-5 px-5 pb-16 md:px-8">
        {roles.map((role) => (
          <article
            key={role.title}
            className="rounded-3xl bg-paper p-6 ring-1 ring-line"
          >
            <h2 className="font-serif text-3xl">{role.title}</h2>
            <p className="mt-3 text-muted">{role.body}</p>
          </article>
        ))}
        <Link href="/contact" className={`${buttonClass()} w-fit`}>
          Write to the desk
        </Link>
      </div>
    </SiteFrame>
  );
}
