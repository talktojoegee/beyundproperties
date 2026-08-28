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
          eyebrow="Built for real businesses"
          title="Built Around Your Business — Not the Other Way Around."
          description="Whether you're running a growing business, professional organization, enterprise team, or multi-department operation, your workspace adapts to how you work."
        />

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            'Flexible workflows and approval chains',
            'Role-based access across teams',
            'Multi-user organization workspaces',
            'Centralized business information',
            'Modular addons you control',
            'Scales from small teams to structured operations',
          ].map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-slate-200/80 bg-white/70 px-4 py-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-200"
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
  const steps = [
    'Employee',
    'Manager',
    'Department Head',
    'Finance',
    'Final Approval',
  ];

  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading
              align="left"
              eyebrow="Workflows"
              title="Turn Business Processes Into Simple Workflows."
              description="Create approval processes that move requests from one authorized officer to the next until the final decision is made — with accountability, transparency, and a complete audit trail."
            />
            <ul className="mt-6 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {[
                'Purchase approvals',
                'Expense claims',
                'Leave requests',
                'Payment requests',
                'Administrative requests',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-brand-600" />
                  {item}
                </li>
              ))}
            </ul>
            <MarketingCtaLink href="/register" className="mt-6">
              Automate your workflows
              <ArrowRight className="h-4 w-4" />
            </MarketingCtaLink>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white/80 p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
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
              Route requests through the right people, enforce authorization
              limits, and keep every decision traceable — without email chains
              or manual follow-ups.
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
        <div className="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-gradient-to-br from-slate-900 via-slate-900 to-brand-950 p-8 text-white shadow-2xl dark:border-slate-800 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
                <Bot className="h-3.5 w-3.5" />
                AI Assistant
              </div>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Your Business, With an AI Assistant.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
                Ask questions about your workspace, discover insights, get help
                navigating modules, and surface trends without leaving your
                flow. Sensitive actions respect your permissions and
                confirmation settings.
              </p>
              <MarketingCtaLink
                href="/register"
                variant="inverse"
                className="mt-6"
              >
                Explore AI capabilities
                <ArrowRight className="h-4 w-4" />
              </MarketingCtaLink>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
              <p className="text-xs uppercase tracking-wider text-slate-400">
                Example prompts
              </p>
              <div className="mt-3 space-y-2 text-sm text-slate-200">
                <p>&quot;Which leases are due for renewal this month?&quot;</p>
                <p>
                  &quot;Summarize open workflow approvals for finance.&quot;
                </p>
                <p>&quot;What shipments are delayed in Lagos today?&quot;</p>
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
          <div className="rounded-3xl border border-slate-200/80 bg-white/80 p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Operations dashboard
              </p>
              <LineChart className="h-4 w-4 text-brand-600" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['Occupancy', '92%'],
                ['Collections', '₦8.2M'],
                ['Open tasks', '47'],
                ['Approvals', '12'],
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
            title="Turn Business Data Into Decisions."
            description="See what's happening across your organization without digging through spreadsheets or disconnected systems — with dashboards, reports, and operational KPIs."
          />
        </div>
      </div>
    </section>
  );
}

export function IntegrationsSection() {
  const items = [
    'Paystack payments (NGN checkout)',
    'Email notifications and templates',
    'Bulk SMS wallet and delivery tracking',
    'Public parcel tracking links',
    'Role-based API access across modules',
  ];

  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Connected business"
          title="Connect the tools your business already relies on"
          description="Payments, messaging, notifications, and operational workflows work together inside one workspace."
        />
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-slate-200/80 bg-white/70 px-4 py-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-200"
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
          <div className="rounded-3xl border border-slate-200/80 bg-white/80 p-6 dark:border-slate-800 dark:bg-slate-900/60 lg:col-span-1">
            <ShieldCheck className="h-6 w-6 text-brand-600" />
            <h2 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
              Your Business Data. Your Control.
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Tenant-isolated workspaces, role-based permissions, secure
              authentication, and audit trails help your team work confidently.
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
                text: 'Each workspace keeps its users, addons, and data scoped.',
              },
              {
                icon: ShieldCheck,
                title: 'Audit-friendly workflows',
                text: 'Track approvals and operational changes across modules.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200/80 bg-white/70 p-5 dark:border-slate-800 dark:bg-slate-900/50"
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
