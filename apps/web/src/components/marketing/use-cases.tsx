import { SectionHeading } from './section-heading';

const USE_CASES = [
  {
    title: 'Property managers',
    description:
      'Run multi-unit buildings with occupancy, leases, maintenance follow-ups, and rent collections in one view.',
  },
  {
    title: 'Estate developers',
    description:
      'Track plots, allocations, ownership documents, and sales agents from first inquiry to handover.',
  },
  {
    title: 'Letting & sales agencies',
    description:
      'Capture leads in CRM, link them to listings, and move prospects through viewings to signed deals.',
  },
  {
    title: 'Landlords & portfolio owners',
    description:
      'See rent performance, vacant units, and renewals across every property without juggling spreadsheets.',
  },
  {
    title: 'Facility & ops teams',
    description:
      'Coordinate projects, attendance, and day-to-day site work alongside the same property records.',
  },
  {
    title: 'Finance & admin',
    description:
      'Connect invoices, payroll for property staff, and accounting to the leases and units that drive revenue.',
  },
] as const;

export function UseCasesSection() {
  return (
    <section id="solutions" className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Solutions"
          title="Built for every side of real estate"
          description="From single-building landlords to multi-estate operators — use the modules that match how your property business works."
        />

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {USE_CASES.map((item) => (
            <article
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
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
