'use client';

import { flattenContentCreatorNav } from '@saas/constants';
import { useParams } from 'next/navigation';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';
import { ContentCreatorSectionPlaceholder } from '../../../../components/content-creator/content-creator-section-placeholder';

const navByPath = new Map(
  flattenContentCreatorNav().map((item) => [
    item.href.replace('/content-creator/', '').replace('/content-creator', ''),
    item,
  ]),
);

const descriptions: Record<string, string> = {
  create:
    'Unified content creation workspace with AI writer, repurposing, and platform-native generation.',
  library:
    'Searchable repository for drafts, scheduled posts, and published content.',
  publish:
    'Multi-platform composer with previews, optimization, and scheduling.',
  calendar: 'Month, week, day, and list views with drag-and-drop rescheduling.',
  engagement:
    'Unified inbox for comments, mentions, and DMs where APIs support them.',
  automations: 'Comment-to-DM, keyword triggers, and lead capture workflows.',
  'ai-agent': 'AI Creator Agent with tool-based tasks and permission controls.',
  intelligence:
    'Content gaps, best hooks, posting windows, and topic recommendations.',
  analytics: 'Cross-platform performance, growth, and AI insights.',
  'media-studio':
    'Uploads, templates, carousels, quote cards, and AI media generation.',
  campaigns:
    'Organize multi-post campaigns with objectives and performance tracking.',
  'brand-kit':
    'Logos, colors, fonts, voice, and content rules for consistent AI output.',
  approvals: 'Review workflows for teams and agencies before publishing.',
  integrations:
    'Social platforms, AI providers, webhooks, and automation connections.',
  settings: 'Timezone, posting slots, AI permissions, and feature flags.',
};

export default function ContentCreatorSectionPage() {
  const params = useParams<{ segments?: string[] }>();
  const segments = params.segments ?? [];
  const pathKey = segments.join('/');
  const navItem = navByPath.get(pathKey);

  const title = navItem?.label ?? 'Content Creator Suite';
  const description =
    descriptions[segments[0] ?? ''] ??
    'This section is part of the Content Creator Suite rollout. Foundation APIs and navigation are in place — full workflows arrive in upcoming phases.';

  return (
    <ContentCreatorAddonGate title={title} description={description}>
      <ContentCreatorSectionPlaceholder
        title={`${title} — coming in the next phase`}
        description={description}
        primaryHref="/dashboard/content-creator"
        primaryLabel="Back to dashboard"
      />
    </ContentCreatorAddonGate>
  );
}
