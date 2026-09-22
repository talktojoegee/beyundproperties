import {
  ThumbnailImageProvider,
  ThumbnailHeadlineService,
  ThumbnailTextCompositor,
  buildThumbnailPromptPlan,
  composeGptImage2IntegratedPrompt,
  detectMashedHeadlineWords,
  getThumbnailGenerationStatus,
  promptForbidsReadableText,
  resolveThumbnailEndpoint,
  stripCompositorOnlyPromptDirectives,
  submitThumbnailGeneration,
  suggestHeadlineLineBreaks,
  suggestHeadlines,
  validateThumbnailInput,
  type ThumbnailInput,
  type ThumbnailPromptPlan,
} from './youtube-thumbnail.brain';
import { resolveImageRoute } from './execution/image-route-resolver';
import {
  titleOverlap,
  claimSupportFromText,
} from './director/headline-metrics';
import { validateDirectorResponse } from './director/thumbnail-plan-validator';

const baseInput: ThumbnailInput = {
  mode: 'idea',
  topic: 'Comparing AI video generators',
  emotion: 'Curious',
  style: 'Bold & Viral',
  aspectRatio: '16:9',
  variations: 2,
  includeTextOverlay: true,
  headline: 'WHICH AI WON?',
  textRendering: 'dai-compositor',
  preservePerson: false,
};

class ProviderStub extends ThumbnailImageProvider {
  statusValue: 'IN_QUEUE' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' =
    'COMPLETED';
  submittedPlan?: ThumbnailPromptPlan;

  async submit(plan: ThumbnailPromptPlan) {
    this.submittedPlan = plan;
    return { requestId: 'fal-request-1' };
  }

  async status() {
    return { status: this.statusValue };
  }

  async result() {
    return ['https://fal.example/generated.png'];
  }
}

class CompositorStub extends ThumbnailTextCompositor {
  async applyHeadline(params: { imageUrl: string }) {
    return {
      url: `${params.imageUrl}?composited=true`,
      width: 1280,
      height: 720,
      truncated: false,
      logoWithinMaxSize: null,
      logoWithinSafeZone: null,
    };
  }
}

class HeadlineStub extends ThumbnailHeadlineService {
  constructor(private readonly output: string) {
    super();
  }

  async generate() {
    return this.output;
  }
}

