import { SectionHeading } from './section-heading';

const STEPS = [
  {
    step: '01',
    title: 'Create Your Property Workspace',
    description:
      'Set up your company, invite managers and agents, and open a workspace ready for your portfolio.',
  },
  {
    step: '02',
    title: 'Add Buildings, Units & Tenants',
    description:
      'Capture listings and occupancy, register tenants, and keep leases, ownership, and CRM leads connected.',
  },
  {
    step: '03',
    title: 'Collect Rent & Scale the Portfolio',
    description:
      'Send invoices, track payments, open the tenant portal, and grow without migrating to another system.',
  },
] as const;

export function HowItWorks() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="How it works"
          title="From empty portfolio to live operations in three steps"
          description="Simple to start. Ready for estates, agencies, and multi-site managers."
        />

        <div className="relative mt-12 grid gap-6 lg:grid-cols-3">
          <div
            aria-hidden
            className="absolute top-10 right-[16%] left-[16%] hidden h-px bg-slate-200 lg:block dark:bg-slate-700"
          />
          {STEPS.map((item) => (
            <article
              key={item.step}
              className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                {item.step}
              </div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
