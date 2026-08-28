import { SectionHeading } from './section-heading';

const STEPS = [
  {
    step: '01',
    title: 'Create Your Workspace',
    description:
      'Set up your organization, invite your team, and start managing operations from one place.',
  },
  {
    step: '02',
    title: 'Choose Your Capabilities',
    description:
      'Activate the addons that fit your business today — CRM, HR, logistics, property, finance, and more.',
  },
  {
    step: '03',
    title: 'Grow Without Switching Platforms',
    description:
      'As your organization expands, add more capabilities without migrating to another system.',
  },
] as const;

export function HowItWorks() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="How it works"
          title="From workspace to full business platform in three steps"
          description="Simple to start. Powerful as you scale."
        />

        <div className="relative mt-12 grid gap-6 lg:grid-cols-3">
          <div
            aria-hidden
            className="absolute top-10 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-transparent via-slate-300 to-transparent lg:block dark:via-slate-700"
          />
          {STEPS.map((item) => (
            <article
              key={item.step}
              className="relative rounded-3xl border border-slate-200/80 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/60"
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
