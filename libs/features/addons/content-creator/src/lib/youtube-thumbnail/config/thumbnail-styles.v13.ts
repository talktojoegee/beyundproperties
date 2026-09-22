/**
 * DaiStudio Thumbnail Designer v1.3 — nine backend style profiles.
 * UI labels match prototype-ui; Director keys remain the v2.2 compact set via mapping.
 */

export const THUMBNAIL_STYLE_V13 = [
  'Bold Viral',
  'Face Reaction',
  'Clean Premium',
  'Business Authority',
  'Educational Explainer',
  'Dramatic Story',
  'Luxury / Cinematic',
  'Product Focus',
  'Comparison / Before-After',
] as const;

export type ThumbnailStyleV13 = (typeof THUMBNAIL_STYLE_V13)[number];

/** Legacy V1.2 UI labels still accepted from existing clients. */
export const THUMBNAIL_STYLE_ALIASES: Record<string, ThumbnailStyleV13> = {
  'Bold & Viral': 'Bold Viral',
  'Bold Viral': 'Bold Viral',
  'Face Reaction': 'Face Reaction',
  'Clean & Premium': 'Clean Premium',
  'Clean Premium': 'Clean Premium',
  'Business Authority': 'Business Authority',
  Educational: 'Educational Explainer',
  'Educational Explainer': 'Educational Explainer',
  'Dramatic Story': 'Dramatic Story',
  Cinematic: 'Luxury / Cinematic',
  'Luxury / Cinematic': 'Luxury / Cinematic',
  'Product Focus': 'Product Focus',
  'Comparison / Before-After': 'Comparison / Before-After',
};

export type ThumbnailStyleProfile = {
  designIntent: string;
  textTreatment: string;
  compositionBias: string;
  finishing: string;
  prompt: string;
  directorKey: 'bold_viral' | 'clean_premium' | 'cinematic' | 'educational';
};

export const THUMBNAIL_STYLE_PROFILES: Record<
  ThumbnailStyleV13,
  ThumbnailStyleProfile
> = {
  'Bold Viral': {
    designIntent: 'High CTR, oversized type, exaggerated contrast',
    textTreatment: 'heavy display / high contrast / loud emphasis',
    compositionBias: 'big headline + strong focal subject',
    finishing: 'glow, punch, energetic framing',
    prompt:
      'Bold viral packaging: punchy saturation, oversized hierarchy, strong contrast and confident scale without cartoon clutter.',
    directorKey: 'bold_viral',
  },
  'Face Reaction': {
    designIntent: 'Emotion-first clickability',
    textTreatment: 'punchy text with strong facial support',
    compositionBias: 'face-led composition with tight crop',
    finishing: 'expression focus and bold hierarchy',
    prompt:
      'Face-reaction packaging: expression-led tight crop, punchy supporting type, clear facial focus and emotional readability.',
    directorKey: 'bold_viral',
  },
  'Clean Premium': {
    designIntent: 'Elegant, modern, high-trust',
    textTreatment: 'clean typography and calm hierarchy',
    compositionBias: 'spacious layout with premium balance',
    finishing: 'minimal graphic noise and polished spacing',
    prompt:
      'Clean premium packaging: restrained palette, refined contrast, generous negative space and polished high-production finish.',
    directorKey: 'clean_premium',
  },
  'Business Authority': {
    designIntent: 'Credible, expert, executive',
    textTreatment: 'editorial authority typography',
    compositionBias: 'professional subject and structured layout',
    finishing: 'serious tone and clean contrast',
    prompt:
      'Business authority packaging: credible editorial tone, structured hierarchy, professional subject treatment and clean contrast.',
    directorKey: 'clean_premium',
  },
  'Educational Explainer': {
    designIntent: 'Fast comprehension',
    textTreatment: 'clarity-first text grouping',
    compositionBias: 'explanatory layout with readable blocks',
    finishing: 'clear hierarchy and low confusion',
    prompt:
      'Educational explainer packaging: clarity-first hierarchy, organised visual blocks, trustworthy emphasis without sensationalism.',
    directorKey: 'educational',
  },
  'Dramatic Story': {
    designIntent: 'Narrative tension and intrigue',
    textTreatment: 'cinematic display text',
    compositionBias: 'story scene + emotional focal point',
    finishing: 'dramatic lighting and strong mood',
    prompt:
      'Dramatic story packaging: narrative tension, emotional focal point, cinematic contrast and intrigue without poster clutter.',
    directorKey: 'cinematic',
  },
  'Luxury / Cinematic': {
    designIntent: 'Refined, aspirational, filmic',
    textTreatment: 'elegant display typography',
    compositionBias: 'cinematic framing and atmospheric balance',
    finishing: 'subtle richness, prestige and polish',
    prompt:
      'Luxury cinematic packaging: film-like lighting, atmospheric depth, elegant typography and premium colour grading.',
    directorKey: 'cinematic',
  },
  'Product Focus': {
    designIntent: 'Product-first selling thumbnail',
    textTreatment: 'supportive, bold utility text',
    compositionBias: 'hero product with secondary message',
    finishing: 'feature emphasis and clean spotlighting',
    prompt:
      'Product-focus packaging: hero product dominance, clean spotlighting, bold supportive text and uncluttered selling hierarchy.',
    directorKey: 'educational',
  },
  'Comparison / Before-After': {
    designIntent: 'Instant contrast and transformation',
    textTreatment: 'split hierarchy / contrast cues',
    compositionBias: 'before-vs-after or compare format',
    finishing: 'clear division and visual difference',
    prompt:
      'Comparison packaging: clear before/after or A/B division, high-contrast split hierarchy and instant transformation read.',
    directorKey: 'bold_viral',
  },
};

export function normalizeThumbnailStyle(raw: string): ThumbnailStyleV13 {
  const mapped = THUMBNAIL_STYLE_ALIASES[raw.trim()];
  if (mapped) return mapped;
  if ((THUMBNAIL_STYLE_V13 as readonly string[]).includes(raw.trim())) {
    return raw.trim() as ThumbnailStyleV13;
  }
  return 'Bold Viral';
}

export function resolveStyleProfile(raw: string): ThumbnailStyleProfile {
  return THUMBNAIL_STYLE_PROFILES[normalizeThumbnailStyle(raw)];
}
