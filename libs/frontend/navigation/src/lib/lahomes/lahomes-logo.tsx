import Link from 'next/link';

function BrandIcon({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const avatarClass = size === 'sm' ? 'avatar-sm' : 'avatar-md';
  const fontClass = size === 'sm' ? '' : 'fs-18';

  return (
    <span className={`${avatarClass} d-inline-flex flex-shrink-0`}>
      <span
        className={`avatar-title bg-primary text-white rounded fw-semibold ${fontClass}`}
      >
        SP
      </span>
    </span>
  );
}

/** Sidebar brand — single mark + name (dark menu). Do not use logo-lg on text (template clips it). */
export function LahomesSidebarBrand({
  href = '/dashboard',
}: {
  href?: string;
}) {
  return (
    <div className="logo-box saas-sidebar-brand-box">
      <Link
        href={href}
        className="saas-sidebar-brand text-decoration-none d-flex align-items-center"
      >
        <BrandIcon size="sm" />
        <span className="saas-brand-name fw-semibold">Workspace Engine</span>
      </Link>
    </div>
  );
}

export function LahomesAuthLogo({ href = '/' }: { href?: string }) {
  return (
    <div className="mx-auto mb-4 text-center auth-logo">
      <Link href={href} className="logo-dark text-decoration-none">
        <BrandIcon />
        <div className="fw-bold text-dark mt-2 fs-16">Workspace Engine</div>
      </Link>
      <Link href={href} className="logo-light text-decoration-none">
        <BrandIcon />
        <div className="fw-bold text-white mt-2 fs-16">Workspace Engine</div>
      </Link>
    </div>
  );
}
