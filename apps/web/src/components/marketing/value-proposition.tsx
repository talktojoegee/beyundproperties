import { Layers, Puzzle, Scale, Wallet } from 'lucide-react';
import { SectionHeading } from './section-heading';

const CARDS = [
  {
    icon: Puzzle,
    title: 'Start With What You Need',
    description:
      'Choose the capabilities that matter to your business today — not a bloated suite you will never fully use.',
  },
  {
    icon: Layers,
    title: 'Operate From One Workspace',
    description:
      'Properties, people, finance, projects, and AI are included — use the modules that match how you work.',
  },
  {
    icon: Wallet,
    title: 'One Connected Product',
    description:
      'Stop stitching together separate tools. Every module shares the same people, data, and permissions.',
  },
  {
    icon: Scale,
    title: 'One Connected Platform',
    description:
      'Keep people, processes, data, and operations connected in one workspace instead of scattered tools.',
  },
] as const;

export function ValueProposition() {
  return (
    <section id="features" className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Why it is different"
          title="Everything Your Business Needs. Nothing You Don't."
          description="A connected business platform where properties, people, finance, and operations live in one workspace."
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
