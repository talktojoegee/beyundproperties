import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '@saas/config';
import { AI_DEFAULT_MODELS, resolveAiModel } from '@saas/constants';
import type {
  AiCompletionOptions,
  AiCompletionResult,
  AiProviderId,
  AiProviderInterface,
} from '../../domain/ai.types';
import { AnthropicProvider } from './anthropic.provider';
import { GoogleAiProvider } from './google.provider';
import { OpenAiProvider } from './openai.provider';

@Injectable()
export class AiProviderRegistry {
  private readonly providers: Map<AiProviderId, AiProviderInterface>;

  constructor(
    private readonly config: ConfigService<EnvConfig, true>,
    openAi: OpenAiProvider,
    anthropic: AnthropicProvider,
    google: GoogleAiProvider,
  ) {
    this.providers = new Map<AiProviderId, AiProviderInterface>([
      ['openai', openAi as AiProviderInterface],
      ['anthropic', anthropic as AiProviderInterface],
      ['google', google as AiProviderInterface],
    ]);
  }

  resolve(providerId?: string): AiProviderInterface {
    const configured =
      (providerId as AiProviderId | undefined) ??
      (this.config.get('AI_DEFAULT_PROVIDER', { infer: true }) as AiProviderId);

    const provider = this.providers.get(configured);
    if (!provider) {
      throw new ServiceUnavailableException(
        `AI provider "${configured}" is not supported`,
      );
    }

    if (!provider.isConfigured()) {
      throw new ServiceUnavailableException(
        `AI provider "${configured}" is not configured. Set the required API key in environment variables.`,
      );
    }

    return provider;
  }

  async complete(
    providerId: string,
    options: AiCompletionOptions,
  ): Promise<AiCompletionResult> {
    return this.resolve(providerId).complete(options);
  }

  async completeWithFallback(
    preferredProviderId: string,
    preferredModel: string,
    options: AiCompletionOptions,
  ): Promise<AiCompletionResult> {
    const candidates = this.buildCompletionCandidates(
      preferredProviderId,
      preferredModel,
    );

    if (candidates.length === 0) {
      throw new ServiceUnavailableException(
        'No AI provider is configured. Set OPENAI_API_KEY, GOOGLE_AI_API_KEY, or ANTHROPIC_API_KEY.',
      );
    }

    let lastError: Error | null = null;
    for (const candidate of candidates) {
      try {
        return await this.resolve(candidate.providerId).complete({
          ...options,
          model: candidate.model,
        });
      } catch (error) {
        lastError =
          error instanceof Error
            ? error
            : new Error(String(error ?? 'Unknown error'));
      }
    }

    throw new ServiceUnavailableException(
      lastError?.message ??
        'No configured AI provider could enhance the prompt. Check API keys and provider settings.',
    );
  }

  private buildCompletionCandidates(
    preferredProviderId: string,
    preferredModel: string,
  ) {
    const preferred = preferredProviderId as AiProviderId;
    const ordered: AiProviderId[] = [
      preferred,
      'openai',
      'google',
      'anthropic',
    ];
    const seen = new Set<AiProviderId>();
    const candidates: Array<{ providerId: AiProviderId; model: string }> = [];

    for (const providerId of ordered) {
      if (seen.has(providerId)) {
        continue;
      }
      seen.add(providerId);

      const provider = this.providers.get(providerId);
      if (!provider?.isConfigured()) {
        continue;
      }

      candidates.push({
        providerId,
        model:
          providerId === preferred
            ? resolveAiModel(providerId, preferredModel)
            : AI_DEFAULT_MODELS[providerId],
      });
    }

    return candidates;
  }
}
