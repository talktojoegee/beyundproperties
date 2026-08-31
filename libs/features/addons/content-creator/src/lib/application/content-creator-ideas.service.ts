import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '@saas/config';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import type { GenerateCreatorContentIdeasInput } from '@saas/validation';
import { randomUUID } from 'node:crypto';
import { AiCreditService } from '@saas/addon-ai-assistant';
import { AiProviderRegistry } from '@saas/addon-ai-assistant';
import { AiSettingsService } from '@saas/addon-ai-assistant';
import { ContentCreatorBrandKitService } from './content-creator-brand-kit.service';
import { ContentCreatorIntelligenceService } from './content-creator-intelligence.service';
import { ContentCreatorSettingsService } from './content-creator-settings.service';

export interface CreatorContentIdea {
  id: string;
  title: string;
  hook: string;
  format: string;
  platforms: CreatorSocialPlatform[];
  angle: string;
  rationale: string;
  suggestedCta: string;
  hashtags: string[];
  priority: 'high' | 'medium' | 'low';
  seriesName?: string;
}

export interface CreatorContentIdeaTheme {
  name: string;
  description: string;
  ideaIds: string[];
}

@Injectable()
export class ContentCreatorIdeasService {
  constructor(
    private readonly config: ConfigService<EnvConfig, true>,
    private readonly providers: AiProviderRegistry,
    private readonly aiSettings: AiSettingsService,
    private readonly credits: AiCreditService,
    private readonly brandKit: ContentCreatorBrandKitService,
    private readonly settings: ContentCreatorSettingsService,
    private readonly intelligence: ContentCreatorIntelligenceService,
  ) {}

  async generate(
    tenantId: string,
    membershipId: string,
    input: GenerateCreatorContentIdeasInput,
  ) {
    if (!this.config.get('AI_ENABLED', { infer: true })) {
      throw new ServiceUnavailableException(
        'AI is disabled on this workspace.',
      );
    }

    const workspaceSettings = await this.settings.getSettings(tenantId);
    if (workspaceSettings.aiPermissionLevel === 'read_only') {
      throw new BadRequestException(
        'AI content ideas require draft permission or higher. Go to Content Creator → Settings and set AI permission level to Draft (or higher).',
      );
    }

    await this.credits.assertSufficientCredits(membershipId);

    const brand = await this.brandKit.getBrandKit(tenantId);
    const aiTenantSettings = await this.aiSettings.getOrCreate(tenantId);
    const { provider, model } = this.aiSettings.resolveActiveProvider({
      provider: aiTenantSettings.provider,
      model: aiTenantSettings.model,
    });

    let intelligenceContext = '';
    if (input.includeIntelligence) {
      try {
        const insights = await this.intelligence.getInsights(tenantId);
        const lines: string[] = [];
        for (const rec of insights.recommendations.slice(0, 6)) {
          lines.push(`- [${rec.priority}] ${rec.title}: ${rec.description}`);
        }
        for (const gap of insights.contentGaps.slice(0, 5)) {
          lines.push(`- Content gap on ${gap.label}: ${gap.description}`);
        }
        if (insights.topTopics?.length) {
          lines.push(
            `- Top performing posts: ${insights.topTopics.map((p) => p.title ?? 'Untitled').join('; ')}`,
          );
        }
        if (lines.length) {
          intelligenceContext = lines.join('\n');
        }
      } catch {
        // intelligence is optional context
      }
    }

    const systemPrompt = this.buildSystemPrompt(brand);
    const userPrompt = this.buildUserPrompt(input, intelligenceContext);

    const result = await this.providers.complete(provider, {
      model,
      temperature: 0.85,
      maxTokens: 8192,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    });

    const parsed = this.parseIdeas(result.content, input);
    const creditResult = await this.credits.deductCredits(
      tenantId,
      membershipId,
      null,
      0,
    );

    return {
      ideas: parsed.ideas,
      themes: parsed.themes,
      creditsUsed: creditResult.creditsUsed,
      balanceAfter: creditResult.balanceAfter,
    };
  }

  private buildSystemPrompt(
    brand: Awaited<ReturnType<ContentCreatorBrandKitService['getBrandKit']>>,
  ): string {
    const voice =
      typeof brand.voice === 'object' && brand.voice
        ? JSON.stringify(brand.voice)
        : '{}';
    const rules =
      typeof brand.contentRules === 'object' && brand.contentRules
        ? JSON.stringify(brand.contentRules)
        : '{}';

    return [
      'You are a senior digital marketing strategist specializing in social content ideation.',
      'Return ONLY valid JSON — no markdown fences, no commentary.',
      'Ideas must be specific, actionable, and distinct — not generic placeholders.',
      'Each idea needs a scroll-stopping hook and clear rationale tied to the audience.',
      `Brand voice: ${voice}`,
      `Content rules: ${rules}`,
      'JSON shape:',
      JSON.stringify({
        ideas: [
          {
            title: 'Short working title',
            hook: 'Opening line or video hook',
            format: 'Carousel / slide deck',
            platforms: ['linkedin', 'instagram'],
            angle: 'Contrarian take / how-to / story / etc.',
            rationale: 'Why this works for the audience and objective',
            suggestedCta: 'Specific call to action',
            hashtags: ['tag1', 'tag2'],
            priority: 'high',
            seriesName: 'Optional series name for content_series mode',
          },
        ],
        themes: [
          {
            name: 'Optional weekly theme name',
            description: 'How ideas group together',
            ideaTitles: ['Must match idea titles exactly'],
          },
        ],
      }),
    ].join('\n');
  }

