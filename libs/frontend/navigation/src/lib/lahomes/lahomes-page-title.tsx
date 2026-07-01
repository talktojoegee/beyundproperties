import Link from 'next/link';
import { ReactNode } from 'react';

export function LahomesPageTitle({
  title,
  breadcrumbs,
  actions,
}: {
  title: string;
  breadcrumbs?: { label: string; href?: string }[];
  actions?: ReactNode;
}) {
  return (
    <div className="row">
      <div className="col-12">
        <div className="page-title-box d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div>
            <h4 className="mb-0 fw-semibold">{title}</h4>
            {breadcrumbs && breadcrumbs.length > 0 && (
              <ol className="breadcrumb mb-0 mt-1">
                {breadcrumbs.map((crumb, index) => (
                  <li
                    key={`${crumb.label}-${index}`}
                    className={`breadcrumb-item${index === breadcrumbs.length - 1 ? ' active' : ''}`}
                  >
                    {crumb.href && index < breadcrumbs.length - 1 ? (
                      <Link href={crumb.href}>{crumb.label}</Link>
                    ) : (
                      crumb.label
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
          {actions ? <div className="d-flex gap-2">{actions}</div> : null}
        </div>
      </div>
    </div>
  );
}
