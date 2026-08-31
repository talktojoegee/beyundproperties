import { Injectable } from '@nestjs/common';
import {
  ADDON_SLUGS,
  AI_ACTION_CLASSIFICATIONS,
  CreatorAiPermissionLevel,
} from '@saas/constants';
import type { AiRegisteredTool } from '@saas/addon-ai-assistant';
import { CONTENT_CREATOR_PERMISSIONS } from '../content-creator.addon';
import { ContentCreatorAgentToolsService } from './content-creator-agent-tools.service';

export type CreatorAgentToolDefinition = AiRegisteredTool & {
  minPermissionLevel: CreatorAiPermissionLevel;
};

const CREATOR_AGENT_MODULE = 'content-creator';

@Injectable()
export class ContentCreatorAgentToolRegistryService {
  private readonly tools: Map<string, CreatorAgentToolDefinition>;

  constructor(private readonly handlers: ContentCreatorAgentToolsService) {
    this.tools = new Map(this.buildTools().map((tool) => [tool.name, tool]));
  }

  list(): CreatorAgentToolDefinition[] {
    return [...this.tools.values()];
  }

  get(name: string): CreatorAgentToolDefinition | undefined {
    return this.tools.get(name);
  }

  toProviderDefinitions(tools: CreatorAgentToolDefinition[]) {
    return tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: tool.inputSchema,
    }));
  }

  listAvailable(input: {
    permissions: string[];
    aiPermissionLevel: CreatorAiPermissionLevel;
  }): CreatorAgentToolDefinition[] {
    return this.list().filter((tool) => {
      if (
        !tool.requiredPermissions.every((permission) =>
          input.permissions.includes(permission),
        )
      ) {
        return false;
      }
      return (
        permissionLevelRank(input.aiPermissionLevel) >=
        permissionLevelRank(tool.minPermissionLevel)
      );
    });
  }

  private buildTools(): CreatorAgentToolDefinition[] {
    const read = CONTENT_CREATOR_PERMISSIONS.READ;
    const create = CONTENT_CREATOR_PERMISSIONS.CREATE;
    const update = CONTENT_CREATOR_PERMISSIONS.UPDATE;
    const publish = CONTENT_CREATOR_PERMISSIONS.PUBLISH;
    const ai = CONTENT_CREATOR_PERMISSIONS.AI_AGENT;

    return [
      {
        name: 'creator_get_brand_kit',
        description:
          'Get the workspace brand kit: voice, colors, and content rules.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [read, ai],
        requiredAddon: ADDON_SLUGS.CONTENT_CREATOR,
        minPermissionLevel: 'read_only',
        inputSchema: {
          type: 'object',
          properties: {},
          additionalProperties: false,
        },
        handler: (input, context) => this.handlers.getBrandKit(input, context),
      },
      {
        name: 'creator_list_posts',
        description:
          'List content posts with optional status or search filter.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [read, ai],
        requiredAddon: ADDON_SLUGS.CONTENT_CREATOR,
        minPermissionLevel: 'read_only',
        inputSchema: {
          type: 'object',
          properties: {
            page: { type: 'integer', minimum: 1 },
            limit: { type: 'integer', minimum: 1, maximum: 25 },
            search: { type: 'string' },
            status: { type: 'string' },
          },
          additionalProperties: false,
        },
        handler: (input, context) => this.handlers.listPosts(input, context),
      },
      {
        name: 'creator_get_post',
        description: 'Get a single post with variants and publish targets.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [read, ai],
        requiredAddon: ADDON_SLUGS.CONTENT_CREATOR,
        minPermissionLevel: 'read_only',
        inputSchema: {
          type: 'object',
          properties: { postId: { type: 'string', format: 'uuid' } },
          required: ['postId'],
          additionalProperties: false,
        },
        handler: (input, context) => this.handlers.getPost(input, context),
      },
      {
        name: 'creator_list_social_accounts',
        description: 'List connected social accounts available for publishing.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [read, ai],
        requiredAddon: ADDON_SLUGS.CONTENT_CREATOR,
        minPermissionLevel: 'read_only',
        inputSchema: {
          type: 'object',
          properties: {},
          additionalProperties: false,
        },
        handler: (input, context) =>
          this.handlers.listSocialAccounts(input, context),
      },
      {
        name: 'creator_get_calendar',
        description: 'Get scheduled and published content in a date range.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [read, ai],
        requiredAddon: ADDON_SLUGS.CONTENT_CREATOR,
        minPermissionLevel: 'read_only',
        inputSchema: {
          type: 'object',
          properties: {
            from: { type: 'string', format: 'date-time' },
            to: { type: 'string', format: 'date-time' },
          },
          additionalProperties: false,
        },
        handler: (input, context) => this.handlers.getCalendar(input, context),
      },
      {
        name: 'creator_generate_content',
        description:
          'Generate platform-native captions using brand kit context. Optionally save as draft.',
        classification: AI_ACTION_CLASSIFICATIONS.PREPARE,
        requiredPermissions: [create, ai],
        requiredAddon: ADDON_SLUGS.CONTENT_CREATOR,
        minPermissionLevel: 'draft',
        inputSchema: {
          type: 'object',
          properties: {
            topic: { type: 'string' },
            platforms: { type: 'array', items: { type: 'string' } },
            title: { type: 'string' },
            audience: { type: 'string' },
            objective: { type: 'string' },
            saveAsDraft: { type: 'boolean' },
          },
          required: ['topic'],
          additionalProperties: false,
        },
        handler: (input, context) =>
          this.handlers.generateContent(input, context),
      },
      {
        name: 'creator_create_draft_post',
        description:
          'Create a draft post with platform variants and target accounts.',
        classification: AI_ACTION_CLASSIFICATIONS.WRITE,
        requiredPermissions: [create, ai],
        requiredAddon: ADDON_SLUGS.CONTENT_CREATOR,
        minPermissionLevel: 'draft',
        inputSchema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            variants: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  platform: { type: 'string' },
                  caption: { type: 'string' },
                  hook: { type: 'string' },
                  hashtags: { type: 'array', items: { type: 'string' } },
                },
                required: ['platform'],
              },
            },
            targetAccountIds: {
              type: 'array',
              items: { type: 'string', format: 'uuid' },
            },
          },
          required: ['title', 'variants'],
          additionalProperties: false,
        },
        handler: (input, context) =>
          this.handlers.createDraftPost(input, context),
      },
      {
        name: 'creator_update_post',
        description: 'Update an existing draft or scheduled post.',
        classification: AI_ACTION_CLASSIFICATIONS.WRITE,
        requiredPermissions: [update, ai],
        requiredAddon: ADDON_SLUGS.CONTENT_CREATOR,
        minPermissionLevel: 'draft',
        inputSchema: {
          type: 'object',
          properties: {
            postId: { type: 'string', format: 'uuid' },
            title: { type: 'string' },
            variants: { type: 'array', items: { type: 'object' } },
            targetAccountIds: {
              type: 'array',
              items: { type: 'string', format: 'uuid' },
            },
          },
          required: ['postId'],
          additionalProperties: false,
        },
        handler: (input, context) => this.handlers.updatePost(input, context),
      },
      {
        name: 'creator_schedule_post',
        description:
          'Schedule a post for future publishing. Requires user confirmation before execution.',
        classification: AI_ACTION_CLASSIFICATIONS.WRITE,
        requiredPermissions: [publish, ai],
        requiredAddon: ADDON_SLUGS.CONTENT_CREATOR,
        minPermissionLevel: 'schedule',
        confirmationRequired: true,
        inputSchema: {
          type: 'object',
          properties: {
            postId: { type: 'string', format: 'uuid' },
            scheduledAt: { type: 'string', format: 'date-time' },
            useNextSlot: { type: 'boolean' },
            targetIds: {
              type: 'array',
              items: { type: 'string', format: 'uuid' },
            },
          },
          required: ['postId'],
          additionalProperties: false,
        },
        handler: (input, context) => this.handlers.schedulePost(input, context),
      },
      {
        name: 'creator_publish_post',
        description:
          'Publish a post immediately to selected social accounts. Requires user confirmation.',
        classification: AI_ACTION_CLASSIFICATIONS.WRITE,
        requiredPermissions: [publish, ai],
        requiredAddon: ADDON_SLUGS.CONTENT_CREATOR,
        minPermissionLevel: 'publish',
        confirmationRequired: true,
        inputSchema: {
          type: 'object',
          properties: {
            postId: { type: 'string', format: 'uuid' },
            targetIds: {
              type: 'array',
              items: { type: 'string', format: 'uuid' },
            },
          },
          required: ['postId'],
          additionalProperties: false,
        },
        handler: (input, context) => this.handlers.publishPost(input, context),
      },
    ];
  }
}

function permissionLevelRank(level: CreatorAiPermissionLevel): number {
  switch (level) {
    case 'read_only':
      return 0;
    case 'draft':
      return 1;
    case 'schedule':
      return 2;
    case 'publish':
      return 3;
    case 'engagement':
      return 4;
    case 'full_automation':
      return 5;
    default:
      return 0;
  }
}

export { CREATOR_AGENT_MODULE };
