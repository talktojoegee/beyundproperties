import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { AuthenticatedUser } from '@saas/domain-identity';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  approveCreatorPostSchema,
  confirmCreatorAgentActionSchema,
  createCreatorAutomationSchema,
  createCreatorCampaignSchema,
  createCreatorMediaTemplateSchema,
  createCreatorPostSchema,
  createCreatorScheduleSlotSchema,
  createCreatorSocialGroupSchema,
  setCreatorSocialGroupMembersSchema,
  updateCreatorSocialGroupSchema,
  creatorAgentChatSchema,
  creatorOAuthCallbackSchema,
  creatorOAuthStartSchema,
  extractCreatorSourceSchema,
  generateCreatorContentSchema,
  generateCreatorContentIdeasSchema,
  listCreatorAnalyticsPostsSchema,
  listCreatorAnalyticsSchema,
  listCreatorCalendarSchema,
  listCreatorEngagementSchema,
  listCreatorMediaAssetsSchema,
  listCreatorPostsSchema,
  nextCreatorSlotSchema,
  publishCreatorPostSchema,
  rejectCreatorPostSchema,
  replyCreatorEngagementSchema,
  scheduleCreatorPostSchema,
  updateCreatorAutomationSchema,
  updateCreatorBrandKitSchema,
  updateCreatorCampaignSchema,
  updateCreatorEngagementSchema,
  updateCreatorMediaTemplateSchema,
  updateCreatorPostSchema,
  updateCreatorScheduleSlotSchema,
  updateCreatorSettingsSchema,
} from '@saas/validation';
import { z } from 'zod';
import {
  ContentCreatorDashboardService,
  CreatorDashboardRange,
} from '../application/content-creator-dashboard.service';
import { ContentCreatorAiService } from '../application/content-creator-ai.service';
import { ContentCreatorIdeasService } from '../application/content-creator-ideas.service';
import { ContentCreatorAgentService } from '../application/content-creator-agent.service';
import { ContentCreatorAnalyticsService } from '../application/content-creator-analytics.service';
import { ContentCreatorAnalyticsSyncService } from '../application/content-creator-analytics-sync.service';
import { ContentCreatorAutomationRunnerService } from '../application/content-creator-automation-runner.service';
import { ContentCreatorApprovalService } from '../application/content-creator-approval.service';
import { ContentCreatorAutomationService } from '../application/content-creator-automation.service';
import { ContentCreatorBrandKitService } from '../application/content-creator-brand-kit.service';
import { ContentCreatorCampaignService } from '../application/content-creator-campaign.service';
import { ContentCreatorIntelligenceService } from '../application/content-creator-intelligence.service';
import { ContentCreatorIntegrationsService } from '../application/content-creator-integrations.service';
import { ContentCreatorPostService } from '../application/content-creator-post.service';
import { ContentCreatorPublishService } from '../application/content-creator-publish.service';
import { ContentCreatorCalendarService } from '../application/content-creator-calendar.service';
import { ContentCreatorEngagementService } from '../application/content-creator-engagement.service';
import { ContentCreatorMediaService } from '../application/content-creator-media.service';
import { ContentCreatorScheduleSlotService } from '../application/content-creator-schedule-slot.service';
import { ContentCreatorSettingsService } from '../application/content-creator-settings.service';
import { ContentCreatorSocialAccountService } from '../application/content-creator-social-account.service';
import { ContentCreatorSourceExtractorService } from '../application/content-creator-source-extractor.service';
import { CONTENT_CREATOR_PERMISSIONS } from '../content-creator.addon';

const dashboardRangeSchema = z.enum([
  'today',
  'yesterday',
  '7d',
  '30d',
  '90d',
  'custom',
]);

@Controller('content-creator')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CONTENT_CREATOR)
export class ContentCreatorController {
  constructor(
    private readonly dashboard: ContentCreatorDashboardService,
    private readonly settings: ContentCreatorSettingsService,
    private readonly brandKit: ContentCreatorBrandKitService,
    private readonly socialAccounts: ContentCreatorSocialAccountService,
    private readonly posts: ContentCreatorPostService,
    private readonly ai: ContentCreatorAiService,
    private readonly ideas: ContentCreatorIdeasService,
    private readonly sourceExtractor: ContentCreatorSourceExtractorService,
    private readonly agent: ContentCreatorAgentService,
    private readonly publish: ContentCreatorPublishService,
    private readonly calendar: ContentCreatorCalendarService,
    private readonly scheduleSlots: ContentCreatorScheduleSlotService,
    private readonly engagement: ContentCreatorEngagementService,
    private readonly mediaStudio: ContentCreatorMediaService,
    private readonly analytics: ContentCreatorAnalyticsService,
    private readonly analyticsSync: ContentCreatorAnalyticsSyncService,
    private readonly automationRunner: ContentCreatorAutomationRunnerService,
    private readonly approvals: ContentCreatorApprovalService,
    private readonly campaigns: ContentCreatorCampaignService,
    private readonly automations: ContentCreatorAutomationService,
    private readonly intelligence: ContentCreatorIntelligenceService,
    private readonly integrations: ContentCreatorIntegrationsService,
  ) {}

