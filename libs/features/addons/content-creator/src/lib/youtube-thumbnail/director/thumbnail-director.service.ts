import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PoyoThumbnailGateway } from '../poyo/poyo-thumbnail.gateway';
import type {
  ThumbnailDirectorRequest,
  ThumbnailDirectorResponse,
  ThumbnailReferenceAnalysis,
  ThumbnailBrandSnapshot,
} from '../contracts/dai-thumbnail-director.contract';
import { recalculateHeadlineOption } from './headline-metrics';
import {
  DAI_THUMBNAIL_DIRECTOR_MASTER_PROMPT,
  THUMBNAIL_DIRECTOR_PROMPT_VERSION,
  THUMBNAIL_PRODUCT_VERSION,
} from './thumbnail-director.prompt';
import {
  parseDirectorJson,
  validateDirectorResponse,
} from './thumbnail-plan-validator';

/** Keep under typical API-gateway idle timeouts (30–60s) so submit can fall back. */
const DEFAULT_DIRECTOR_TIMEOUT_MS = 20_000;

@Injectable()
export class ThumbnailDirectorService {
  private readonly logger = new Logger(ThumbnailDirectorService.name);
  private readonly timeoutMs: number;

  constructor(
    config: ConfigService,
    private readonly gateway: PoyoThumbnailGateway,
  ) {
    const configured = Number(
      config.get<string>('THUMBNAIL_DIRECTOR_TIMEOUT_MS') ?? '',
    );
    this.timeoutMs =
      Number.isFinite(configured) && configured > 5_000
        ? configured
        : DEFAULT_DIRECTOR_TIMEOUT_MS;
  }

  isConfigured(): boolean {
    return this.gateway.isConfigured();
  }

  async direct(params: {
    request: ThumbnailDirectorRequest;
    referenceAnalyses?: ThumbnailReferenceAnalysis[];
    brandSnapshot?: ThumbnailBrandSnapshot | null;
    /** When true (default for text modes), imagePrompt must paint artwork+typography together. */
    integratedTypography?: boolean;
    textRendering?: 'model' | 'dai-compositor';
  }): Promise<ThumbnailDirectorResponse> {
    if (!this.gateway.isConfigured()) {
      throw new ServiceUnavailableException({
        errorCode: 'PLAN_VALIDATION_FAILED',
        message: 'DAI Thumbnail Director is not configured on this server.',
        recoverable: false,
      });
    }

    const variationCount = params.request.variations ?? 1;
    const includeText = params.request.textMode !== 'none';
    const exactFallback = params.textRendering === 'dai-compositor';
    const integrated =
      params.integratedTypography !== false && includeText && !exactFallback;
    const maxTokens = maxTokensForMode(
      params.request.operationMode,
      variationCount,
    );

    let lastError: unknown;
    try {
      const response = await this.gateway.chat({
        system: DAI_THUMBNAIL_DIRECTOR_MASTER_PROMPT,
        maxTokens,
        timeoutMs: this.timeoutMs,
        messages: [
          {
            role: 'user',
            content: JSON.stringify({
              instruction: integrated
                ? 'Return one JSON object only for the requested operationMode. Do not wrap it in markdown. schemaVersion must be "2.2". PLAN must include exactly the requested variation count, each with imageRoute text_to_image or edit, a string imagePrompt, and compositorPlan. CRITICAL: imagePrompt must design artwork AND integrated typography in ONE generation pass — never blank compositor text zones, never "no readable words" for the approved headline, never plan a late text overlay. compositorPlan is fallback intent only. Keep imagePrompt under 1200 characters per variation.'
                : exactFallback
                  ? 'Return one JSON object only. ExactTextFallback mode: imagePrompt must keep artwork free of readable headline text and reserve a clean headline zone; compositorPlan carries the exact headline for deterministic finishing. Keep imagePrompt under 900 characters per variation.'
                  : 'Return one JSON object only for the requested operationMode. textMode=none: forbid all visible lettering in imagePrompt.',
              product: {
                version: THUMBNAIL_PRODUCT_VERSION,
                directorPromptVersion: THUMBNAIL_DIRECTOR_PROMPT_VERSION,
                primaryTypographyPath: integrated
                  ? 'integrated_model'
                  : exactFallback
                    ? 'exact_text_fallback'
                    : 'no_text',
                exactTextFallback: 'dai-compositor',
                forbidDoubleTypography: true,
                simultaneousArtworkAndText: integrated,
              },
              request: params.request,
              referenceAnalyses: params.referenceAnalyses ?? [],
              brandSnapshot: params.brandSnapshot ?? null,
            }),
          },
        ],
      });
      if (!response.trim()) {
        throw new Error('Director returned no JSON');
      }
      const parsed = parseDirectorJson(response);
      const validated = validateDirectorResponse(
        parsed,
        params.request.operationMode,
        variationCount,
      );
      validated.headlineOptions = (validated.headlineOptions ?? [])
        .filter(
          (option) =>
            option && typeof option.text === 'string' && option.text.trim(),
        )
        .map((option) =>
          recalculateHeadlineOption(option, params.request.videoTitle),
        );

      if (integrated) {
        for (const variation of validated.variations ?? []) {
          if (typeof variation.imagePrompt === 'string') {
            variation.imagePrompt = scrubCompositorFirstDirectives(
              variation.imagePrompt,
            );
          }
        }
      }

      return validated;
    } catch (error) {
      lastError = error;
      this.logger.warn(
        `Director failed/timed out after ${this.timeoutMs}ms: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    throw new ServiceUnavailableException({
      errorCode: 'PLAN_VALIDATION_FAILED',
      message:
        'DAI Thumbnail Director returned an unusable plan. No image generation was started.',
      recoverable: true,
      detail:
        lastError instanceof Error ? lastError.message : String(lastError),
    });
  }
}

function maxTokensForMode(
  mode: ThumbnailDirectorRequest['operationMode'],
  variationCount: number,
): number {
  if (mode === 'explore') return 2500;
  if (mode === 'revise') return 3500;
  // plan: scale lightly with variation count but stay far below the old 16k ceiling
  return Math.min(7000, 3200 + variationCount * 1200);
}

/** Strip leftover compositor-first language if the model still emits it. */
function scrubCompositorFirstDirectives(prompt: string): string {
  return prompt
    .replace(
      /do not (paint|render|include|create) readable (words|text|lettering)[^.]*\.?/gi,
      '',
    )
    .replace(/no readable words(?:\/random letters)?[^.]*\.?/gi, '')
    .replace(/leave (a )?clean (blank )?headline zone[^.]*\.?/gi, '')
    .replace(
      /reserve .{0,80}for (the )?(compositor|typography|later)[^.]*\.?/gi,
      '',
    )
    .replace(/blank text zone[^.]*\.?/gi, '')
    .replace(/clean negative space for compositor text[^.]*\.?/gi, '')
    .replace(
      /the compositor (creates|owns|will (add|place|create))[^.]*\.?/gi,
      '',
    )
    .replace(
      /never ask the renderer to create the final approved headline[^.]*\.?/gi,
      '',
    )
    .replace(/text will be (added|overlaid|composited) later[^.]*\.?/gi, '')
    .replace(/save (the )?text for (the )?compositor[^.]*\.?/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
