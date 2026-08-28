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
    title: 'Add As You Grow',
    description:
      'Activate additional addons whenever your operations, teams, or departments need them.',
  },
  {
    icon: Wallet,
    title: 'Pay for What You Use',
    description:
      'Avoid paying for an entire software package when you only need specific capabilities.',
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
          description="A modular business platform where your workspace grows with you — one account, one organization, and addons you control."
        />

        <div className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {CARDS.map((card) => (
            <article
              key={card.title}
              className="rounded-3xl border border-white/60 bg-white/70 p-6 shadow-sm backdrop-blur-xl transition hover:-translate-y-0.5 hover:shadow-lg dark:border-white/10 dark:bg-slate-900/50"
            >
              <div className="mb-4 inline-flex rounded-2xl bg-brand-50 p-3 text-brand-600 dark:bg-brand-950/40 dark:text-brand-300">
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
