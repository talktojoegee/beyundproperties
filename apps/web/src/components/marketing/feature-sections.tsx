import {
  ArrowRight,
  Bot,
  Building2,
  GitBranch,
  LineChart,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { MarketingCtaLink } from './marketing-cta-link';
import { SectionHeading } from './section-heading';

export function BusinessFitSection() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Built for real estate"
          title="Built around how property businesses work."
          description="Whether you manage one block or a multi-estate portfolio, your workspace adapts to landlords, agencies, developers, and on-site teams."
        />

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            'Portfolio, tenancy, and ownership in one record model',
            'Role-based access for managers, agents, and finance',
            'Multi-user company workspaces',
            'Tenant portal for rent and renewals',
            'CRM leads linked to listings and deals',
            'Scales from a single building to multi-site ops',
          ].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function WorkflowShowcase() {
  const steps = ['Lead', 'Viewing', 'Lease', 'Move-in', 'Collections'];

  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading
              align="left"
              eyebrow="Property workflows"
              title="From inquiry to occupied unit — without the chaos."
              description="Move prospects and tenants through a clear path: listing interest, viewing, lease, move-in, and rent — with accountability and a complete audit trail."
            />
            <ul className="mt-6 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {[
                'Lead follow-ups in CRM',
                'Lease renewals',
                'Rent reminders & invoices',
                'Ownership allocations',
                'Agent commission tracking',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-brand-600" />
                  {item}
                </li>
              ))}
            </ul>
            <MarketingCtaLink href="/register" className="mt-6">
              Streamline property ops
              <ArrowRight className="h-4 w-4" />
            </MarketingCtaLink>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-2">
              {steps.map((step, index) => (
                <div key={step} className="flex items-center gap-2">
                  <div className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {step}
                  </div>
                  {index < steps.length - 1 ? (
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  ) : null}
                </div>
              ))}
            </div>
            <p className="mt-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Keep agents, managers, and finance on the same timeline so units
              fill faster and rent stays visible — without email chains or
              scattered spreadsheets.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function AIShowcase() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:border-slate-700 dark:text-slate-300">
                <Bot className="h-3.5 w-3.5" />
                AI Assistant
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                Your portfolio, with an AI assistant.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                Ask about occupancy, renewals, and rent performance — surface
                insights and navigate property data without leaving your flow.
                Sensitive actions still respect your permissions.
              </p>
              <MarketingCtaLink href="/register" className="mt-6">
                Explore AI for property
                <ArrowRight className="h-4 w-4" />
              </MarketingCtaLink>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-800/50">
              <p className="text-xs uppercase tracking-wider text-slate-500">
                Example prompts
              </p>
              <div className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-200">
                <p>&quot;Which leases are due for renewal this month?&quot;</p>
                <p>&quot;Show vacant units in Lekki with 3+ bedrooms.&quot;</p>
                <p>&quot;Who still owes rent for March?&quot;</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function AnalyticsShowcase() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Portfolio dashboard
              </p>
              <LineChart className="h-4 w-4 text-brand-600" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['Occupancy', '92%'],
                ['Collections', '₦8.2M'],
                ['Vacant units', '4'],
                ['Renewals due', '6'],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60"
                >
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <SectionHeading
            align="left"
            eyebrow="Reporting"
            title="Turn property data into decisions."
            description="See occupancy, collections, and vacancies without digging through spreadsheets — with dashboards and KPIs built for real estate."
          />
        </div>
      </div>
    </section>
  );
}

export function IntegrationsSection() {
  const items = [
    'Paystack payments for rent & invoices',
    'Email & SMS rent reminders',
    'Bulk SMS to tenants and leads',
    'Tenant portal for pay & renew',
    'Role-based access across property modules',
  ];

  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Connected property ops"
          title="Connect payments, messaging, and your tenant portal"
          description="Collections, reminders, and tenant self-service work together inside one property workspace."
        />
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div
              key={item}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SecuritySection() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-1">
            <ShieldCheck className="h-6 w-6 text-brand-600" />
            <h2 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
              Your portfolio data. Your control.
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Company-isolated workspaces, role-based permissions, secure
              authentication, and audit trails keep property records safe.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
            {[
              {
                icon: Lock,
                title: 'Role-based access',
                text: 'Control who can view, approve, or change records.',
              },
              {
                icon: Users,
                title: 'Organization workspaces',
                text: 'Separate business data per organization with centralized admin.',
              },
              {
                icon: Building2,
                title: 'Tenant isolation',
                text: 'Each workspace keeps its users, modules, and data scoped.',
              },
              {
                icon: ShieldCheck,
                title: 'Audit-friendly workflows',
                text: 'Track approvals and operational changes across modules.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <item.icon className="h-5 w-5 text-brand-600" />
                <h3 className="mt-3 font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
