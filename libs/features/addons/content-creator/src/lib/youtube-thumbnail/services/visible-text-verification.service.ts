import { Injectable, Logger } from '@nestjs/common';
import sharp from 'sharp';
import { CLAUDE_VISIBLE_TEXT_VERIFICATION_PROMPT } from '../director/claude-thumbnail-prompts';
import { PoyoThumbnailGateway } from '../poyo/poyo-thumbnail.gateway';

export type VisibleTextVerification = {
  requiredTextsFound: boolean;
  foundTexts: string[];
  missingTexts: string[];
  unintendedVisibleTextDetected: boolean | null;
  /** True when the same headline appears more than once / stacked / ghosted. */
  duplicateOrStackedTypography: boolean | null;
  /** True when words are mashed together without spaces (e.g. YOU'REMISSING). */
  mashedWordSpacing: boolean | null;
  /** True when key headline letters are hidden behind the hero / debris. */
  headlineOccluded: boolean | null;
  /** clean_single ≈ target packaging; stacked/illegible/spacing defects must not ship as READY. */
  typographyQuality:
    | 'clean_single'
    | 'duplicate_or_stacked'
    | 'illegible'
    | 'spacing_or_occlusion'
    | 'unknown';
  method: 'claude_vision' | 'heuristic_unavailable';
  explanation: string;
};

const VERIFICATION_TIMEOUT_MS = 30_000;

/**
 * Visible-text verification for exact / no-text / double-text cases (v1.3).
 * Uses Claude vision via PoYo when configured; never invents OCR certainty
 * without a dedicated OCR adapter.
 */
@Injectable()
export class VisibleTextVerificationService {
  private readonly logger = new Logger(VisibleTextVerificationService.name);

  constructor(private readonly gateway: PoyoThumbnailGateway) {}

