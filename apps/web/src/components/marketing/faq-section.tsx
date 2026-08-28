'use client';

import { LANDING_FAQ } from '../../lib/landing-catalog';
import { cn } from '@saas/ui';
import { useState } from 'react';
import { SectionHeading } from './section-heading';

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="py-16 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          title="Frequently asked questions"
          description="Clear answers about how the modular platform works."
        />

        <div className="mt-10 space-y-3">
          {LANDING_FAQ.map((item, index) => {
            const open = openIndex === index;
            return (
              <div
                key={item.question}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/80 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  aria-expanded={open}
                  onClick={() => setOpenIndex(open ? null : index)}
                >
                  <span className="font-medium text-slate-900 dark:text-white">
                    {item.question}
                  </span>
                  <span
                    className={cn(
                      'text-xl text-slate-400 transition',
                      open && 'rotate-45',
                    )}
                  >
                    +
                  </span>
                </button>
                {open ? (
                  <div className="border-t border-slate-200/80 px-5 py-4 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    {item.answer}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
