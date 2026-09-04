import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '@saas/config';
import {
  CREATOR_PLATFORM_CAPABILITIES,
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import type { GenerateCreatorContentInput } from '@saas/validation';
import { AiCreditService } from '@saas/addon-ai-assistant';
import { AiProviderRegistry } from '@saas/addon-ai-assistant';
import { AiSettingsService } from '@saas/addon-ai-assistant';
import { ContentCreatorBrandKitService } from './content-creator-brand-kit.service';
import { ContentCreatorPostService } from './content-creator-post.service';
import { ContentCreatorSettingsService } from './content-creator-settings.service';

interface GeneratedPlatformContent {
  platform: CreatorSocialPlatform;
  caption?: string;
  hook?: string;
  hashtags?: string[];
}

@Injectable()
export class ContentCreatorAiService {
  constructor(
    private readonly config: ConfigService<EnvConfig, true>,
    private readonly providers: AiProviderRegistry,
    private readonly aiSettings: AiSettingsService,
    private readonly credits: AiCreditService,
    private readonly brandKit: ContentCreatorBrandKitService,
    private readonly settings: ContentCreatorSettingsService,
    private readonly posts: ContentCreatorPostService,
  ) {}

  async generate(
    tenantId: string,
    membershipId: string,
    input: GenerateCreatorContentInput,
  ) {
    if (!this.config.get('AI_ENABLED', { infer: true })) {
      throw new ServiceUnavailableException(
        'AI is disabled on this workspace.',
      );
    }

    const workspaceSettings = await this.settings.getSettings(tenantId);
    const permission = workspaceSettings.aiPermissionLevel;
    if (permission === 'read_only') {
      throw new BadRequestException(
        'AI content generation requires draft permission or higher. Go to Content Creator → Settings and set AI permission level to Draft (or higher).',
      );
    }

    const topic = this.resolveTopic(input);
    const normalizedInput = { ...input, topic };

    await this.credits.assertSufficientCredits(membershipId);

    const brand = await this.brandKit.getBrandKit(tenantId);
    const aiTenantSettings = await this.aiSettings.getOrCreate(tenantId);
    const { provider, model } = this.aiSettings.resolveActiveProvider({
      provider: aiTenantSettings.provider,
      model: aiTenantSettings.model,
    });

    const systemPrompt = this.buildSystemPrompt(brand, normalizedInput);
    const userPrompt = this.buildUserPrompt(normalizedInput);

    const result = await this.providers.complete(provider, {
      model,
      temperature:
        input.mode === 'adapt'
          ? 0.65
          : input.mode === 'from_source'
            ? 0.75
            : 0.7,
      maxTokens: 4096,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    });

    const parsed = this.parseGeneration(result.content, input.platforms);
    const creditResult = await this.credits.deductCredits(
      tenantId,
      membershipId,
      null,
      0,
    );

    let savedPost = null;
    if (input.saveAsDraft) {
      let sharedMedia:
        | Array<{
            mediaAssetId?: string;
            url?: string;
            mimeType?: string;
            sortOrder: number;
          }>
        | undefined;

      if (input.sourcePostId) {
        try {
          const sourcePost = await this.posts.getById(
            tenantId,
            input.sourcePostId,
          );
          const sourceItems = sourcePost.variants.flatMap(
            (variant) => variant.media,
          );
          if (sourceItems.length > 0) {
            sharedMedia = sourceItems.map((item, index) => ({
              mediaAssetId: item.mediaAssetId ?? undefined,
              url: item.url ?? undefined,
              mimeType: item.mimeType ?? undefined,
              sortOrder: index,
            }));
          }
        } catch {
          // Source post may have been removed; continue without media.
        }
      }

      const firstMime = sharedMedia?.[0]?.mimeType ?? '';
      const contentType = firstMime.startsWith('video/')
        ? 'video'
        : firstMime.startsWith('audio/')
          ? 'audio'
          : sharedMedia?.length
            ? 'image'
            : 'post';

      savedPost = await this.posts.create(tenantId, membershipId, {
        title:
          input.title ??
          (input.mode === 'adapt'
            ? `Repurposed: ${topic.slice(0, 220)}`
            : input.mode === 'from_source'
              ? `From source: ${topic.slice(0, 220)}`
              : topic.slice(0, 255)),
        contentType,
        status: 'draft',
        variants: parsed.map((item) => ({
          platform: item.platform,
          caption: item.caption,
          hook: item.hook,
          hashtags: item.hashtags ?? [],
          media: sharedMedia,
        })),
        metadata: {
          aiGenerated: true,
          topic,
          mode: input.mode,
          sourceType: input.sourceType,
          sourceUrl: input.sourceUrl,
          sourcePostId: input.sourcePostId,
          sourceCategory: input.sourceCategory,
          sourceAngle: input.sourceAngle,
          repurposedAt:
            input.mode === 'adapt' ? new Date().toISOString() : undefined,
          generatedFromSourceAt:
            input.mode === 'from_source' ? new Date().toISOString() : undefined,
        },
      });
    }

    return {
      platforms: parsed,
      raw: result.content,
      creditsUsed: creditResult.creditsUsed,
      balanceAfter: creditResult.balanceAfter,
      savedPost,
    };
  }

  private resolveTopic(input: GenerateCreatorContentInput): string {
    const explicit = input.topic?.trim();
    if (explicit) {
      return explicit;
    }

    if (
      (input.mode === 'adapt' || input.mode === 'from_source') &&
      input.sourceText?.trim()
    ) {
      const firstLine =
        input.sourceText
          .split('\n')
          .map((line) => line.trim())
          .find(Boolean) ?? input.sourceText.trim();
      return firstLine.slice(0, 200);
    }

    throw new BadRequestException('Topic or source content is required.');
  }

  private buildSystemPrompt(
    brand: Awaited<ReturnType<ContentCreatorBrandKitService['getBrandKit']>>,
    input: GenerateCreatorContentInput,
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
      input.mode === 'adapt'
        ? 'You are an expert content repurposing strategist for multi-platform social media.'
        : input.mode === 'from_source'
          ? 'You are an expert social content strategist who creates ORIGINAL posts inspired by reference material — never plagiarize.'
          : 'You are an expert social media content strategist.',
      'Return ONLY valid JSON — no markdown fences, no commentary.',
      input.mode === 'adapt'
        ? 'Preserve factual accuracy from the source. Restructure — do not copy verbatim across platforms.'
        : input.mode === 'from_source'
          ? 'Use the source as research only. Write fresh, original copy in the brand voice. Cite ideas, do not copy sentences.'
          : 'Adapt content conventions per platform; do not duplicate the same text everywhere.',
      `Brand voice: ${voice}`,
      `Content rules: ${rules}`,
      `Language: ${input.language ?? 'en-NG'}`,
      input.tone ? `Tone: ${input.tone}` : '',
      'JSON shape:',
      '{"platforms":[{"platform":"instagram","caption":"...","hook":"...","hashtags":["tag1"]}]}',
    ]
      .filter(Boolean)
      .join('\n');
  }

  private buildUserPrompt(input: GenerateCreatorContentInput): string {
    const platformLines = input.platforms.map((platform) => {
      const caps = CREATOR_PLATFORM_CAPABILITIES[platform];
      return `- ${CREATOR_PLATFORM_LABELS[platform]}: publishing=${caps.publishing}, video=${caps.video}, carousel=${caps.carousel}`;
    });

    const parts = [
      input.mode === 'adapt'
        ? `Repurpose brief: ${input.topic}`
        : input.mode === 'from_source'
          ? `Original content brief (inspired by source): ${input.topic}`
          : `Topic: ${input.topic}`,
      input.sourceCategory ? `Source category: ${input.sourceCategory}` : '',
      input.sourceAngle ? `Content angle: ${input.sourceAngle}` : '',
      input.audience ? `Audience: ${input.audience}` : '',
      input.objective ? `Objective: ${input.objective}` : '',
      input.callToAction ? `Call to action: ${input.callToAction}` : '',
      input.keywords?.length ? `Keywords: ${input.keywords.join(', ')}` : '',
      `Mode: ${input.mode}`,
      `Target platforms:\n${platformLines.join('\n')}`,
    ];

    if (input.mode === 'adapt' && input.sourceText) {
      parts.push(
        `Source content to adapt (extract key insights, hooks, and CTAs — rewrite for each platform):\n${input.sourceText}`,
      );
    }

    if (input.mode === 'from_source' && input.sourceText) {
      parts.push(
        `Reference material (use for facts and inspiration only — write original social posts):\n${input.sourceText}`,
      );
    }

    parts.push(
      input.mode === 'hook'
        ? 'Generate ONLY a scroll-stopping hook/opening line for each platform. Keep captions minimal or empty if not needed.'
        : input.mode === 'caption'
          ? 'Generate ONLY the main caption/body copy for each platform. Hooks and hashtags may be empty.'
          : input.mode === 'hashtags'
            ? 'Generate ONLY relevant hashtags (5–15 per platform where appropriate). Caption and hook may be empty.'
            : input.mode === 'adapt'
              ? 'Repurpose into platform-native posts. LinkedIn: thought-leadership angle. X: punchy thread-style hooks. Instagram: visual storytelling + hashtags. TikTok/YouTube Shorts: hook-first scripts in caption. Keep one consistent message, different packaging.'
              : input.mode === 'from_source'
                ? 'Create ORIGINAL platform-native posts inspired by the reference. Do not copy phrasing. LinkedIn: depth and credibility. X: punchy hooks. Instagram: visual narrative + hashtags. TikTok/YouTube: script-style captions. Match the selected content angle and objective.'
                : 'Generate platform-native content. LinkedIn should be professional. X should be concise. Instagram needs caption + CTA + hashtags. TikTok needs hook + short script in caption.',
    );

    return parts.filter(Boolean).join('\n\n');
  }

  private parseGeneration(
    raw: string,
    platforms: CreatorSocialPlatform[],
  ): GeneratedPlatformContent[] {
    const trimmed = raw.trim();
    const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]) as {
          platforms?: GeneratedPlatformContent[];
        };
        if (parsed.platforms?.length) {
          return parsed.platforms.filter((item) =>
            platforms.includes(item.platform),
          );
        }
      } catch {
        // fall through to fallback
      }
    }

    return platforms.map((platform) => ({
      platform,
      caption: trimmed.slice(0, 2200),
      hook: trimmed.split('\n')[0]?.slice(0, 280),
      hashtags: [],
    }));
  }
}