describe('youtube-thumbnail.brain', () => {
  it('routes idea-only generation to GPT Image 2 text-to-image', () => {
    expect(resolveThumbnailEndpoint(baseInput)).toBe('openai/gpt-image-2');
  });

  it('does not force edit when only a reference thumbnail is supplied', () => {
    expect(
      resolveThumbnailEndpoint({
        ...baseInput,
        styleReferenceImageUrl: 'https://example.com/ref.png',
        referenceThumbnailUrl: 'https://example.com/ref.png',
      }),
    ).toBe('openai/gpt-image-2');
    expect(
      resolveImageRoute({
        sourceMode: 'create_from_idea',
        assets: [{ role: 'reference_thumbnail', mustAppear: false }],
      }),
    ).toBe('text_to_image');
  });

  it('routes logo-only requests to edit so fal receives logo bytes', () => {
    expect(
      resolveImageRoute({
        sourceMode: 'create_from_idea',
        assets: [{ role: 'logo', mustAppear: true }],
      }),
    ).toBe('edit');
    expect(
      resolveThumbnailEndpoint({
        ...baseInput,
        logoUrl: 'https://example.com/logo.png',
        textRendering: 'model',
      }),
    ).toBe('openai/gpt-image-2/edit');
  });

  it('includes logo in renderer image_urls with role map fidelity instructions', () => {
    const plan = buildThumbnailPromptPlan({
      ...baseInput,
      mode: 'image',
      imageUrl: 'https://example.com/main.png',
      referenceImageUrl: 'https://example.com/product.png',
      referenceType: 'product',
      logoUrl: 'https://example.com/logo.png',
      textRendering: 'model',
      includeTextOverlay: true,
    });

    expect(plan.imageUrls).toEqual([
      'https://example.com/main.png',
      'https://example.com/product.png',
      'https://example.com/logo.png',
    ]);
    expect(plan.artworkPrompt).toMatch(/MAIN VISUAL/i);
    expect(plan.artworkPrompt).toMatch(/PRODUCT/i);
    expect(plan.artworkPrompt).toMatch(/LOGO/i);
    expect(plan.artworkPrompt).toMatch(/ACTUAL uploaded logo/i);
    expect(plan.artworkPrompt).toContain('WHICH AI WON?');
  });

  it('routes a required person or main visual to edit', () => {
    expect(
      resolveThumbnailEndpoint({
        ...baseInput,
        referenceImageUrl: 'https://example.com/person.png',
        referenceType: 'person',
      }),
    ).toBe('openai/gpt-image-2/edit');
    expect(
      resolveImageRoute({
        sourceMode: 'start_with_image',
        assets: [{ role: 'main_visual', mustAppear: true }],
      }),
    ).toBe('edit');
  });

  it('assigns semantic roles to renderer images and keeps reference thumbnails out of edit inputs', () => {
    const plan = buildThumbnailPromptPlan({
      ...baseInput,
      mode: 'image',
      imageUrl: 'https://example.com/main.png',
      referenceImageUrl: 'https://example.com/product.png',
      referenceType: 'product',
      styleReferenceImageUrl: 'https://example.com/style.png',
    });

    expect(plan.imageUrls).toEqual([
      'https://example.com/main.png',
      'https://example.com/product.png',
    ]);
    expect(plan.artworkPrompt).toContain('MAIN VISUAL');
    expect(plan.artworkPrompt).toMatch(/PRODUCT/i);
    expect(plan.artworkPrompt).toMatch(/design guidance only/i);
    expect(plan.artworkPrompt).toContain('Do not render words');
    expect(plan.overlayPlan?.headline).toBe('WHICH AI WON?');
  });

  it('allows AI-suggested text without a prewritten headline', () => {
    expect(() =>
      validateThumbnailInput({
        ...baseInput,
        headline: undefined,
        textMode: 'ai_suggested',
        includeTextOverlay: true,
      }),
    ).not.toThrow();
  });

  it('rejects invalid preserve-person combinations', () => {
    expect(() =>
      validateThumbnailInput({
        ...baseInput,
        preservePerson: true,
        referenceImageUrl: 'https://example.com/product.png',
        referenceType: 'product',
      }),
    ).toThrow(/person reference/i);
  });

  it('submits queued generation and applies compositor after completion', async () => {
    const provider = new ProviderStub();
    const submitted = await submitThumbnailGeneration(baseInput, provider);
    expect(submitted).toEqual({
      requestId: 'fal-request-1',
      endpoint: 'openai/gpt-image-2',
      creditsEstimated: 2,
    });
    expect(provider.submittedPlan?.numImages).toBe(1);

    const status = await getThumbnailGenerationStatus({
      requestId: submitted.requestId,
      endpoint: submitted.endpoint,
      input: baseInput,
      userId: 'user-1',
      provider,
      compositor: new CompositorStub(),
    });
    expect(status.status).toBe('completed');
    expect(status.outputUrls[0]).toContain('composited=true');
  });

  it('sanitizes headline suggestions and fills missing options', async () => {
    const headlines = await suggestHeadlines(
      baseInput.topic,
      new HeadlineStub(
        '1. "WHICH AI WON?"\n- TOO MANY WORDS IN THIS VERY LONG HEADLINE HERE',
      ),
    );
    expect(headlines).toHaveLength(3);
    expect(headlines[0]).toBe('WHICH AI WON?');
  });

  it('recalculates headline overlap and claim support on the backend', () => {
    expect(
      titleOverlap(
        'Comparing AI video generators',
        'Comparing AI video generators',
      ),
    ).toBe('high');
    expect(claimSupportFromText('Guaranteed results')).toBe('unsupported');
  });

  it('rejects explore payloads that include executable image prompts', () => {
    expect(() =>
      validateDirectorResponse(
        {
          schemaVersion: '2.2',
          requestId: 'r1',
          operationMode: 'explore',
          status: 'ready',
          blockingIssues: [],
          brief: {},
          assumptions: [],
          warnings: [],
          strategy: {},
          headlineOptions: [],
          customerSafeNotes: [],
          planId: null,
          conceptCards: [],
          assetPlan: [],
          variations: [{ imagePrompt: 'do not allow this' }],
          revisionDelta: null,
        },
        'explore',
        1,
      ),
    ).toThrow(/must not return/i);
  });

  it('builds integrated typography prompts that forbid double/stacked headlines', () => {
    const plan = buildThumbnailPromptPlan({
      ...baseInput,
      textRendering: 'model',
      headlineMode: 'exact',
      headline: '3 AI Tools You Are Missing',
    });
    expect(plan.artworkPrompt).toMatch(/EXACT TEXT/i);
    expect(plan.artworkPrompt).toContain('"3 AI Tools You Are Missing"');
    expect(plan.artworkPrompt).toMatch(/Render the headline text verbatim/i);
    expect(plan.artworkPrompt).not.toMatch(/Do not render words/);
    expect(plan.overlayPlan).toBeUndefined();
  });

  it('composes fal GPT Image 2 prompts with headline-first EXACT TEXT structure', () => {
    const prompt = composeGptImage2IntegratedPrompt({
      topic: 'AI tools for creators',
      headline: "3 AI Tools You're Missing",
      exact: true,
      aspectRatio: '16:9',
      directorScenePrompt:
        'Cinematic eye macro. Do not paint readable words into the artwork. Leave a clean headline zone for compositor text.',
    });
    expect(prompt.indexOf('EXACT TEXT')).toBeLessThan(
      prompt.indexOf('Scene / Subject'),
    );
    expect(prompt).toContain(`"3 AI Tools You're Missing"`);
    expect(prompt).not.toMatch(/Do not paint readable words/i);
    expect(prompt).not.toMatch(/compositor text/i);
    expect(promptForbidsReadableText(prompt)).toBe(false);
  });

  it('strips compositor-only director leftovers from integrated prompts', () => {
    const cleaned = stripCompositorOnlyPromptDirectives(
      'Hero left. Leave a clean headline zone for compositor text. Do not paint readable words into the artwork. Keep lighting cinematic.',
    );
    expect(cleaned).toContain('Hero left');
    expect(cleaned).toContain('Keep lighting cinematic');
    expect(cleaned).not.toMatch(/headline zone/i);
    expect(cleaned).not.toMatch(/readable words/i);
  });

  it('strips generate-then-overlay leftovers from director prompts', () => {
    const cleaned = stripCompositorOnlyPromptDirectives(
      'Cinematic hero. Text will be overlaid later. Save the text for the compositor. The compositor owns exact typography.',
    );
    expect(cleaned).toContain('Cinematic hero');
    expect(cleaned).not.toMatch(/overlaid later/i);
    expect(cleaned).not.toMatch(/compositor owns/i);
  });

  it("detects mashed headline words like YOU'REMISSING", () => {
    expect(
      detectMashedHeadlineWords(
        ['3 AI TOOLS', "YOU'REMISSING"],
        "3 AI Tools You're Missing",
      ),
    ).toBe(true);
    expect(
      detectMashedHeadlineWords(
        ['3 AI TOOLS', "YOU'RE MISSING"],
        "3 AI Tools You're Missing",
      ),
    ).toBe(false);
  });

  it('suggests two-line headline breaks with spaces preserved', () => {
    expect(suggestHeadlineLineBreaks("3 AI Tools You're Missing")).toEqual([
      '3 AI Tools',
      "You're Missing",
    ]);
  });
});
