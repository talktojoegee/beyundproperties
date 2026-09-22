import {
  parseDirectorJson,
  validateDirectorResponse,
} from './thumbnail-plan-validator';

describe('thumbnail director plan validator', () => {
  it('parses JSON wrapped in prose', () => {
    const parsed = parseDirectorJson(
      'Here you go:\n{"schemaVersion":"2.2","ok":true}\nthanks',
    );
    expect(parsed).toEqual({ schemaVersion: '2.2', ok: true });
  });

  it('coerces common PLAN deviations into a usable ready plan', () => {
    const plan = validateDirectorResponse(
      {
        schemaVersion: '2.1',
        operationMode: 'plan',
        status: 'ready',
        brief: { topic: 'Nigeria trends' },
        strategy: { coreTopic: 'Nigeria trends' },
        variations: [
          { imageRoute: 'text-to-image', imagePrompt: 'Hero A' },
          { imageRoute: 'TEXT_TO_IMAGE', imagePrompt: 'Hero B' },
          { imageRoute: 'edit', imagePrompt: 'Hero C' },
        ],
      },
      'plan',
      2,
    );
    expect(plan.operationMode).toBe('plan');
    expect(plan.status).toBe('ready');
    expect(plan.variations).toHaveLength(2);
    expect(plan.variations[0]?.imageRoute).toBe('text_to_image');
    expect(plan.variations[0]?.compositorPlan).toBeTruthy();
    expect(plan.planId).toBeTruthy();
  });

  it('still rejects explore payloads that include executable image prompts', () => {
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
});
