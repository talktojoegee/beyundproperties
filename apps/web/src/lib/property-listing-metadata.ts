export type ListingAssignedAgent = {
  name: string;
  email?: string;
  phone?: string;
  title?: string;
};

export type ListingInspectionSlot = {
  id: string;
  label: string;
  startsAt: string;
  durationMinutes?: number;
  notes?: string;
};

export type ListingVideo = {
  id: string;
  url: string;
  title?: string;
};

export type PropertyListingMetadata = {
  virtualTourUrl?: string;
  videos?: ListingVideo[];
  assignedAgent?: ListingAssignedAgent;
  inspectionSlots?: ListingInspectionSlot[];
};

function createId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function parseListingMetadata(
  metadata: Record<string, unknown> | null | undefined,
): PropertyListingMetadata {
  if (!metadata || typeof metadata !== 'object') {
    return {};
  }

  const virtualTourUrl =
    typeof metadata.virtualTourUrl === 'string'
      ? metadata.virtualTourUrl
      : undefined;

  const videos = Array.isArray(metadata.videos)
    ? metadata.videos
        .filter(
          (item): item is ListingVideo =>
            typeof item === 'object' &&
            item !== null &&
            typeof (item as ListingVideo).id === 'string' &&
            typeof (item as ListingVideo).url === 'string',
        )
        .map((item) => ({
          id: item.id,
          url: item.url,
          title: typeof item.title === 'string' ? item.title : undefined,
        }))
    : [];

  const assignedAgent =
    metadata.assignedAgent &&
    typeof metadata.assignedAgent === 'object' &&
    typeof (metadata.assignedAgent as ListingAssignedAgent).name === 'string'
      ? {
          name: (metadata.assignedAgent as ListingAssignedAgent).name,
          email:
            typeof (metadata.assignedAgent as ListingAssignedAgent).email ===
            'string'
              ? (metadata.assignedAgent as ListingAssignedAgent).email
              : undefined,
          phone:
            typeof (metadata.assignedAgent as ListingAssignedAgent).phone ===
            'string'
              ? (metadata.assignedAgent as ListingAssignedAgent).phone
              : undefined,
          title:
            typeof (metadata.assignedAgent as ListingAssignedAgent).title ===
            'string'
              ? (metadata.assignedAgent as ListingAssignedAgent).title
              : undefined,
        }
      : undefined;

  const inspectionSlots = Array.isArray(metadata.inspectionSlots)
    ? metadata.inspectionSlots
        .filter(
          (item): item is ListingInspectionSlot =>
            typeof item === 'object' &&
            item !== null &&
            typeof (item as ListingInspectionSlot).id === 'string' &&
            typeof (item as ListingInspectionSlot).label === 'string' &&
            typeof (item as ListingInspectionSlot).startsAt === 'string',
        )
        .map((item) => ({
          id: item.id,
          label: item.label,
          startsAt: item.startsAt,
          durationMinutes:
            typeof item.durationMinutes === 'number'
              ? item.durationMinutes
              : undefined,
          notes: typeof item.notes === 'string' ? item.notes : undefined,
        }))
    : [];

  return {
    virtualTourUrl,
    videos,
    assignedAgent,
    inspectionSlots,
  };
}

export function mergeListingMetadata(
  current: Record<string, unknown> | null | undefined,
  patch: Partial<PropertyListingMetadata>,
): Record<string, unknown> {
  const parsed = parseListingMetadata(current);
  return {
    ...(current ?? {}),
    ...parsed,
    ...patch,
  };
}

export function createListingVideo(url: string, title?: string): ListingVideo {
  return {
    id: createId(),
    url,
    title,
  };
}

export function createInspectionSlot(
  label: string,
  startsAt: string,
  durationMinutes = 60,
): ListingInspectionSlot {
  return {
    id: createId(),
    label,
    startsAt,
    durationMinutes,
  };
}

export function getVideoEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');

    if (host === 'youtu.be') {
      return `https://www.youtube.com/embed/${parsed.pathname.slice(1)}`;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const videoId = parsed.searchParams.get('v');
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}`;
      }
    }

    if (host === 'vimeo.com') {
      const id = parsed.pathname.split('/').filter(Boolean).pop();
      if (id) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }

    if (host.includes('matterport.com')) {
      return url;
    }

    if (/\.(mp4|webm|ogg)(\?|$)/i.test(parsed.pathname)) {
      return url;
    }
  } catch {
    return null;
  }

  return null;
}

export function getListingShareUrl(listingId: string): string {
  if (typeof window === 'undefined') {
    return `/listings/${listingId}`;
  }
  return `${window.location.origin}/listings/${listingId}`;
}

export function getExpiryProgress(
  publishedAt: string | null,
  expiresAt: string | null,
): number | null {
  if (!expiresAt) {
    return null;
  }

  const end = new Date(expiresAt).getTime();
  const start = publishedAt
    ? new Date(publishedAt).getTime()
    : end - 30 * 24 * 60 * 60 * 1000;
  const now = Date.now();

  if (end <= start) {
    return 100;
  }

  return Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
}

export function formatInspectionSlot(when: string, durationMinutes = 60): string {
  const start = new Date(when);
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
  const date = start.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const time = `${start.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })} – ${end.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
  return `${date} · ${time}`;
}
