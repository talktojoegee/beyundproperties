import type {
  ThumbnailPlanResponse,
  ThumbnailVariationPlan,
} from '../contracts/dai-thumbnail-director.contract';
import { resolveImageRoute } from './image-route-resolver';
import {
  directorStyleFromUi,
  assetsFromUi,
  sourceModeFromUi,
  textModeFromUi,
} from '../validation/brief-validator';
import {
  buildThumbnailPromptPlan,
  usesIntegratedTypography,
  type ThumbnailInput,
} from '../youtube-thumbnail.brain';

export function buildConservativePlan(params: {
  requestId: string;
  planId: string;
  input: ThumbnailInput;
}): ThumbnailPlanResponse {
  const input = params.input;
  const count = input.variations ?? 1;
  const assets = assetsFromUi(input);
  const imageRoute = resolveImageRoute({
    sourceMode: sourceModeFromUi(input.mode),
    assets,
  });
  const base = buildThumbnailPromptPlan(input);
  const concepts = [
    {
      name: 'Proof close-up',
      position: 'left third',
      lighting: 'hard key from camera left',
    },
    {
      name: 'Scale contrast',
      position: 'right third',
      lighting: 'rim light with clean negative space',
    },
    {
      name: 'Process reveal',
      position: 'lower-left hero',
      lighting: 'soft overhead with deep background falloff',
    },
    {
      name: 'Decision split',
      position: 'center-weighted but asymmetric crop',
      lighting: 'high-contrast editorial',
    },
  ].slice(0, count);

  const variations: ThumbnailVariationPlan[] = concepts.map(
    (concept, index) => ({
      variationId: `${params.planId}-v${index + 1}`,
      generationEligibility: 'eligible',
      conceptCard: {
        conceptName: concept.name,
        visualIdea: `One dominant subject for ${input.topic}, ${concept.position}.`,
        clickMotive: 'curiosity',
        heroSubject: 'primary subject from the brief',
        proofObject: 'one supporting proof object if supplied',
        emotionalRead: input.emotion,
        visualConflict: concept.name,
        differenceFromOtherVariants: concept.lighting,
        selectionRationale:
          'Conservative fallback plan used only when Director is unavailable.',
        riskToControl: 'Avoid ordinary photo plus giant text panel.',
      },
      imageRoute,
      composition: {
        focalPoint: concept.position,
        visualPath: 'hero to proof to headline zone',
        heroSubject: 'primary subject',
        supportingSubjects: [],
        subjectPosition: concept.position,
        subjectScale: 'large enough to read at feed size',
        cameraFraming: 'tight thumbnail crop with safe edges',
        cropSafety: 'do not clip face, product or hands',
        backgroundConcept:
          'simplified, dark-to-light separation behind the headline zone',
        textZone: 'clean opposite side of the hero',
        negativeSpace: 'reserve an uncluttered headline zone',
        lighting: concept.lighting,
        colourStrategy: input.style,
        depthTreatment: 'foreground hero, receding background',
        graphicTreatment: 'restrained, no flyer layout',
        logoSafeZone: 'lower opposite corner, max 18% width',
        smallSizeReadExpectation:
          'hero and short headline remain readable at 160px width',
      },
      imagePrompt: usesIntegratedTypography(input)
        ? `${base.artworkPrompt} Variation ${index + 1}: ${concept.name}. Place the hero ${concept.position}. Lighting: ${concept.lighting}. Integrate the approved headline typography into the finished composition.`
        : `${base.artworkPrompt} Variation ${index + 1}: ${concept.name}. Place the hero ${concept.position}. Lighting: ${concept.lighting}. Keep a clean headline zone. Do not paint readable words.`,
      negativeDirections: usesIntegratedTypography(input)
        ? [
            'fake logos',
            'giant text rectangle',
            'cluttered poster layout',
            'unreadable tiny text',
          ]
        : [
            'readable text',
            'fake logos',
            'giant text rectangle',
            'cluttered poster layout',
          ],
      compositorPlan: {
        headline: input.headline?.trim() || null,
        lineBreaks: input.headline?.trim()
          ? input.headline
              .trim()
              .split(/\s+/)
              .reduce<string[]>((lines, word) => {
                const current = lines.at(-1);
                if (!current || `${current} ${word}`.length > 18)
                  lines.push(word);
                else lines[lines.length - 1] = `${current} ${word}`;
                return lines;
              }, [])
          : [],
        textBounds: 'opposite the hero, two lines max',
        alignment: 'left',
        fontKey: 'arial',
        relativeFontScale: 'large',
        maxLines: 2,
        colour: '#FFFFFF',
        highlightWords: [],
        stroke: 'dark 8% of font size',
        shadow: 'soft drop',
        gradientOrPanel: null,
        graphicShapes: [],
        logoPlacement: input.logoUrl ? 'lower-right safe margin' : null,
        logoMaxRelativeWidth: 0.18,
        safeMargins: '6%',
        layerOrder: ['artwork', 'headline', 'logo'],
        overflowBehaviour: 'reject_or_reduce_within_bounds',
      },
      qualityTargets: [
        {
          check: 'small-size readability',
          target: 'hero and headline survive 160px width',
        },
        {
          check: 'no poster panel',
          target: 'typography is composited, not a giant rectangle',
        },
      ],
    }),
  );

  return {
    schemaVersion: '2.2',
    requestId: params.requestId,
    operationMode: 'plan',
    status: 'ready',
    blockingIssues: [],
    planId: params.planId,
    brief: {
      sourceMode: sourceModeFromUi(input.mode),
      topic: input.topic,
      videoTitle: input.videoTitle ?? null,
      audience: input.audience ?? null,
      outputStyle: directorStyleFromUi(input.style),
      emotion: input.emotion,
      aspectRatio: input.aspectRatio,
      textMode: textModeFromUi(input),
      selectedHeadline: input.headline ?? null,
      variationCount: count,
    },
    assumptions: [
      'Director unavailable; backend used a conservative renderable plan.',
    ],
    warnings: [
      'Configure POYO_API_KEY to enable DAI Thumbnail Director packaging.',
    ],
    strategy: {
      coreTopic: input.topic,
      viewerPayoff: 'immediate topic recognition',
      proofObject: 'supplied product or person when present',
      corePromise: input.topic,
      visualTension: input.emotion,
      clickMotive: 'curiosity',
      thumbnailAngle: 'contrast',
      angleReason: 'Fallback planning preserves routing and compositor rules.',
    },
    headlineOptions: [],
    customerSafeNotes: [],
    conceptCards: variations.map((item) => item.conceptCard),
    assetPlan: assets.map((asset) => ({
      assetId: asset.assetId,
      role: asset.role,
      usage:
        asset.role === 'reference_thumbnail'
          ? 'inspiration only'
          : 'appear in artwork unless logo',
      priority:
        asset.role === 'main_visual' ||
        asset.role === 'person' ||
        asset.role === 'product'
          ? 'hero'
          : asset.role === 'logo'
            ? 'brand'
            : asset.role === 'reference_thumbnail'
              ? 'style_reference'
              : 'supporting',
      mustAppear: asset.mustAppear ?? asset.role !== 'reference_thumbnail',
      mustPreserveIdentity:
        asset.mustPreserveIdentity ?? asset.role === 'person',
      mustPreserveGeometry:
        asset.mustPreserveGeometry ?? asset.role === 'product',
      preservationRequirements: [],
      allowedTransformations: ['crop', 'relight'],
      forbiddenTransformations:
        asset.role === 'reference_thumbnail'
          ? ['copy layout', 'copy people', 'copy logo']
          : [],
    })),
    variations,
    revisionDelta: null,
  };
}
