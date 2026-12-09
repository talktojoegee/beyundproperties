export type LandingAddonPrice = {
  slug: string;
  name: string;
  price: number;
  isCore: boolean;
};

/**
 * Live addon prices from admin catalog (public, no auth).
 * Falls back to [] so the landing page can use seed prices.
 */
export async function fetchLandingAddonPrices(): Promise<LandingAddonPrice[]> {
  const base = process.env['NEXT_PUBLIC_API_URL'] ?? '/api/v1';
  try {
    const response = await fetch(
      `${base.replace(/\/$/, '')}/platform/addons/public`,
      { next: { revalidate: 300 } },
    );
    if (!response.ok) {
      return [];
    }
    const payload = await response.json();
    const rows = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
        ? payload.data
        : [];

    return rows
      .map((row: Record<string, unknown>) => {
        const slug = typeof row.slug === 'string' ? row.slug : '';
        if (!slug) return null;
        return {
          slug,
          name: typeof row.name === 'string' ? row.name : slug,
          price: Number(row.price) || 0,
          isCore: Boolean(row.isCore),
        } satisfies LandingAddonPrice;
      })
      .filter((row): row is LandingAddonPrice => row != null);
  } catch {
    return [];
  }
}
