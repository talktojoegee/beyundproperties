import type {
  BrandFontSnapshot,
  DirectorCompositorPlanV24Like,
  DirectorTextLayerPlanV24,
  PercentBox,
  ResolvedTextStyle,
  ThumbnailOutputStyle,
  ThumbnailTextRole,
} from './thumbnail-compositor.types.v2_4';

/**
 * IMPORTANT: map these keys only to fonts actually installed/licensed on DAI servers.
 * No runtime font downloading. No arbitrary font family from Claude.
 */
const DAI_FONT_REGISTRY: Record<string, string> = {
  DAI_DISPLAY_HEAVY: process.env.DAI_FONT_DISPLAY_HEAVY || 'Arial Black',
  DAI_DISPLAY_CONDENSED:
    process.env.DAI_FONT_DISPLAY_CONDENSED || 'Arial Narrow',
  DAI_SANS_BOLD: process.env.DAI_FONT_SANS_BOLD || 'Arial',
  DAI_SANS_SEMIBOLD: process.env.DAI_FONT_SANS_SEMIBOLD || 'Arial',
  DAI_PREMIUM_BOLD: process.env.DAI_FONT_PREMIUM_BOLD || 'Arial',
  DAI_PREMIUM_MEDIUM: process.env.DAI_FONT_PREMIUM_MEDIUM || 'Arial',
  DAI_CINEMATIC: process.env.DAI_FONT_CINEMATIC || 'Arial Narrow',
  DAI_CINEMATIC_META: process.env.DAI_FONT_CINEMATIC_META || 'Arial',
  DAI_BADGE_BOLD: process.env.DAI_FONT_BADGE_BOLD || 'Arial Black',
};

const HEADLINE_FONT: Record<ThumbnailOutputStyle, string> = {
  bold_viral: 'DAI_DISPLAY_HEAVY',
  clean_premium: 'DAI_PREMIUM_BOLD',
  cinematic: 'DAI_CINEMATIC',
  educational: 'DAI_SANS_BOLD',
};

const META_FONT: Record<ThumbnailOutputStyle, string> = {
  bold_viral: 'DAI_SANS_SEMIBOLD',
  clean_premium: 'DAI_PREMIUM_MEDIUM',
  cinematic: 'DAI_CINEMATIC_META',
  educational: 'DAI_SANS_SEMIBOLD',
};

const STYLE_ACCENT: Record<ThumbnailOutputStyle, string> = {
  bold_viral: '#FFD400',
  cinematic: '#F4C36A',
  clean_premium: '#D9C7A3',
  educational: '#59C3FF',
};

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function brandEnabled(brand?: BrandFontSnapshot | null): boolean {
  return Boolean(brand && brand.enabled !== false);
}

export function normalizeHeadline(value: string): string {
  return value.normalize('NFKC').replace(/\s+/g, ' ').trim();
}

function allKnownFontKeys(brand?: BrandFontSnapshot | null): Set<string> {
  return new Set([
    ...Object.keys(DAI_FONT_REGISTRY),
    ...Object.keys(brand?.fontFamiliesByKey || {}),
  ]);
}

function isBrandAllowed(
  fontKey: string,
  brand?: BrandFontSnapshot | null,
): boolean {
  if (!brandEnabled(brand)) return false;
  const allowed = brand?.allowedFontKeys || [];
  return allowed.length === 0
    ? Boolean(brand?.fontFamiliesByKey?.[fontKey])
    : allowed.includes(fontKey);
}

export function resolveFontKeyV24(params: {
  style: ThumbnailOutputStyle;
  role: ThumbnailTextRole;
  requested?: string | null;
  brand?: BrandFontSnapshot | null;
}): string {
  const { style, role, requested, brand } = params;
  const known = allKnownFontKeys(brand);
  const isHeadline = role === 'headline';

  if (brandEnabled(brand)) {
    const preferred = isHeadline
      ? brand?.preferredHeadlineFontKey || brand?.preferredFontKey
      : brand?.preferredBylineFontKey;
    if (preferred && known.has(preferred) && isBrandAllowed(preferred, brand))
      return preferred;

    if (requested && known.has(requested) && isBrandAllowed(requested, brand))
      return requested;
  }

  // BrandVault OFF or no valid brand font: deterministic DAI style fallback.
  if (requested && DAI_FONT_REGISTRY[requested]) return requested;
  if (role === 'badge') return 'DAI_BADGE_BOLD';
  return isHeadline ? HEADLINE_FONT[style] : META_FONT[style];
}

export function resolveFontFamilyV24(
  fontKey: string,
  brand?: BrandFontSnapshot | null,
): string {
  if (brandEnabled(brand) && brand?.fontFamiliesByKey?.[fontKey]) {
    return brand.fontFamiliesByKey[fontKey];
  }
  return DAI_FONT_REGISTRY[fontKey] || DAI_FONT_REGISTRY.DAI_SANS_BOLD;
}

