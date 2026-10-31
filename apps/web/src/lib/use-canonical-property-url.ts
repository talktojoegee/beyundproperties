'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

export function useCanonicalPropertyUrl(property?: { slug?: string | null }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!property?.slug) {
      return;
    }

    const match = pathname.match(
      /^\/(?:dashboard\/)?properties\/([^/]+)(\/.*)?$/,
    );
    if (!match) {
      return;
    }

    const currentKey = match[1];
    const rest = match[2] ?? '';
    if (currentKey === property.slug && pathname.startsWith('/properties/')) {
      return;
    }

    router.replace(`/properties/${property.slug}${rest}`);
  }, [pathname, property?.slug, router]);
}
