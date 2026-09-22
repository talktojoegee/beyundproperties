import { randomUUID } from 'crypto';
import type {
  ThumbnailDirectorResponse,
  ThumbnailExploreResponse,
  ThumbnailPlanResponse,
  ThumbnailReviseResponse,
  ThumbnailVariationPlan,
} from '../contracts/dai-thumbnail-director.contract';

const STATUSES = new Set([
  'ready',
  'needs_input',
  'blocked',
  'revise_required',
]);
const ROUTES = new Set(['text_to_image', 'edit']);

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function requireString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function stripFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

export function parseDirectorJson(raw: string): unknown {
  const stripped = stripFences(raw);
  try {
    return JSON.parse(stripped);
  } catch {
    const start = stripped.indexOf('{');
    const end = stripped.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(stripped.slice(start, end + 1));
    }
    throw new Error('Director response is not valid JSON');
  }
}

function normalizeImageRoute(
  value: unknown,
): 'text_to_image' | 'edit' | undefined {
  const raw = String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[-\s]/g, '_');
  if (ROUTES.has(raw)) return raw as 'text_to_image' | 'edit';
  if (raw.includes('edit') && !raw.includes('text_to_image')) return 'edit';
  if (raw.includes('text') || raw.includes('t2i') || raw.includes('generate'))
    return 'text_to_image';
  return undefined;
}

function coerceVariation(
  value: unknown,
  index: number,
): Record<string, unknown> {
  const row = isObject(value) ? { ...value } : {};
  const route = normalizeImageRoute(row.imageRoute);
  if (route) row.imageRoute = route;
  if (typeof row.imagePrompt !== 'string' && row.imagePrompt != null) {
    row.imagePrompt = JSON.stringify(row.imagePrompt);
  }
  if (!requireString(row.variationId)) {
    row.variationId = `variation-${index + 1}`;
  }
  if (!requireString(row.generationEligibility)) {
    row.generationEligibility = 'eligible';
  }
  if (!isObject(row.compositorPlan)) {
    row.compositorPlan = {
      headline: null,
      lineBreaks: [],
      textBounds: 'opposite the hero',
      alignment: 'left',
      fontKey: 'arial',
      relativeFontScale: 'large',
      maxLines: 2,
      colour: '#FFFFFF',
      highlightWords: [],
      stroke: 'dark',
      shadow: 'soft drop',
      gradientOrPanel: null,
      graphicShapes: [],
      logoPlacement: null,
      logoMaxRelativeWidth: 0.18,
      safeMargins: '6%',
      layerOrder: ['artwork', 'headline'],
      overflowBehaviour: 'reject_or_reduce_within_bounds',
    };
  }
  return row;
}

export function coerceDirectorResponse(
  value: unknown,
  expectedMode: 'explore' | 'plan' | 'revise',
  requestedVariations: 1 | 2 | 4,
): Record<string, unknown> {
  if (!isObject(value)) {
    throw new Error('Director response is not an object');
  }
  const next = { ...value };
  const version = String(next.schemaVersion ?? '').trim();
  if (version.startsWith('2.')) next.schemaVersion = '2.2';
  if (!next.operationMode) next.operationMode = expectedMode;
  if (expectedMode !== 'explore' && !requireString(next.planId)) {
    next.planId =
      typeof next.requestId === 'string' && next.requestId.trim()
        ? next.requestId
        : randomUUID();
  }
  next.blockingIssues = asArray(next.blockingIssues);
  next.assumptions = asArray(next.assumptions);
  next.warnings = asArray(next.warnings);
  next.headlineOptions = asArray(next.headlineOptions);
  next.customerSafeNotes = asArray(next.customerSafeNotes);
  next.conceptCards = asArray(next.conceptCards);
  next.assetPlan = asArray(next.assetPlan);
  if (!isObject(next.strategy)) next.strategy = {};
  if (!isObject(next.brief)) next.brief = {};

  const variations = asArray(next.variations).map((item, index) =>
    coerceVariation(item, index),
  );
  if (expectedMode === 'explore') {
    if (next.planId != null && next.planId !== '') {
      throw new Error('Explore must not return a planId');
    }
    if (variations.length) {
      throw new Error('Explore must not return executable variations');
    }
    next.variations = [];
    next.planId = null;
  } else if (next.status === 'ready' || next.status == null) {
    next.variations = variations.slice(0, requestedVariations);
    if (!STATUSES.has(String(next.status))) next.status = 'ready';
  } else {
    next.variations = variations;
  }
  return next;
}

