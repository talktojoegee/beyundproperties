import type { Metadata } from 'next';
import { agents } from '../../components/desk/catalog';
import { SiteFrame } from '../../components/desk/site-frame';
import { PageIntro } from '../../components/desk/ui';

export const metadata: Metadata = { title: 'People — Beyund' };

export default function AgentsPage() {
  return (
    <SiteFrame>
      <PageIntro
        kicker="People"
        title="Four names. That is the desk."
        lede="Call the person whose work matches the question. You will not be handed around a queue."
      />
      <div className="mx-auto grid max-w-6xl gap-5 px-5 pb-16 md:grid-cols-2 md:px-8">
        {agents.map((agent) => (
          <article
            key={agent.id}
            className="rounded-3xl bg-paper p-6 ring-1 ring-line"
          >
            <h2 className="font-serif text-3xl">{agent.name}</h2>
            <p className="text-sm text-orange-deep">{agent.role}</p>
            <p className="mt-3 text-muted">{agent.bio}</p>
            <p className="mt-4 text-sm text-ink-soft">{agent.focus}</p>
            <p className="mt-2 text-sm">
              <a
                href={`mailto:${agent.email}`}
                className="hover:text-orange-deep"
              >
                {agent.email}
              </a>
            </p>
            <p className="text-sm">{agent.phone}</p>
          </article>
        ))}
      </div>
    </SiteFrame>
  );
}