  @Get('health')
  health() {
    return {
      addon: ADDON_SLUGS.CONTENT_CREATOR,
      status: 'ok',
    };
  }

  @Get('overview')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  overview(
    @CurrentTenant() tenant: TenantContextData,
    @Query('range') range?: string,
  ) {
    const parsed = dashboardRangeSchema.safeParse(range ?? '30d');
    return this.dashboard.getOverview(
      tenant.tenantId!,
      (parsed.success ? parsed.data : '30d') as CreatorDashboardRange,
    );
  }

  @Get('analytics/overview')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  analyticsOverview(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCreatorAnalyticsSchema.parse(query);
    return this.analytics.getOverview(tenant.tenantId!, parsed.range);
  }

  @Post('analytics/sync')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.UPDATE)
  syncAnalytics(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.analyticsSync.syncTenant(tenant.tenantId!, user.membershipId);
  }

  @Get('analytics/posts')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  analyticsPosts(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.analytics.getPosts(
      tenant.tenantId!,
      listCreatorAnalyticsPostsSchema.parse(query),
    );
  }

  @Get('analytics/platforms')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  analyticsPlatforms(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.analytics.getPlatforms(
      tenant.tenantId!,
      listCreatorAnalyticsSchema.parse(query),
    );
  }

  @Get('settings')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  getSettings(@CurrentTenant() tenant: TenantContextData) {
    return this.settings.getSettings(tenant.tenantId!);
  }

  @Patch('settings')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.MANAGE_SETTINGS)
  updateSettings(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(updateCreatorSettingsSchema))
    body: z.infer<typeof updateCreatorSettingsSchema>,
  ) {
    return this.settings.updateSettings(
      tenant.tenantId!,
      user.membershipId,
      body,
    );
  }

  @Get('brand-kit')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  getBrandKit(@CurrentTenant() tenant: TenantContextData) {
    return this.brandKit.getBrandKit(tenant.tenantId!);
  }

  @Patch('brand-kit')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.UPDATE)
  updateBrandKit(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(updateCreatorBrandKitSchema))
    body: z.infer<typeof updateCreatorBrandKitSchema>,
  ) {
    return this.brandKit.updateBrandKit(
      tenant.tenantId!,
      user.membershipId,
      body,
    );
  }

  @Get('social-accounts/providers')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listProviders() {
    return this.socialAccounts.listProviders();
  }

  @Get('social-accounts')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listAccounts(@CurrentTenant() tenant: TenantContextData) {
    return this.socialAccounts.listAccounts(tenant.tenantId!);
  }

  @Get('social-accounts/health')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  accountHealth(@CurrentTenant() tenant: TenantContextData) {
    return this.socialAccounts.getAccountHealth(tenant.tenantId!);
  }

  @Post('social-accounts/connect/:platform')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.MANAGE_ACCOUNTS)
  startConnect(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('platform') platform: string,
    @Body(ZodBody(creatorOAuthStartSchema))
    body: z.infer<typeof creatorOAuthStartSchema>,
  ) {
    return this.socialAccounts.startOAuth(
      tenant.tenantId!,
      user.membershipId!,
      platform,
      { accountId: body.accountId },
    );
  }

  @Post('social-accounts/oauth/callback')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.MANAGE_ACCOUNTS)
  completeConnect(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(creatorOAuthCallbackSchema))
    body: z.infer<typeof creatorOAuthCallbackSchema>,
  ) {
    return this.socialAccounts.completeOAuth(
      tenant.tenantId!,
      user.membershipId!,
      body.code,
      body.state,
    );
  }

  @Post('social-accounts/sync/:platform')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.MANAGE_ACCOUNTS)
  syncPlatformAccounts(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('platform') platform: string,
  ) {
    return this.socialAccounts.syncPlatformAccounts(
      tenant.tenantId!,
      user.membershipId!,
      platform,
    );
  }

  @Delete('social-accounts/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.MANAGE_ACCOUNTS)
  disconnect(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.socialAccounts.disconnectAccount(
      tenant.tenantId!,
      id,
      user.membershipId,
    );
  }

  @Get('social-account-groups')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listGroups(@CurrentTenant() tenant: TenantContextData) {
    return this.socialAccounts.listGroups(tenant.tenantId!);
  }

  @Post('social-account-groups')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.MANAGE_ACCOUNTS)
  createGroup(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createCreatorSocialGroupSchema))
    body: z.infer<typeof createCreatorSocialGroupSchema>,
  ) {
    return this.socialAccounts.createGroup(tenant.tenantId!, body);
  }

  @Patch('social-account-groups/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.MANAGE_ACCOUNTS)
  updateGroup(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Body(ZodBody(updateCreatorSocialGroupSchema))
    body: z.infer<typeof updateCreatorSocialGroupSchema>,
  ) {
    return this.socialAccounts.updateGroup(tenant.tenantId!, id, body);
  }

  @Put('social-account-groups/:id/members')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.MANAGE_ACCOUNTS)
  setGroupMembers(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Body(ZodBody(setCreatorSocialGroupMembersSchema))
    body: z.infer<typeof setCreatorSocialGroupMembersSchema>,
  ) {
    return this.socialAccounts.setGroupMembers(
      tenant.tenantId!,
      id,
      body.accountIds,
    );
  }

  @Get('posts')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listPosts(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.posts.list(
      tenant.tenantId!,
      listCreatorPostsSchema.parse(query),
    );
  }

  @Get('posts/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  getPost(@CurrentTenant() tenant: TenantContextData, @Param('id') id: string) {
    return this.posts.getById(tenant.tenantId!, id);
  }

  @Get('posts/:id/media/download')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  downloadPostMedia(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.mediaStudio.getPostMediaDownloadPayload(tenant.tenantId!, id);
  }

  @Post('posts')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.CREATE)
  createPost(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createCreatorPostSchema))
    body: z.infer<typeof createCreatorPostSchema>,
  ) {
    return this.posts.create(tenant.tenantId!, user.membershipId, body);
  }

  @Patch('posts/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.UPDATE)
  updatePost(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(ZodBody(updateCreatorPostSchema))
    body: z.infer<typeof updateCreatorPostSchema>,
  ) {
    return this.posts.update(tenant.tenantId!, id, user.membershipId, body);
  }

  @Post('posts/:id/duplicate')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.CREATE)
  duplicatePost(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.posts.duplicate(tenant.tenantId!, id, user.membershipId);
  }

  @Delete('posts/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.UPDATE)
  deletePost(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.posts.remove(tenant.tenantId!, id, user.membershipId);
  }

  @Post('ai/generate')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.AI_AGENT)
  generateContent(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(generateCreatorContentSchema))
    body: z.infer<typeof generateCreatorContentSchema>,
  ) {
    return this.ai.generate(tenant.tenantId!, user.membershipId!, body);
  }

  @Post('ai/ideas')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.AI_AGENT)
  generateContentIdeas(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(generateCreatorContentIdeasSchema))
    body: z.infer<typeof generateCreatorContentIdeasSchema>,
  ) {
    return this.ideas.generate(tenant.tenantId!, user.membershipId!, body);
  }

  @Post('sources/extract')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.AI_AGENT)
  extractSource(
    @Body(ZodBody(extractCreatorSourceSchema))
    body: z.infer<typeof extractCreatorSourceSchema>,
  ) {
    return this.sourceExtractor.extractFromUrl(body);
  }

  @Get('calendar')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  getCalendar(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.calendar.getCalendar(
      tenant.tenantId!,
      listCreatorCalendarSchema.parse(query),
    );
  }

  @Get('schedule-slots')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listScheduleSlots(@CurrentTenant() tenant: TenantContextData) {
    return this.scheduleSlots.list(tenant.tenantId!);
  }

  @Get('schedule-slots/next-available')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.PUBLISH)
  nextScheduleSlot(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.scheduleSlots.findNextAvailableSlot(
      tenant.tenantId!,
      nextCreatorSlotSchema.parse(query),
    );
  }

  @Post('schedule-slots')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.MANAGE_SETTINGS)
  createScheduleSlot(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createCreatorScheduleSlotSchema))
    body: z.infer<typeof createCreatorScheduleSlotSchema>,
  ) {
    return this.scheduleSlots.create(tenant.tenantId!, body);
  }

  @Patch('schedule-slots/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.MANAGE_SETTINGS)
  updateScheduleSlot(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Body(ZodBody(updateCreatorScheduleSlotSchema))
    body: z.infer<typeof updateCreatorScheduleSlotSchema>,
  ) {
    return this.scheduleSlots.update(tenant.tenantId!, id, body);
  }

  @Delete('schedule-slots/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.MANAGE_SETTINGS)
  deleteScheduleSlot(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.scheduleSlots.remove(tenant.tenantId!, id);
  }

  @Post('posts/:id/schedule')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.PUBLISH)
  schedulePost(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(ZodBody(scheduleCreatorPostSchema))
    body: z.infer<typeof scheduleCreatorPostSchema>,
  ) {
    return this.publish.schedule(tenant.tenantId!, id, user.membershipId, body);
  }

  @Post('posts/:id/publish')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.PUBLISH)
  publishPost(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(ZodBody(publishCreatorPostSchema))
    body: z.infer<typeof publishCreatorPostSchema>,
  ) {
    return this.publish.publishNow(
      tenant.tenantId!,
      id,
      user.membershipId,
      body,
    );
  }

  @Post('posts/:id/retry-failed')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.PUBLISH)
  retryFailedPost(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.publish.retryFailed(tenant.tenantId!, id, user.membershipId);
  }

  @Post('posts/:id/cancel-schedule')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.PUBLISH)
  cancelSchedule(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.publish.cancelSchedule(tenant.tenantId!, id, user.membershipId);
  }

  @Get('posts/:id/publish-status')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  publishStatus(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.publish.getPublishStatus(tenant.tenantId!, id);
  }

  @Get('agent/prompts')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.AI_AGENT)
  agentPrompts() {
    return { prompts: this.agent.getSuggestedPrompts() };
  }

  @Get('agent/conversations')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.AI_AGENT)
  listAgentConversations(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.agent.listConversations(tenant.tenantId!, user.membershipId!);
  }

  @Get('agent/conversations/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.AI_AGENT)
  getAgentConversation(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.agent.getConversation(tenant.tenantId!, user.membershipId!, id);
  }

  @Post('agent/chat')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.AI_AGENT)
  agentChat(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(creatorAgentChatSchema))
    body: z.infer<typeof creatorAgentChatSchema>,
  ) {
    return this.agent.chat(user, tenant.tenantId!, body);
  }

  @Post('agent/actions/:id/confirm')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.AI_AGENT)
  confirmAgentAction(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(ZodBody(confirmCreatorAgentActionSchema))
    body: z.infer<typeof confirmCreatorAgentActionSchema>,
  ) {
    return this.agent.confirmAction(user, tenant.tenantId!, id, body);
  }

  @Get('engagement/summary')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  engagementSummary(@CurrentTenant() tenant: TenantContextData) {
    return this.engagement.getSummary(tenant.tenantId!);
  }

  @Get('media/assets')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listMediaAssets(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.mediaStudio.listAssets(
      tenant.tenantId!,
      listCreatorMediaAssetsSchema.parse(query),
    );
  }

  @Get('media/assets/:id/download')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  downloadMediaAsset(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.mediaStudio.getAssetDownloadPayload(tenant.tenantId!, id);
  }

  @Get('media/templates')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listMediaTemplates(@CurrentTenant() tenant: TenantContextData) {
    return this.mediaStudio.listTemplates(tenant.tenantId!);
  }

  @Post('media/templates')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.CREATE)
  createMediaTemplate(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createCreatorMediaTemplateSchema))
    body: z.infer<typeof createCreatorMediaTemplateSchema>,
  ) {
    return this.mediaStudio.createTemplate(
      tenant.tenantId!,
      user.membershipId,
      body,
    );
  }

  @Patch('media/templates/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.UPDATE)
  updateMediaTemplate(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(ZodBody(updateCreatorMediaTemplateSchema))
    body: z.infer<typeof updateCreatorMediaTemplateSchema>,
  ) {
    return this.mediaStudio.updateTemplate(
      tenant.tenantId!,
      id,
      user.membershipId,
      body,
    );
  }

  @Delete('media/templates/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.UPDATE)
  deleteMediaTemplate(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.mediaStudio.deleteTemplate(
      tenant.tenantId!,
      id,
      user.membershipId,
    );
  }

  @Get('engagement')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listEngagement(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.engagement.list(
      tenant.tenantId!,
      listCreatorEngagementSchema.parse(query),
    );
  }

  @Post('engagement/sync')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.UPDATE)
  syncEngagement(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.engagement.syncTenant(tenant.tenantId!, user.membershipId);
  }

  @Patch('engagement/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.UPDATE)
  updateEngagement(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(ZodBody(updateCreatorEngagementSchema))
    body: z.infer<typeof updateCreatorEngagementSchema>,
  ) {
    return this.engagement.updateStatus(
      tenant.tenantId!,
      id,
      user.membershipId,
      body,
    );
  }

  @Post('engagement/:id/reply')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.UPDATE)
  replyEngagement(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(ZodBody(replyCreatorEngagementSchema))
    body: z.infer<typeof replyCreatorEngagementSchema>,
  ) {
    return this.engagement.reply(tenant.tenantId!, id, user.membershipId, body);
  }

  @Get('approvals')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listApprovals(
    @CurrentTenant() tenant: TenantContextData,
    @Query('status') status?: string,
  ) {
    return this.approvals.list(tenant.tenantId!, status ?? 'pending_review');
  }

  @Post('posts/:id/submit-for-review')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.UPDATE)
  submitForReview(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.approvals.submitForReview(
      tenant.tenantId!,
      id,
      user.membershipId,
    );
  }

  @Post('posts/:id/approve')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.PUBLISH)
  approvePost(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(ZodBody(approveCreatorPostSchema))
    body: z.infer<typeof approveCreatorPostSchema>,
  ) {
    return this.approvals.approve(
      tenant.tenantId!,
      id,
      user.membershipId,
      body.note,
    );
  }

  @Post('posts/:id/reject')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.PUBLISH)
  rejectPost(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(ZodBody(rejectCreatorPostSchema))
    body: z.infer<typeof rejectCreatorPostSchema>,
  ) {
    return this.approvals.reject(
      tenant.tenantId!,
      id,
      user.membershipId,
      body.reason,
    );
  }

  @Get('campaigns')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listCampaigns(@CurrentTenant() tenant: TenantContextData) {
    return this.campaigns.list(tenant.tenantId!);
  }

  @Get('campaigns/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  getCampaign(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.campaigns.getById(tenant.tenantId!, id);
  }

  @Post('campaigns')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.CREATE)
  createCampaign(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createCreatorCampaignSchema))
    body: z.infer<typeof createCreatorCampaignSchema>,
  ) {
    return this.campaigns.create(tenant.tenantId!, user.membershipId, body);
  }

  @Patch('campaigns/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.UPDATE)
  updateCampaign(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(ZodBody(updateCreatorCampaignSchema))
    body: z.infer<typeof updateCreatorCampaignSchema>,
  ) {
    return this.campaigns.update(tenant.tenantId!, id, user.membershipId, body);
  }

  @Delete('campaigns/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.UPDATE)
  deleteCampaign(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.campaigns.remove(tenant.tenantId!, id, user.membershipId);
  }

  @Get('automations')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listAutomations(@CurrentTenant() tenant: TenantContextData) {
    return this.automations.list(tenant.tenantId!);
  }

  @Get('automations/runs')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listAutomationRuns(@CurrentTenant() tenant: TenantContextData) {
    return this.automationRunner.listRecentRuns(tenant.tenantId!);
  }

  @Post('automations')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.MANAGE_AUTOMATIONS)
  createAutomation(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createCreatorAutomationSchema))
    body: z.infer<typeof createCreatorAutomationSchema>,
  ) {
    return this.automations.create(tenant.tenantId!, user.membershipId, body);
  }

  @Patch('automations/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.MANAGE_AUTOMATIONS)
  updateAutomation(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(ZodBody(updateCreatorAutomationSchema))
    body: z.infer<typeof updateCreatorAutomationSchema>,
  ) {
    return this.automations.update(
      tenant.tenantId!,
      id,
      user.membershipId,
      body,
    );
  }

  @Delete('automations/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.MANAGE_AUTOMATIONS)
  deleteAutomation(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.automations.remove(tenant.tenantId!, id, user.membershipId);
  }

  @Get('intelligence')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  getIntelligence(@CurrentTenant() tenant: TenantContextData) {
    return this.intelligence.getInsights(tenant.tenantId!);
  }

  @Get('integrations')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  integrationsStatus(@CurrentTenant() tenant: TenantContextData) {
    return this.integrations.getStatus(tenant.tenantId!);
  }
}