  private buildUserPrompt(
    input: GenerateCreatorContentIdeasInput,
    intelligenceContext: string,
  ): string {
    const platformLines = input.platforms.map(
      (p) => `- ${CREATOR_PLATFORM_LABELS[p]}`,
    );

    const modeGuidance: Record<
      GenerateCreatorContentIdeasInput['brainstormMode'],
      string
    > = {
      balanced: 'Mix educational, engagement, and soft promotional ideas.',
      educational: 'Focus on teachable moments, frameworks, and how-tos.',
      engagement: 'Prioritize questions, debates, polls, and shareable lists.',
      promotional:
        'Value-first ideas that naturally lead to product/service interest.',
      thought_leadership:
        'Bold opinions, trend commentary, and industry insights.',
      seasonal:
        'Tie ideas to current season, holidays, or timely business moments.',
      content_series:
        'Group ideas into 2–3 named series with sequential episode angles.',
    };

    const parts = [
      `Niche / brand focus: ${input.niche}`,
      input.audience ? `Target audience: ${input.audience}` : '',
      input.objective ? `Campaign objective: ${input.objective}` : '',
      input.tone ? `Tone: ${input.tone}` : '',
      input.keywords?.length
        ? `Seed keywords: ${input.keywords.join(', ')}`
        : '',
      `Brainstorm mode: ${input.brainstormMode}`,
      modeGuidance[input.brainstormMode],
      `Generate exactly ${input.ideaCount} unique content ideas.`,
      `Prioritize these platforms (assign 1–3 per idea):\n${platformLines.join('\n')}`,
      `Language: ${input.language ?? 'en-NG'}`,
    ];

    if (intelligenceContext) {
      parts.push(
        `Workspace intelligence (use to fill gaps and avoid repeating weak areas):\n${intelligenceContext}`,
      );
    }

    parts.push(
      'Formats to use across ideas: single posts, carousels, short-form video scripts, threads, stories, polls, case snippets, BTS, live teasers.',
      'Vary formats and platforms. Mark high priority for ideas that address content gaps or strong commercial intent.',
    );

    return parts.filter(Boolean).join('\n\n');
  }

  private parseIdeas(
    raw: string,
    input: GenerateCreatorContentIdeasInput,
  ): { ideas: CreatorContentIdea[]; themes: CreatorContentIdeaTheme[] } {
    const trimmed = raw.trim();
    const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]) as {
          ideas?: Array<{
            title?: string;
            hook?: string;
            format?: string;
            platforms?: string[];
            angle?: string;
            rationale?: string;
            suggestedCta?: string;
            hashtags?: string[];
            priority?: string;
            seriesName?: string;
          }>;
          themes?: Array<{
            name?: string;
            description?: string;
            ideaTitles?: string[];
            ideaIds?: string[];
          }>;
        };

        const ideas: CreatorContentIdea[] = (parsed.ideas ?? [])
          .slice(0, input.ideaCount)
          .map((item, index) => {
            const id = randomUUID();
            const platforms = (item.platforms ?? input.platforms).filter(
              (p): p is CreatorSocialPlatform =>
                input.platforms.includes(p as CreatorSocialPlatform),
            );
            return {
              id,
              title: item.title?.trim() || `Content idea ${index + 1}`,
              hook: item.hook?.trim() || '',
              format: item.format?.trim() || 'Single image post',
              platforms: platforms.length ? platforms : [input.platforms[0]],
              angle: item.angle?.trim() || '',
              rationale: item.rationale?.trim() || '',
              suggestedCta: item.suggestedCta?.trim() || '',
              hashtags: (item.hashtags ?? []).map((tag) =>
                tag.replace(/^#/, '').trim(),
              ),
              priority: this.normalizePriority(item.priority),
              seriesName: item.seriesName?.trim() || undefined,
            };
          });

        const titleToId = new Map(ideas.map((idea) => [idea.title, idea.id]));

        const themes: CreatorContentIdeaTheme[] = (parsed.themes ?? [])
          .filter((theme) => theme.name?.trim())
          .map((theme) => ({
            name: theme.name!.trim(),
            description: theme.description?.trim() || '',
            ideaIds: (theme.ideaTitles ?? [])
              .map((title) => titleToId.get(title.trim()))
              .filter((id): id is string => Boolean(id)),
          }));

        if (ideas.length >= 3) {
          return { ideas, themes };
        }
      } catch {
        // fallback below
      }
    }

    return {
      ideas: this.fallbackIdeas(input),
      themes: [],
    };
  }

  private normalizePriority(value?: string): 'high' | 'medium' | 'low' {
    if (value === 'high' || value === 'low') {
      return value;
    }
    return 'medium';
  }

  private fallbackIdeas(
    input: GenerateCreatorContentIdeasInput,
  ): CreatorContentIdea[] {
    const count = Math.min(input.ideaCount, 6);
    return Array.from({ length: count }, (_, index) => ({
      id: randomUUID(),
      title: `${input.niche} — idea ${index + 1}`,
      hook: `What if ${input.niche} could be simpler for your audience?`,
      format: 'Single image post',
      platforms: [input.platforms[index % input.platforms.length]],
      angle: 'Educational tip',
      rationale: 'Addresses a common pain point in the niche.',
      suggestedCta: 'Save this post for later',
      hashtags: [],
      priority: 'medium' as const,
    }));
  }
}
