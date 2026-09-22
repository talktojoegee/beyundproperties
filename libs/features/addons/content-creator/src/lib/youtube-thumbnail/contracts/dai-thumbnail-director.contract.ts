// DAI Studio — Thumbnail Director contract v2.2
// Product/API behavior: YouTube Thumbnail V1.2
// Provider-native values remain server-side.

export type ThumbnailSourceMode = 'create_from_idea' | 'start_with_image';
export type ThumbnailDirectorOperationMode = 'explore' | 'plan' | 'revise';
export type ThumbnailStyle =
  | 'bold_viral'
  | 'clean_premium'
  | 'cinematic'
  | 'educational';
export type ThumbnailTextMode = 'ai_suggested' | 'custom' | 'none';
export type ThumbnailAspectRatio = '16:9' | '9:16';
export type ThumbnailVariationCount = 1 | 2 | 4;
export type ThumbnailDirectorStatus =
  | 'ready'
  | 'needs_input'
  | 'blocked'
  | 'revise_required';
export type ThumbnailAssetRole =
  | 'main_visual'
  | 'person'
  | 'product'
  | 'object'
  | 'logo'
  | 'reference_thumbnail';
export type ThumbnailAssetPriority =
  | 'hero'
  | 'supporting'
  | 'brand'
  | 'style_reference';
export type ThumbnailImageRoute = 'text_to_image' | 'edit';

export type ThumbnailBlockingIssueCode =
  | 'MISSING_TOPIC'
  | 'MISSING_REQUIRED_ASSET'
  | 'INVALID_REQUIRED_ASSET'
  | 'UNSUPPORTED_ASPECT_RATIO'
  | 'UNSUPPORTED_STYLE'
  | 'CONFLICTING_TEXT_INSTRUCTIONS'
  | 'UNSAFE_OR_MISLEADING_CLAIM'
  | 'INSUFFICIENT_REVISION_CONTEXT'
  | 'SCHEMA_INCOMPLETE'
  | 'CAPABILITY_UNAVAILABLE';

export interface ThumbnailBlockingIssue {
  code: ThumbnailBlockingIssueCode;
  message: string;
  field: string | null;
}

export interface ThumbnailRendererCapabilities {
  rendererKey: string; // DAI-owned stable key, not provider-native model id
  supportsTextToImage: boolean;
  supportsEdit: boolean;
  maxInputImages: number;
  supportedAspectRatios: ThumbnailAspectRatio[];
}

export interface ThumbnailCompositorCapabilities {
  supportedFontKeys: string[];
  supportsStroke: boolean;
  supportsShadow: boolean;
  supportsHighlightWords: boolean;
  supportsGradientPanel: boolean;
  supportsLogoPlacement: boolean;
  supportsGraphicShapes: boolean;
  allowedGraphicShapes: string[];
  maxTextLines: number;
  maxLayers: number;
}

export interface ThumbnailAssetInput {
  assetId: string;
  role: ThumbnailAssetRole;
  mustAppear?: boolean;
  mustPreserveIdentity?: boolean;
  mustPreserveGeometry?: boolean;
  allowedTransformations?: string[];
  forbiddenTransformations?: string[];
}

export interface ThumbnailDirectorRequest {
  requestId: string;
  operationMode: ThumbnailDirectorOperationMode;
  sourceMode: ThumbnailSourceMode;
  topic: string;
  videoTitle?: string | null;
  audience?: string | null;
  outputStyle: ThumbnailStyle;
  emotion: string;
  aspectRatio: ThumbnailAspectRatio;
  textMode: ThumbnailTextMode;
  selectedHeadline?: string | null;
  variations?: ThumbnailVariationCount;
  assets: ThumbnailAssetInput[];
  brandVaultId?: string | null;
  priorPlanId?: string | null;
  compositorCapabilities: ThumbnailCompositorCapabilities;
  rendererCapabilities: ThumbnailRendererCapabilities;
}

export interface ThumbnailReferenceAnalysis {
  referenceAssetId: string;
  subjectPlacement: string;
  crop: string;
  textZone: string;
  contrast: string;
  colourMood: string;
  graphicDensity: string;
  hierarchy: string;
  energyLevel: string;
  prohibitedCopiedElements: string[];
}

export interface ThumbnailBrandSnapshot {
  brandVaultId: string;
  version: string;
  allowedFonts: string[];
  primaryColours: string[];
  accentColours: string[];
  logoAssetId?: string | null;
  logoMaxRelativeWidth?: number | null;
  safeMargins?: string | null;
  forbiddenTreatments: string[];
}

export interface ThumbnailHeadlineOption {
  text: string;
  role: 'primary' | 'alternative' | 'experimental';
  reason: string;
  wordCount: number;
  characterCount: number;
  titleOverlap: 'low' | 'medium' | 'high';
  claimSupport: 'supported' | 'partially_supported' | 'unsupported';
  language: string;
}