export function findLayerPlan(
  plan: DirectorCompositorPlanV24Like,
  role: ThumbnailTextRole,
): DirectorTextLayerPlanV24 | undefined {
  return plan.textLayers?.find((l) => l.role === role);
}

/** v2.4 numeric first; v2.2 prose bounds only as a migration fallback. */
export function resolveHeadlineBoxV24(
  plan: DirectorCompositorPlanV24Like,
  style: ThumbnailOutputStyle,
  aspectRatio: '16:9' | '9:16',
): PercentBox {
  const layer = findLayerPlan(plan, 'headline');
  if (layer?.textBox) return sanitizeBox(layer.textBox);
  if (plan.textBox) return sanitizeBox(plan.textBox);

  const raw = (plan.textBounds || '').toLowerCase();
  const explicit = raw.match(
    /x\s*[:=]\s*(\d+(?:\.\d+)?)\s*[,; ]+y\s*[:=]\s*(\d+(?:\.\d+)?)\s*[,; ]+(?:w|width)\s*[:=]\s*(\d+(?:\.\d+)?)\s*[,; ]+(?:h|height)\s*[:=]\s*(\d+(?:\.\d+)?)/,
  );
  if (explicit) {
    return sanitizeBox({
      x: Number(explicit[1]),
      y: Number(explicit[2]),
      width: Number(explicit[3]),
      height: Number(explicit[4]),
    });
  }

  if (aspectRatio === '9:16') return { x: 7, y: 7, width: 86, height: 34 };
  if (raw.includes('right')) return { x: 53, y: 10, width: 42, height: 66 };
  if (raw.includes('center') || raw.includes('centre'))
    return { x: 15, y: 8, width: 70, height: 34 };

  // Prefer a wider headline zone so short viral phrases fit without hard DOES_NOT_FIT.
  if (style === 'bold_viral') return { x: 4, y: 8, width: 56, height: 62 };
  if (style === 'clean_premium') return { x: 5, y: 11, width: 48, height: 54 };
  if (style === 'cinematic') return { x: 4, y: 12, width: 52, height: 50 };
  return { x: 4, y: 9, width: 54, height: 56 };
}

export function resolveSecondaryBoxV24(params: {
  role: Exclude<ThumbnailTextRole, 'headline'>;
  plan: DirectorCompositorPlanV24Like;
  headlineBox: PercentBox;
  aspectRatio: '16:9' | '9:16';
}): PercentBox {
  const explicit = findLayerPlan(params.plan, params.role)?.textBox;
  if (explicit) return sanitizeBox(explicit);

  const h = params.headlineBox;
  if (params.aspectRatio === '9:16') {
    if (params.role === 'badge') return { x: 7, y: 43, width: 30, height: 7 };
    if (params.role === 'byline') return { x: 7, y: 51, width: 70, height: 8 };
    if (params.role === 'roleTag') return { x: 7, y: 60, width: 70, height: 7 };
    return { x: 7, y: 42, width: 86, height: 10 };
  }

  const baseY = Math.min(88, h.y + h.height + 1.5);
  if (params.role === 'subheadline')
    return sanitizeBox({ x: h.x, y: baseY, width: h.width, height: 10 });
  if (params.role === 'byline')
    return sanitizeBox({
      x: h.x,
      y: baseY + 9,
      width: Math.min(36, h.width),
      height: 7.5,
    });
  if (params.role === 'roleTag')
    return sanitizeBox({
      x: h.x,
      y: baseY + 16,
      width: Math.min(34, h.width),
      height: 6.5,
    });
  return sanitizeBox({
    x: h.x,
    y: Math.max(4, h.y - 7),
    width: 18,
    height: 6.5,
  });
}

export function sanitizeBox(box: PercentBox): PercentBox {
  const x = clamp(box.x, 0, 95);
  const y = clamp(box.y, 0, 95);
  const width = clamp(box.width, 5, 100 - x);
  const height = clamp(box.height, 4, 100 - y);
  return { x, y, width, height };
}

