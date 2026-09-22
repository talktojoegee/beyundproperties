import type {
  ThumbnailAssetInput,
  ThumbnailAssetPlan,
  ThumbnailImageRoute,
} from '../contracts/dai-thumbnail-director.contract';

/** Content assets that must reach the image model (handoff MODEL_ROUTING / ASSET_HANDLING). */
const CONTENT_ROLES = new Set([
  'main_visual',
  'person',
  'product',
  'object',
  'logo',
]);

const ROLE_ORDER: Record<string, number> = {
  main_visual: 0,
  person: 1,
  product: 2,
  object: 3,
  logo: 4,
};

/**
 * Route by whether a supplied asset must appear in artwork.
 * Reference thumbnails are guidance-only and never force edit alone.
 * Logo / person / product / object / main_visual do force edit so fal receives their bytes.
 */
export function resolveImageRoute(params: {
  sourceMode: 'create_from_idea' | 'start_with_image';
  assets: Array<
    Pick<
      ThumbnailAssetInput,
      'role' | 'mustAppear' | 'mustPreserveIdentity' | 'mustPreserveGeometry'
    >
  >;
  assetPlan?: Array<
    Pick<
      ThumbnailAssetPlan,
      'role' | 'mustAppear' | 'mustPreserveIdentity' | 'mustPreserveGeometry'
    >
  >;
}): ThumbnailImageRoute {
  const records = params.assetPlan?.length ? params.assetPlan : params.assets;

  if (
    params.sourceMode === 'start_with_image' &&
    records.some((asset) => asset.role === 'main_visual')
  ) {
    return 'edit';
  }

  const mustRenderInArtwork = records.some((asset) => {
    if (asset.role === 'reference_thumbnail') return false;
    if (!CONTENT_ROLES.has(asset.role)) return false;
    if (asset.mustAppear === false) return false;
    if (asset.role === 'main_visual') return true;
    if (asset.role === 'logo') return true;
    if (asset.mustPreserveIdentity || asset.mustPreserveGeometry) return true;
    if (asset.role === 'person' || asset.role === 'product') return true;
    return asset.mustAppear === true;
  });

  return mustRenderInArtwork ? 'edit' : 'text_to_image';
}

/**
 * Ordered fal image_urls for content assets.
 * Includes logo (required for integrated typography path — Sharp logo overlay is fallback-only).
 * Excludes reference_thumbnail (design guidance only; described in the prompt, not as edit pixels).
 */
export function collectRendererImageUrls(params: {
  assets: Array<{ role: string; url?: string; mustAppear?: boolean }>;
}): string[] {
  const candidates = params.assets
    .filter((asset) => {
      const url = asset.url?.trim();
      if (!url) return false;
      if (asset.role === 'reference_thumbnail') return false;
      if (!CONTENT_ROLES.has(asset.role)) return false;
      if (asset.mustAppear === false) return false;
      return true;
    })
    .sort((a, b) => (ROLE_ORDER[a.role] ?? 50) - (ROLE_ORDER[b.role] ?? 50));

  const urls: string[] = [];
  for (const asset of candidates) {
    const url = asset.url!.trim();
    if (!urls.includes(url)) urls.push(url);
  }
  return urls;
}

/** Role map text aligned 1:1 with collectRendererImageUrls order. */
export function buildAssetRoleMapPrompt(params: {
  assets: Array<{
    role: string;
    url?: string;
    mustAppear?: boolean;
    assetId?: string;
  }>;
  includeReferenceGuidance?: boolean;
}): string {
  const lines: string[] = [];
  let index = 1;

  const ordered = params.assets
    .filter((asset) => {
      const url = asset.url?.trim();
      if (!url) return false;
      if (asset.role === 'reference_thumbnail') return false;
      if (!CONTENT_ROLES.has(asset.role)) return false;
      if (asset.mustAppear === false) return false;
      return true;
    })
    .sort((a, b) => (ROLE_ORDER[a.role] ?? 50) - (ROLE_ORDER[b.role] ?? 50));

  const seen = new Set<string>();
  for (const asset of ordered) {
    const url = asset.url!.trim();
    if (seen.has(url)) continue;
    seen.add(url);
    lines.push(roleInstruction(index++, asset.role, asset.assetId));
  }

  if (params.includeReferenceGuidance) {
    lines.push(
      'REFERENCE THUMBNAIL (if described separately) is design guidance only. ' +
        'Use abstract composition, hierarchy, and energy signals. Do not copy subjects, logos, headline, branding, or exact layout.',
    );
  }

  if (!lines.length) return '';
  return `REFERENCE IMAGE ROLES (image_urls order matches these indices): ${lines.join(' ')}`;
}

function roleInstruction(
  index: number,
  role: string,
  assetId?: string,
): string {
  const id = assetId ? ` (asset ${assetId})` : '';
  switch (role) {
    case 'main_visual':
      return `Image ${index}${id}: MAIN VISUAL. Authoritative primary scene/subject — preserve identity and design around it.`;
    case 'person':
      return `Image ${index}${id}: PERSON. Preserve recognizable identity, face, skin tone, and defining features. Place as primary or clearly supporting human subject — never downgrade to atmosphere.`;
    case 'product':
      return `Image ${index}${id}: PRODUCT. Preserve recognizable product identity/details with deliberate visible placement — featured item, not background clutter.`;
    case 'object':
      return `Image ${index}${id}: OBJECT. Supporting prop that MUST remain visibly represented. Do NOT silently reduce it to mood, texture, or atmosphere.`;
    case 'logo':
      return (
        `Image ${index}${id}: LOGO. Use the ACTUAL uploaded logo artwork in a subordinate branding corner on a contrasting backing. ` +
        'Keep it recognizable, fully visible, undistorted, and unclipped. ' +
        'A pale/white/transparent logo may look blank against light backgrounds — do NOT infer absence. ' +
        'Never invent initials, creator wordmarks, or substitute a different brand.'
      );
    default:
      return `Image ${index}${id}: CONTENT ASSET role=${role}. Preserve identity and keep visibly present.`;
  }
}
