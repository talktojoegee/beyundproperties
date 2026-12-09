import { Building2, ClipboardList, KeyRound, Wallet } from 'lucide-react';
import { SectionHeading } from './section-heading';

const CARDS = [
  {
    icon: Building2,
    title: 'Manage Your Full Portfolio',
    description:
      'Buildings, units, amenities, and status workflows in one structured property record — residential, commercial, or mixed-use.',
  },
  {
    icon: KeyRound,
    title: 'Tenancy Without Spreadsheets',
    description:
      'Onboard tenants, track leases and renewals, and see occupancy across every unit without chasing files or WhatsApp threads.',
  },
  {
    icon: Wallet,
    title: 'Collect Rent With Clarity',
    description:
      'Invoices, payments, reminders, and outstanding balances stay linked to the right lease, tenant, and property.',
  },
  {
    icon: ClipboardList,
    title: 'Owners, Agents & Ops Together',
    description:
      'Ownership shares, sale agents, CRM leads, and day-to-day operations share the same people, permissions, and audit trail.',
  },
] as const;

export function ValueProposition() {
  return (
    <section id="features" className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Why property teams choose us"
          title="Built for how real estate actually runs."
          description="One workspace for portfolio, tenancy, collections, and the teams that keep properties occupied and paid."
        />

        <div className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {CARDS.map((card) => (
            <article
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
            >
              <div className="mb-4 inline-flex rounded-2xl bg-brand-50 p-3 text-brand-600 dark:bg-brand-950 dark:text-brand-300">
                <card.icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                {card.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {card.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