export interface ThumbnailStrategy {
  coreTopic: string;
  viewerPayoff: string;
  proofObject: string;
  corePromise: string;
  visualTension: string;
  clickMotive: string;
  thumbnailAngle: string;
  angleReason: string;
}

export interface ThumbnailConceptCard {
  conceptName: string;
  visualIdea: string;
  clickMotive: string;
  heroSubject: string;
  proofObject: string;
  emotionalRead: string;
  visualConflict: string;
  differenceFromOtherVariants: string;
  selectionRationale: string;
  riskToControl: string;
}

export interface ThumbnailAssetPlan {
  assetId: string;
  role: ThumbnailAssetRole;
  usage: string;
  priority: ThumbnailAssetPriority;
  mustAppear: boolean;
  mustPreserveIdentity: boolean;
  mustPreserveGeometry: boolean;
  preservationRequirements: string[];
  allowedTransformations: string[];
  forbiddenTransformations: string[];
}

export interface ThumbnailCompositionPlan {
  focalPoint: string;
  visualPath: string;
  heroSubject: string;
  supportingSubjects: string[];
  subjectPosition: string;
  subjectScale: string;
  cameraFraming: string;
  cropSafety: string;
  backgroundConcept: string;
  textZone: string;
  negativeSpace: string;
  lighting: string;
  colourStrategy: string;
  depthTreatment: string;
  graphicTreatment: string;
  logoSafeZone: string;
  smallSizeReadExpectation: string;
}

export interface ThumbnailCompositorPlan {
  headline: string | null;
  lineBreaks: string[];
  textBounds: string;
  alignment: 'left' | 'center' | 'right';
  fontKey: string | null;
  relativeFontScale: string;
  maxLines: number;
  colour: string;
  highlightWords: string[];
  stroke: string | null;
  shadow: string | null;
  gradientOrPanel: string | null;
  graphicShapes: string[];
  logoPlacement: string | null;
  logoMaxRelativeWidth: number | null;
  safeMargins: string;
  layerOrder: string[];
  overflowBehaviour: 'reject_or_reduce_within_bounds';
}

export interface ThumbnailVariationPlan {
  variationId: string;
  generationEligibility: 'eligible' | 'blocked' | 'needs_input';
  conceptCard: ThumbnailConceptCard;
  imageRoute: ThumbnailImageRoute;
  composition: ThumbnailCompositionPlan;
  imagePrompt: string;
  negativeDirections: string[];
  compositorPlan: ThumbnailCompositorPlan;
  qualityTargets: Array<{ check: string; target: string }>;
}

export interface ThumbnailBriefSnapshot {
  sourceMode: ThumbnailSourceMode;
  topic: string;
  videoTitle: string | null;
  audience: string | null;
  outputStyle: ThumbnailStyle;
  emotion: string;
  aspectRatio: ThumbnailAspectRatio;
  textMode: ThumbnailTextMode;
  selectedHeadline: string | null;
  variationCount: ThumbnailVariationCount;
}

export interface ThumbnailDirectorResponseBase {
  schemaVersion: '2.2';
  requestId: string;
  operationMode: ThumbnailDirectorOperationMode;
  status: ThumbnailDirectorStatus;
  blockingIssues: ThumbnailBlockingIssue[];
  brief: ThumbnailBriefSnapshot;
  assumptions: string[];
  warnings: string[];
  strategy: ThumbnailStrategy;
  headlineOptions: ThumbnailHeadlineOption[];
  customerSafeNotes: string[];
}

export interface ThumbnailExploreResponse
  extends ThumbnailDirectorResponseBase {
  operationMode: 'explore';
  planId: null;
  conceptCards: ThumbnailConceptCard[];
  assetPlan: [];
  variations: [];
  revisionDelta: null;
}

export interface ThumbnailPlanResponse extends ThumbnailDirectorResponseBase {
  operationMode: 'plan';
  planId: string;
  conceptCards: ThumbnailConceptCard[];
  assetPlan: ThumbnailAssetPlan[];
  variations: ThumbnailVariationPlan[];
  revisionDelta: null;
}

export interface ThumbnailReviseResponse extends ThumbnailDirectorResponseBase {
  operationMode: 'revise';
  planId: string;
  conceptCards: ThumbnailConceptCard[];
  assetPlan: ThumbnailAssetPlan[];
  variations: ThumbnailVariationPlan[];
  revisionDelta: string;
}

export type ThumbnailDirectorResponse =
  | ThumbnailExploreResponse
  | ThumbnailPlanResponse
  | ThumbnailReviseResponse;

