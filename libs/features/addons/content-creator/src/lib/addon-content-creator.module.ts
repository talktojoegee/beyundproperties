import { Module } from '@nestjs/common';
import { AddonAiAssistantModule } from '@saas/addon-ai-assistant';
import { AuthModule } from '@saas/auth';
import { PermissionsModule } from '@saas/permissions';
import { TenancyModule } from '@saas/tenancy';
import { ContentCreatorAgentService } from './application/content-creator-agent.service';
import { ContentCreatorAgentToolsService } from './application/content-creator-agent-tools.service';
import { ContentCreatorAgentToolExecutorService } from './application/content-creator-agent-tool-executor.service';
import { ContentCreatorAgentToolRegistryService } from './application/content-creator-agent-tool-registry.service';
import { ContentCreatorAiService } from './application/content-creator-ai.service';
import { ContentCreatorIdeasService } from './application/content-creator-ideas.service';
import { ContentCreatorAnalyticsService } from './application/content-creator-analytics.service';
import { ContentCreatorAnalyticsSyncService } from './application/content-creator-analytics-sync.service';
import { ContentCreatorAutomationRunnerService } from './application/content-creator-automation-runner.service';
import { ContentCreatorApprovalService } from './application/content-creator-approval.service';
import { ContentCreatorAutomationService } from './application/content-creator-automation.service';
import { ContentCreatorAuditService } from './application/content-creator-audit.service';
import { ContentCreatorBrandKitService } from './application/content-creator-brand-kit.service';
import { ContentCreatorCampaignService } from './application/content-creator-campaign.service';
import { ContentCreatorIntelligenceService } from './application/content-creator-intelligence.service';
import { ContentCreatorIntegrationsService } from './application/content-creator-integrations.service';
import { ContentCreatorDashboardService } from './application/content-creator-dashboard.service';
import { ContentCreatorDefaultsService } from './application/content-creator-defaults.service';
import { ContentCreatorEngagementService } from './application/content-creator-engagement.service';
import { ContentCreatorEngagementSyncService } from './application/content-creator-engagement-sync.service';
import { ContentCreatorEngagementSchedulerService } from './application/content-creator-engagement-scheduler.service';
import { ContentCreatorMediaService } from './application/content-creator-media.service';
import { ContentCreatorStudioService } from './application/content-creator-studio.service';
import { ContentCreatorStudioPollerService } from './application/content-creator-studio-poller.service';
import { CreatorS3StorageService } from './application/creator-s3-storage.service';
import { PoyoClient } from './application/poyo.client';
import { ContentCreatorPostService } from './application/content-creator-post.service';
import { ContentCreatorPublishService } from './application/content-creator-publish.service';
import { ContentCreatorPublishSchedulerService } from './application/content-creator-publish-scheduler.service';
import { ContentCreatorQueueService } from './application/content-creator-queue.service';
import { ContentCreatorCalendarService } from './application/content-creator-calendar.service';
import { ContentCreatorScheduleSlotService } from './application/content-creator-schedule-slot.service';
import { ContentCreatorSettingsService } from './application/content-creator-settings.service';
import { ContentCreatorSocialAccountService } from './application/content-creator-social-account.service';
import { ContentCreatorSourceExtractorService } from './application/content-creator-source-extractor.service';
import {
  ContentCreatorAddon,
  contentCreatorAddonProvider,
} from './content-creator.addon';
import {
  CreatorTokenCryptoService,
  FacebookSocialProvider,
  InstagramSocialProvider,
  LinkedInSocialProvider,
  SocialProviderRegistry,
} from './infrastructure/social-provider.registry';
import { ContentCreatorController } from './presentation/content-creator.controller';
import { ContentCreatorStudioController } from './presentation/content-creator-studio.controller';
import { PoyoWebhookController } from './presentation/poyo-webhook.controller';
import { YoutubeThumbnailModule } from './youtube-thumbnail/youtube-thumbnail.module';

@Module({
  imports: [
    AuthModule,
    TenancyModule,
    PermissionsModule,
    AddonAiAssistantModule,
    YoutubeThumbnailModule,
  ],
  controllers: [
    ContentCreatorController,
    ContentCreatorStudioController,
    PoyoWebhookController,
  ],
  providers: [
    ContentCreatorAddon,
    contentCreatorAddonProvider,
    ContentCreatorDefaultsService,
    ContentCreatorAuditService,
    ContentCreatorSettingsService,
    ContentCreatorBrandKitService,
    ContentCreatorDashboardService,
    ContentCreatorSocialAccountService,
    ContentCreatorSourceExtractorService,
    ContentCreatorPostService,
    ContentCreatorAiService,
    ContentCreatorIdeasService,
    ContentCreatorPublishService,
    ContentCreatorQueueService,
    ContentCreatorPublishSchedulerService,
    ContentCreatorCalendarService,
    ContentCreatorScheduleSlotService,
    ContentCreatorAgentService,
    ContentCreatorAgentToolsService,
    ContentCreatorAgentToolRegistryService,
    ContentCreatorAgentToolExecutorService,
    ContentCreatorEngagementService,
    ContentCreatorEngagementSyncService,
    ContentCreatorEngagementSchedulerService,
    ContentCreatorMediaService,
    ContentCreatorStudioService,
    ContentCreatorStudioPollerService,
    CreatorS3StorageService,
    PoyoClient,
    ContentCreatorAnalyticsService,
    ContentCreatorAnalyticsSyncService,
    ContentCreatorAutomationRunnerService,
    ContentCreatorApprovalService,
    ContentCreatorCampaignService,
    ContentCreatorAutomationService,
    ContentCreatorIntelligenceService,
    ContentCreatorIntegrationsService,
    CreatorTokenCryptoService,
    FacebookSocialProvider,
    InstagramSocialProvider,
    LinkedInSocialProvider,
    SocialProviderRegistry,
  ],
  exports: [contentCreatorAddonProvider, YoutubeThumbnailModule],
})
export class AddonContentCreatorModule {}
