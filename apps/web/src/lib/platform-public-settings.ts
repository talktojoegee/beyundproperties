export type PlatformPublicSettings = {
  name: string;
  defaultCurrency: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  ogImageUrl: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  keywords: string | null;
  allowIndexing: boolean;
  contactPhone: string | null;
  contactEmail: string | null;
  contactAddress: string | null;
  socialTwitter: string | null;
  socialFacebook: string | null;
  socialInstagram: string | null;
  socialLinkedIn: string | null;
  socialYoutube: string | null;
  socialWhatsapp: string | null;
};

const EMPTY: PlatformPublicSettings = {
  name: 'Workspace Engine',
  defaultCurrency: 'NGN',
  logoUrl: null,
  faviconUrl: null,
  ogImageUrl: null,
  metaTitle: null,
  metaDescription: null,
  keywords: null,
  allowIndexing: true,
  contactPhone: null,
  contactEmail: null,
  contactAddress: null,
  socialTwitter: null,
  socialFacebook: null,
  socialInstagram: null,
  socialLinkedIn: null,
  socialYoutube: null,
  socialWhatsapp: null,
};

function normalizeSettings(payload: unknown): PlatformPublicSettings {
  const root =
    payload && typeof payload === 'object'
      ? ((payload as { data?: unknown }).data ?? payload)
      : null;
  if (!root || typeof root !== 'object') {
    return EMPTY;
  }
  const row = root as Record<string, unknown>;
  const text = (key: string) => {
    const value = row[key];
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  };
  return {
    name:
      typeof row.name === 'string' && row.name.trim()
        ? row.name.trim()
        : EMPTY.name,
    defaultCurrency:
      typeof row.defaultCurrency === 'string' && row.defaultCurrency.trim()
        ? row.defaultCurrency.trim().toUpperCase()
        : EMPTY.defaultCurrency,
    logoUrl: text('logoUrl'),
    faviconUrl: text('faviconUrl'),
    ogImageUrl: text('ogImageUrl'),
    metaTitle: text('metaTitle'),
    metaDescription: text('metaDescription'),
    keywords: text('keywords'),
    allowIndexing: row.allowIndexing !== false,
    contactPhone: text('contactPhone'),
    contactEmail: text('contactEmail'),
    contactAddress: text('contactAddress'),
    socialTwitter: text('socialTwitter'),
    socialFacebook: text('socialFacebook'),
    socialInstagram: text('socialInstagram'),
    socialLinkedIn: text('socialLinkedIn'),
    socialYoutube: text('socialYoutube'),
    socialWhatsapp: text('socialWhatsapp'),
  };
}

export async function fetchPlatformPublicSettings(): Promise<PlatformPublicSettings> {
  const base = process.env['NEXT_PUBLIC_API_URL'] ?? '/api/v1';
  try {
    const response = await fetch(
      `${base.replace(/\/$/, '')}/platform/settings`,
      {
        next: { revalidate: 300 },
      },
    );
    if (!response.ok) {
      return EMPTY;
    }
    return normalizeSettings(await response.json());
  } catch {
    return EMPTY;
  }
}

export function splitKeywords(keywords: string | null | undefined): string[] {
  if (!keywords?.trim()) return [];
  return keywords
    .split(/[,|]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function socialHref(
  kind:
    | 'twitter'
    | 'facebook'
    | 'instagram'
    | 'linkedin'
    | 'youtube'
    | 'whatsapp',
  value: string,
): string {
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const handle = trimmed.replace(/^@/, '');
  switch (kind) {
    case 'twitter':
      return `https://x.com/${handle}`;
    case 'facebook':
      return `https://facebook.com/${handle}`;
    case 'instagram':
      return `https://instagram.com/${handle}`;
    case 'linkedin':
      return handle.includes('/')
        ? `https://linkedin.com/${handle}`
        : `https://linkedin.com/company/${handle}`;
    case 'youtube':
      return handle.startsWith('@') ||
        handle.startsWith('c/') ||
        handle.startsWith('channel/')
        ? `https://youtube.com/${handle}`
        : `https://youtube.com/@${handle}`;
    case 'whatsapp': {
      const digits = handle.replace(/[^\d]/g, '');
      return digits
        ? `https://wa.me/${digits}`
        : `https://wa.me/${encodeURIComponent(handle)}`;
    }
    default:
      return trimmed;
  }
}