export type ThumbnailVariationStatus =
  | 'PLANNED'
  | 'SUBMITTED'
  | 'RENDERING'
  | 'COMPOSITING'
  | 'EVALUATING'
  | 'READY'
  | 'RECOMPOSE_REQUIRED'
  | 'REGENERATE_REQUIRED'
  | 'FAILED'
  | 'NEEDS_ATTENTION';

export type ThumbnailJobStatus =
  | 'PREFLIGHT'
  | 'AWAITING_CONFIRMATION'
  | 'QUEUED'
  | 'PROCESSING'
  | 'READY'
  | 'PARTIAL_SUCCESS'
  | 'FAILED'
  | 'NEEDS_ATTENTION';

export type ThumbnailCreditState =
  | 'UNQUOTED'
  | 'QUOTED'
  | 'RESERVED'
  | 'SETTLED'
  | 'RELEASED'
  | 'RECONCILIATION_REQUIRED';

export type ThumbnailQualityAssessment = 'PASS' | 'WARN' | 'FAIL';
export type ThumbnailQualityDecision =
  | 'PASS'
  | 'RECOMPOSE'
  | 'REGENERATE'
  | 'REJECT';

export type ThumbnailErrorCode =
  | 'INVALID_BRIEF'
  | 'MISSING_MAIN_VISUAL'
  | 'UNSUPPORTED_ASSET'
  | 'ASSET_TOO_LARGE'
  | 'ASSET_TOO_SMALL'
  | 'BRAND_RULE_CONFLICT'
  | 'PLAN_VALIDATION_FAILED'
  | 'GENERATION_FAILED'
  | 'COMPOSITING_FAILED'
  | 'QUALITY_GATE_FAILED'
  | 'CREDIT_RESERVATION_FAILED'
  | 'JOB_TIMEOUT'
  | 'PARTIAL_VARIATION_FAILURE'
  | 'UNKNOWN_RECONCILIATION_STATE';

export interface ThumbnailVisionQualityAssessment {
  topicAlignment: ThumbnailQualityAssessment;
  focalHierarchy: ThumbnailQualityAssessment;
  smallSizeReadability: ThumbnailQualityAssessment;
  identityIntegrity: ThumbnailQualityAssessment;
  productIntegrity: ThumbnailQualityAssessment;
  anatomyIntegrity: ThumbnailQualityAssessment;
  cropSafety: ThumbnailQualityAssessment;
  contrast: ThumbnailQualityAssessment;
  headlineFit: ThumbnailQualityAssessment;
  logoRestraint: ThumbnailQualityAssessment;
  originality: ThumbnailQualityAssessment;
  claimSafety: ThumbnailQualityAssessment;
  posterRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  explanation: string;
}

export interface ThumbnailHardQualityChecks {
  dimensionsMatch: boolean;
  aspectRatioMatch: boolean;
  minimumResolutionMet: boolean;
  headlineOcrMatch: boolean | null;
  headlineTruncated: boolean;
  protectedRegionOverlap: boolean;
  requiredAssetsPresent: boolean;
  logoWithinMaxSize: boolean | null;
  logoWithinSafeZone: boolean | null;
  unintendedVisibleTextDetected: boolean | null;
  finalAssetStored: boolean;
  nearDuplicateOfVariationIds: string[];
}

export interface ThumbnailQualityGateResult {
  vision: ThumbnailVisionQualityAssessment;
  hardChecks: ThumbnailHardQualityChecks;
  decision: ThumbnailQualityDecision;
  criticalRisk: string | null;
  requestedCorrection: string | null;
}

export interface ThumbnailCreditQuote {
  quoteId: string;
  planId: string;
  credits: number;
  currency: 'DAI_CREDITS';
  state: 'QUOTED';
  expiresAt: string;
}

export interface ThumbnailCorrectionPolicy {
  maxArtworkRegenerations: number;
  maxCompositorRecompositions: number;
  secondArtworkRegenerationRequiresCreatorApproval: boolean;
  preserveCreditsOnProviderFailure: boolean;
  allowPartialSuccess: boolean;
}

export interface ThumbnailVariationExecution {
  variationId: string;
  status: ThumbnailVariationStatus;
  artworkRegenerationCount: number;
  compositorRecompositionCount: number;
  outputAssetId: string | null;
  qualityGate: ThumbnailQualityGateResult | null;
  errorCode: ThumbnailErrorCode | null;
  publicMessage: string | null;
}

export interface ThumbnailJobPublic {
  jobId: string;
  planId: string;
  requestKey: string;
  status: ThumbnailJobStatus;
  creditState: ThumbnailCreditState;
  variations: ThumbnailVariationExecution[];
  createdAt: string;
  updatedAt: string;
}

export interface ThumbnailPublicError {
  errorCode: ThumbnailErrorCode;
  message: string;
  recoverable: boolean;
  affectedVariationIds?: string[];
}
