'use client';

import Link from 'next/link';
import { Building2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  fetchPlatformPublicSettings,
  type PlatformPublicSettings,
} from '../../lib/platform-public-settings';

export function AuthBrandLink({ className = '' }: { className?: string }) {
  const [settings, setSettings] = useState<PlatformPublicSettings | null>(null);

  useEffect(() => {
    void fetchPlatformPublicSettings().then(setSettings);
  }, []);

  const brandName = settings?.name || 'Workspace Engine';
  const logoUrl = settings?.logoUrl;

  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2.5 ${className}`.trim()}
    >
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={`${brandName} logo`}
          className="h-10 w-auto max-w-[160px] object-contain object-left"
        />
      ) : (
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
          <Building2 className="h-5 w-5" />
        </div>
      )}
      <span className="text-xl font-bold text-brand-600">{brandName}</span>
    </Link>
  );
}
