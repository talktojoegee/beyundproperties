import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '@saas/config';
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
    const configured = (providerId as AiProviderId | undefined) ??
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
}