export function validateDirectorResponse(
  value: unknown,
  expectedMode: 'explore' | 'plan' | 'revise',
  requestedVariations: 1 | 2 | 4,
): ThumbnailDirectorResponse {
  const coerced = coerceDirectorResponse(
    value,
    expectedMode,
    requestedVariations,
  );
  if (coerced.schemaVersion !== '2.2') {
    throw new Error('Director schemaVersion must be 2.2');
  }
  if (coerced.operationMode !== expectedMode) {
    throw new Error(`Director operationMode must be ${expectedMode}`);
  }
  if (!STATUSES.has(String(coerced.status))) {
    throw new Error('Director status is invalid');
  }
  if (
    !Array.isArray(coerced.blockingIssues) ||
    !Array.isArray(coerced.assumptions) ||
    !Array.isArray(coerced.warnings)
  ) {
    throw new Error('Director arrays are incomplete');
  }
  if (!isObject(coerced.strategy) || !isObject(coerced.brief)) {
    throw new Error('Director brief/strategy missing');
  }

  if (expectedMode === 'explore') {
    if (coerced.planId != null)
      throw new Error('Explore must not return a planId');
    if (!Array.isArray(coerced.conceptCards))
      throw new Error('Explore requires conceptCards');
    if (Array.isArray(coerced.variations) && coerced.variations.length) {
      throw new Error('Explore must not return executable variations');
    }
    return {
      ...(coerced as unknown as ThumbnailExploreResponse),
      operationMode: 'explore',
      planId: null,
      assetPlan: [],
      variations: [],
      revisionDelta: null,
      conceptCards:
        coerced.conceptCards as ThumbnailExploreResponse['conceptCards'],
      headlineOptions: Array.isArray(coerced.headlineOptions)
        ? coerced.headlineOptions
        : [],
      customerSafeNotes: Array.isArray(coerced.customerSafeNotes)
        ? coerced.customerSafeNotes
        : [],
    };
  }

  if (!requireString(coerced.planId)) {
    throw new Error('Plan/revise requires planId');
  }
  if (
    !Array.isArray(coerced.assetPlan) ||
    !Array.isArray(coerced.variations) ||
    !Array.isArray(coerced.conceptCards)
  ) {
    throw new Error('Plan/revise arrays are incomplete');
  }
  if (
    coerced.status === 'ready' &&
    coerced.variations.length !== requestedVariations
  ) {
    throw new Error(
      `Director must return exactly ${requestedVariations} variations`,
    );
  }
  for (const variation of coerced.variations as ThumbnailVariationPlan[]) {
    if (!ROUTES.has(variation.imageRoute)) {
      throw new Error('Variation imageRoute is invalid');
    }
    if (
      coerced.status === 'ready' &&
      (!variation.imagePrompt || !variation.compositorPlan)
    ) {
      throw new Error(
        'Ready variations require imagePrompt and compositorPlan',
      );
    }
  }

  if (expectedMode === 'revise') {
    if (!requireString(coerced.revisionDelta)) {
      throw new Error('Revise requires revisionDelta');
    }
    return coerced as unknown as ThumbnailReviseResponse;
  }

  return {
    ...(coerced as unknown as ThumbnailPlanResponse),
    operationMode: 'plan',
    revisionDelta: null,
  };
}
