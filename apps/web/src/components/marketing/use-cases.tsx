import { SectionHeading } from './section-heading';

const USE_CASES = [
  {
    title: 'Small & Growing Businesses',
    description:
      'Manage operations without stitching together multiple disconnected applications.',
  },
  {
    title: 'Professional Services',
    description:
      'Manage clients, workflows, documents, and internal operations from one workspace.',
  },
  {
    title: 'Enterprises & Institutions',
    description:
      'Connect departments, automate approvals, and centralize business processes.',
  },
  {
    title: 'Property Businesses',
    description:
      'Manage properties, tenancy, ownership, inspections, and field agents.',
  },
  {
    title: 'Logistics Businesses',
    description:
      'Track deliveries, riders, hubs, COD, and customer-facing parcel status.',
  },
  {
    title: 'Operations-Heavy Teams',
    description:
      'Coordinate projects, tasks, calendars, messaging, and reporting in one place.',
  },
] as const;

export function UseCasesSection() {
  return (
    <section id="solutions" className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Solutions"
          title="Built for the way businesses actually work"
          description="From lean teams to multi-department operations, activate the modules that match your business model."
        />

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {USE_CASES.map((item) => (
            <article
              key={item.title}
              className="rounded-3xl border border-slate-200/80 bg-white/70 p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/50"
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