export function resolveTextStyleV24(params: {
  role: ThumbnailTextRole;
  plan: DirectorCompositorPlanV24Like;
  style: ThumbnailOutputStyle;
  brand?: BrandFontSnapshot | null;
}): ResolvedTextStyle {
  const { role, plan, style, brand } = params;
  const layer = findLayerPlan(plan, role);
  const fontKey = resolveFontKeyV24({
    style,
    role,
    requested: layer?.styleKey || (role === 'headline' ? plan.fontKey : null),
    brand,
  });
  const accent = brandEnabled(brand)
    ? brand?.accentColours?.[0] || STYLE_ACCENT[style]
    : STYLE_ACCENT[style];
  const brandPrimary = brandEnabled(brand) ? brand?.primaryColours?.[0] : null;

  if (role === 'headline') {
    const defaults: Record<
      ThumbnailOutputStyle,
      Omit<ResolvedTextStyle, 'fontKey' | 'fontFamily'>
    > = {
      bold_viral: {
        fontWeight: 900,
        transform: 'uppercase',
        fill: '#FFFFFF',
        highlightFill: accent,
        strokeColor: '#080808',
        strokeWidthRatio: 0.058,
        shadowColor: 'rgba(0,0,0,0.78)',
        shadowBlurRatio: 0.09,
        shadowOffsetXRatio: 0.025,
        shadowOffsetYRatio: 0.04,
        lineHeight: 0.91,
        letterSpacingRatio: -0.016,
        panel: {
          enabled: false,
          from: '#000000',
          to: '#000000',
          opacity: 0,
          radiusRatio: 0.04,
        },
      },
      cinematic: {
        fontWeight: 800,
        transform: 'uppercase',
        fill: '#FFFFFF',
        highlightFill: accent,
        strokeColor: 'rgba(0,0,0,0.72)',
        strokeWidthRatio: 0.034,
        shadowColor: 'rgba(0,0,0,0.68)',
        shadowBlurRatio: 0.13,
        shadowOffsetXRatio: 0.018,
        shadowOffsetYRatio: 0.032,
        lineHeight: 0.96,
        letterSpacingRatio: 0.004,
        panel: {
          enabled: false,
          from: '#000000',
          to: '#000000',
          opacity: 0,
          radiusRatio: 0.04,
        },
      },
      clean_premium: {
        fontWeight: 800,
        transform: 'none',
        fill: brandPrimary || '#FFFFFF',
        highlightFill: accent,
        strokeColor: 'rgba(0,0,0,0.50)',
        strokeWidthRatio: 0.02,
        shadowColor: 'rgba(0,0,0,0.36)',
        shadowBlurRatio: 0.07,
        shadowOffsetXRatio: 0.012,
        shadowOffsetYRatio: 0.022,
        lineHeight: 1.0,
        letterSpacingRatio: -0.004,
        panel: {
          enabled: false,
          from: '#000000',
          to: '#000000',
          opacity: 0,
          radiusRatio: 0.04,
        },
      },
      educational: {
        fontWeight: 800,
        transform: 'none',
        fill: '#FFFFFF',
        highlightFill: accent,
        strokeColor: 'rgba(0,0,0,0.68)',
        strokeWidthRatio: 0.034,
        shadowColor: 'rgba(0,0,0,0.46)',
        shadowBlurRatio: 0.065,
        shadowOffsetXRatio: 0.014,
        shadowOffsetYRatio: 0.022,
        lineHeight: 0.98,
        letterSpacingRatio: -0.004,
        panel: {
          enabled: false,
          from: '#000000',
          to: '#000000',
          opacity: 0,
          radiusRatio: 0.04,
        },
      },
    };
    const d = defaults[style];
    const wantsPanel = Boolean(
      layer?.backgroundPanel ||
        (plan.gradientOrPanel && plan.gradientOrPanel !== 'none'),
    );
    return {
      fontKey,
      fontFamily: resolveFontFamilyV24(fontKey, brand),
      ...d,
      fill: layer?.colour?.trim() || plan.colour?.trim() || d.fill,
      panel: wantsPanel
        ? {
            enabled: true,
            from: 'rgba(0,0,0,0.62)',
            to: 'rgba(0,0,0,0.06)',
            opacity: 1,
            radiusRatio: 0.04,
          }
        : d.panel,
    };
  }

  const metaWeight =
    role === 'badge' ? 800 : role === 'subheadline' ? 700 : 600;
  const transform = role === 'badge' ? 'uppercase' : 'none';
  return {
    fontKey,
    fontFamily: resolveFontFamilyV24(fontKey, brand),
    fontWeight: metaWeight,
    transform,
    fill: layer?.colour?.trim() || brandPrimary || '#FFFFFF',
    highlightFill: accent,
    strokeColor:
      style === 'bold_viral' ? 'rgba(0,0,0,0.72)' : 'rgba(0,0,0,0.45)',
    strokeWidthRatio: role === 'badge' ? 0.022 : 0.014,
    shadowColor: 'rgba(0,0,0,0.52)',
    shadowBlurRatio: 0.055,
    shadowOffsetXRatio: 0.01,
    shadowOffsetYRatio: 0.018,
    lineHeight: 1.0,
    letterSpacingRatio: role === 'badge' ? 0.02 : 0,
    panel: {
      enabled: role === 'badge' || Boolean(layer?.backgroundPanel),
      from: role === 'badge' ? accent : 'rgba(0,0,0,0.50)',
      to: role === 'badge' ? accent : 'rgba(0,0,0,0.08)',
      opacity: role === 'badge' ? 0.92 : 0.7,
      radiusRatio: 0.18,
    },
  };
}

export function maxLinesForRoleV24(
  role: ThumbnailTextRole,
  plan: DirectorCompositorPlanV24Like,
  style: ThumbnailOutputStyle,
): number {
  const layer = findLayerPlan(plan, role);
  const requested =
    layer?.maxLines || (role === 'headline' ? plan.maxLines : 0);
  const policy =
    role === 'headline'
      ? style === 'bold_viral'
        ? 3
        : 4
      : role === 'subheadline'
        ? 2
        : 1;
  return clamp(requested || policy, 1, policy);
}
