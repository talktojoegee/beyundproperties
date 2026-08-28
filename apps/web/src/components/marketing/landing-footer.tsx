import Link from 'next/link';

const FOOTER_COLUMNS = [
  {
    title: 'Product',
    links: [
      { href: '#features', label: 'Features' },
      { href: '#addons', label: 'Addons' },
      { href: '#pricing', label: 'Pricing' },
      { href: '#faq', label: 'FAQ' },
    ],
  },
  {
    title: 'Solutions',
    links: [
      { href: '#solutions', label: 'Use cases' },
      { href: '#addons', label: 'Property' },
      { href: '#addons', label: 'Logistics' },
      { href: '#addons', label: 'Finance & HR' },
    ],
  },
  {
    title: 'Account',
    links: [
      { href: '/register', label: 'Get started' },
      { href: '/login', label: 'Log in' },
      { href: '/forgot-password', label: 'Forgot password' },
    ],
  },
] as const;

export function LandingFooter() {
  return (
    <footer className="border-t border-slate-200/80 bg-white/60 py-12 dark:border-slate-800 dark:bg-slate-950/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-lg font-bold text-slate-900 dark:text-white">
              SaaS Properties
            </p>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              One modular platform for business operations. Pay for what you
              use. Grow without switching systems.
            </p>
          </div>
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {column.title}
              </p>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={`${column.title}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="text-sm text-slate-600 transition hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-300"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 border-t border-slate-200/80 pt-6 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
          © {new Date().getFullYear()} SaaS Properties. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
