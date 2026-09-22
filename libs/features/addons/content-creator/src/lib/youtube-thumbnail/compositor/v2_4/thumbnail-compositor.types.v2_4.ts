export type ThumbnailOutputStyle =
  | 'bold_viral'
  | 'clean_premium'
  | 'cinematic'
  | 'educational';

export type ThumbnailAlignment = 'left' | 'center' | 'right';
export type ThumbnailTextRole =
  | 'headline'
  | 'subheadline'
  | 'byline'
  | 'roleTag'
  | 'badge';

export interface PercentBox {
  x: number; // 0..100
  y: number; // 0..100
  width: number; // 0..100
  height: number; // 0..100
}

export interface ResolvedTextStyle {
  fontKey: string;
  fontFamily: string;
  fontWeight: number;
  transform: 'none' | 'uppercase';
  fill: string;
  highlightFill: string;
  strokeColor: string;
  strokeWidthRatio: number;
  shadowColor: string;
  shadowBlurRatio: number;
  shadowOffsetXRatio: number;
  shadowOffsetYRatio: number;
  lineHeight: number;
  letterSpacingRatio: number;
  panel: {
    enabled: boolean;
    from: string;
    to: string;
    opacity: number;
    radiusRatio: number;
  };
}

/**
 * v2.4 numeric layer contract. Claude returns style keys + layout intent,
 * never arbitrary font-family names.
 */
export interface DirectorTextLayerPlanV24 {
  role: ThumbnailTextRole;
  content?: string | null; // advisory only; creator/request text remains source of truth
  styleKey?: string | null;
  alignment?: ThumbnailAlignment;
  textBox?: PercentBox;
  maxLines?: number;
  allowUppercase?: boolean;
  highlightWords?: string[];
  colour?: string | null;
  stroke?: string | null;
  shadow?: string | null;
  backgroundPanel?: string | null;
  zIndex?: number;
}

/**
 * Backward-compatible Director plan. Old v2.2 fields remain accepted during migration.
 */
export interface DirectorCompositorPlanV24Like {
  headline?: string | null;
  lineBreaks?: string[];
  textBounds?: string;
  textBox?: PercentBox;
  alignment?: ThumbnailAlignment;
  fontKey?: string | null;
  relativeFontScale?: string;
  maxLines?: number;
  colour?: string;
  highlightWords?: string[];
  stroke?: string | null;
  shadow?: string | null;
  gradientOrPanel?: string | null;
  graphicShapes?: string[];
  safeMargins?: string;
  overflowBehaviour?: 'reject_or_reduce_within_bounds';
  textLayers?: DirectorTextLayerPlanV24[];
}

/**
 * Immutable BrandVault snapshot used by the compositor.
 * enabled=false or null activates the DAI fallback design system.
 * fontFamiliesByKey lets BrandVault register licensed server-side font keys.
 */
export interface BrandFontSnapshot {
  enabled?: boolean;
  allowedFontKeys?: string[];
  preferredFontKey?: string | null; // legacy alias for headline font
  preferredHeadlineFontKey?: string | null;
  preferredBylineFontKey?: string | null;
  fontFamiliesByKey?: Record<string, string>;
  primaryColours?: string[];
  accentColours?: string[];
}

export interface ThumbnailTextInputV24 {
  subheadline?: string | null;
  showSubheadline?: boolean;
  showCreatorName?: boolean;
  creatorName?: string | null;
  creatorPrefix?: 'by' | 'with' | '' | null;
  showCreatorRole?: boolean;
  creatorRole?: string | null;
  showBadge?: boolean;
  badgeText?: string | null;
}

export interface ResolvedThumbnailTextV24 {
  headline: string | null;
  subheadline: string | null;
  byline: string | null;
  roleTag: string | null;
  badge: string | null;
}

export interface ThumbnailCompositeRequest extends ThumbnailTextInputV24 {
  artwork: Buffer;
  outputStyle: ThumbnailOutputStyle;
  includeText: boolean;
  selectedHeadline: string | null;
  compositorPlan: DirectorCompositorPlanV24Like;
  brand?: BrandFontSnapshot | null;
  aspectRatio: '16:9' | '9:16';
  variationId: string;
}

export interface RenderedTextLayerMetaV24 {
  role: ThumbnailTextRole;
  expectedText: string;
  renderedText: string;
  renderedLines: string[];
  fontKey: string;
  fontFamily: string;
  fontSizePx: number;
  textBox: PercentBox;
}

export interface ThumbnailCompositeResult {
  image: Buffer;
  textApplied: boolean;

  // Backward-compatible headline metadata.
  expectedHeadline: string | null;
  renderedHeadline: string | null;
  renderedLines: string[];
  fontKey: string | null;
  fontFamily: string | null;
  fontSizePx: number | null;
  textBox: PercentBox | null;

  // v2.4 deterministic secondary text metadata.
  expectedByline: string | null;
  renderedByline: string | null;
  renderedTextLayers: RenderedTextLayerMetaV24[];

  warnings: string[];
  typographyFingerprint: string | null;
}