  async verify(params: {
    image: Buffer;
    includeText: boolean;
    requiredTexts: string[];
  }): Promise<VisibleTextVerification> {
    if (!this.gateway.isConfigured()) {
      return {
        requiredTextsFound: params.includeText
          ? params.requiredTexts.length === 0
          : true,
        foundTexts: [],
        missingTexts: params.includeText ? [...params.requiredTexts] : [],
        unintendedVisibleTextDetected: params.includeText ? null : null,
        duplicateOrStackedTypography: null,
        mashedWordSpacing: null,
        headlineOccluded: null,
        typographyQuality: 'unknown',
        method: 'heuristic_unavailable',
        explanation:
          'Visible-text verifier unavailable (no PoYo key). Exact-mode acceptance requires a dedicated verifier/OCR before hard SLA claims.',
      };
    }

    try {
      const jpeg = await sharp(params.image).jpeg({ quality: 85 }).toBuffer();
      const raw = await this.gateway.chat({
        model: this.gateway.visionModel,
        maxTokens: 1000,
        timeoutMs: VERIFICATION_TIMEOUT_MS,
        system: CLAUDE_VISIBLE_TEXT_VERIFICATION_PROMPT,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/jpeg;base64,${jpeg.toString('base64')}`,
                },
              },
              {
                type: 'text',
                text: JSON.stringify({
                  includeText: params.includeText,
                  requiredTexts: params.requiredTexts,
                  instruction: params.includeText
                    ? [
                        'List visible readable words/phrases exactly as they appear (preserve missing spaces if words are mashed).',
                        'Say which requiredTexts are present (case-insensitive, punctuation-insensitive).',
                        'Set duplicateOrStackedTypography=true if the main headline appears more than once, ghosted, or as baked-in + sticker overlays.',
                        "Set mashedWordSpacing=true if any adjacent headline words are concatenated without a clear space (example: YOU'REMISSING).",
                        'Set headlineOccluded=true if any required headline letters are hidden behind the hero subject, debris, icons, or objects.',
                        'Set typographyQuality to clean_single only when spacing is intact, the full headline is readable, and there is one hierarchy; use spacing_or_occlusion for mashed/hidden letters; duplicate_or_stacked for doubles; illegible when the claim cannot be read.',
                        'Also include visibleText as the flat list of readable tokens you can see.',
                      ].join(' ')
                    : 'Detect whether unintended readable lettering/words are visible. requiredTexts is empty.',
                  responseShape: {
                    visibleText: ['string'],
                    foundTexts: ['string'],
                    missingTexts: ['string'],
                    unintendedVisibleTextDetected: true,
                    duplicateOrStackedTypography: false,
                    mashedWordSpacing: false,
                    headlineOccluded: false,
                    typographyQuality: 'clean_single',
                    explanation: 'short',
                    verifier: 'claude-vision-text-verifier',
                  },
                }),
              },
            ],
          },
        ],
      });
      const jsonStart = raw.indexOf('{');
      const jsonEnd = raw.lastIndexOf('}');
      const parsed = JSON.parse(
        jsonStart >= 0 && jsonEnd > jsonStart
          ? raw.slice(jsonStart, jsonEnd + 1)
          : '{}',
      ) as {
        foundTexts?: string[];
        missingTexts?: string[];
        unintendedVisibleTextDetected?: boolean;
        duplicateOrStackedTypography?: boolean;
        mashedWordSpacing?: boolean;
        headlineOccluded?: boolean;
        typographyQuality?: string;
        explanation?: string;
      };

      const foundTexts = Array.isArray(parsed.foundTexts)
        ? parsed.foundTexts.map(String)
        : Array.isArray((parsed as { visibleText?: string[] }).visibleText)
          ? ((parsed as { visibleText?: string[] }).visibleText ?? []).map(
              String,
            )
          : [];
      const missingTexts = Array.isArray(parsed.missingTexts)
        ? parsed.missingTexts.map(String)
        : params.requiredTexts.filter(
            (required) =>
              !foundTexts.some(
                (found) =>
                  normalize(found).includes(normalize(required)) ||
                  normalize(required).includes(normalize(found)),
              ),
          );

      const duplicateOrStackedTypography = params.includeText
        ? Boolean(parsed.duplicateOrStackedTypography) ||
          heuristicDuplicate(foundTexts, params.requiredTexts)
        : null;
      const mashedWordSpacing = params.includeText
        ? Boolean(parsed.mashedWordSpacing) ||
          heuristicMashedWords(foundTexts, params.requiredTexts[0] ?? null)
        : null;
      const headlineOccluded = params.includeText
        ? Boolean(parsed.headlineOccluded)
        : null;

      const typographyQuality = normalizeQuality(
        parsed.typographyQuality,
        duplicateOrStackedTypography,
        mashedWordSpacing,
        headlineOccluded,
        params.includeText,
      );

      return {
        requiredTextsFound: params.includeText
          ? missingTexts.length === 0
          : true,
        foundTexts,
        missingTexts,
        unintendedVisibleTextDetected: params.includeText
          ? null
          : Boolean(parsed.unintendedVisibleTextDetected),
        duplicateOrStackedTypography,
        mashedWordSpacing,
        headlineOccluded,
        typographyQuality,
        method: 'claude_vision',
        explanation:
          parsed.explanation ?? 'Visible-text verification completed.',
      };
    } catch (error) {
      this.logger.warn(
        `Visible text verification failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      return {
        requiredTextsFound: false,
        foundTexts: [],
        missingTexts: [...params.requiredTexts],
        unintendedVisibleTextDetected: null,
        duplicateOrStackedTypography: null,
        mashedWordSpacing: null,
        headlineOccluded: null,
        typographyQuality: 'unknown',
        method: 'claude_vision',
        explanation:
          'Visible-text verification failed; treat exact-mode acceptance as incomplete.',
      };
    }
  }
}

function normalize(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

function heuristicDuplicate(
  foundTexts: string[],
  requiredTexts: string[],
): boolean {
  const normalizedFound = foundTexts.map(normalize).filter(Boolean);
  if (normalizedFound.length < 2) return false;
  for (const required of requiredTexts.map(normalize).filter(Boolean)) {
    const hits = normalizedFound.filter(
      (found) =>
        found.includes(required) ||
        required.includes(found) ||
        shareMajorToken(found, required),
    );
    if (hits.length >= 2) return true;
  }
  for (let i = 0; i < normalizedFound.length; i++) {
    for (let j = i + 1; j < normalizedFound.length; j++) {
      const a = normalizedFound[i]!;
      const b = normalizedFound[j]!;
      if (a.length >= 8 && b.length >= 8 && (a.includes(b) || b.includes(a)))
        return true;
    }
  }
  return false;
}

function heuristicMashedWords(
  foundTexts: string[],
  headline: string | null,
): boolean {
  if (!headline?.trim() || !foundTexts.length) return false;
  const tokens = headline
    .trim()
    .split(/\s+/)
    .map((token) => token.replace(/[^\p{L}\p{N}']/gu, ''))
    .filter((token) => token.length >= 2);
  if (tokens.length < 2) return false;
  const foundJoined = foundTexts.join(' ').normalize('NFKC');
  const foundSpacedNorm = foundJoined.toLowerCase().replace(/['’]/g, '');
  const foundCompact = foundSpacedNorm.replace(/[^\p{L}\p{N}]+/gu, '');
  for (let i = 0; i < tokens.length - 1; i++) {
    const a = tokens[i]!.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    const b = tokens[i + 1]!.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    if (a.length < 2 || b.length < 2) continue;
    if (!foundCompact.includes(`${a}${b}`)) continue;
    if (
      new RegExp(`${escapeRegExp(a)}\\s+${escapeRegExp(b)}`, 'i').test(
        foundSpacedNorm,
      )
    )
      continue;
    return true;
  }
  return false;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function shareMajorToken(a: string, b: string): boolean {
  const tokens = (value: string) => value.match(/[a-z0-9]{4,}/g) ?? [];
  const setB = new Set(tokens(b));
  return tokens(a).filter((token) => setB.has(token)).length >= 2;
}

function normalizeQuality(
  raw: string | undefined,
  duplicate: boolean | null,
  mashed: boolean | null,
  occluded: boolean | null,
  includeText: boolean,
): VisibleTextVerification['typographyQuality'] {
  if (!includeText) return 'unknown';
  if (duplicate) return 'duplicate_or_stacked';
  if (mashed || occluded) return 'spacing_or_occlusion';
  if (
    raw === 'clean_single' ||
    raw === 'duplicate_or_stacked' ||
    raw === 'illegible' ||
    raw === 'spacing_or_occlusion'
  ) {
    return raw;
  }
  return 'unknown';
}
