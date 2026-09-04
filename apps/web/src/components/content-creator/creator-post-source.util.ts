import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import type { CreatorPostDto } from '@saas/hooks';

export function creatorPostToSourceText(post: CreatorPostDto): string {
  const sections: string[] = [];
  if (post.title) {
    sections.push(`Title: ${post.title}`);
  }
  for (const variant of post.variants) {
    const platform =
      CREATOR_PLATFORM_LABELS[variant.platform as CreatorSocialPlatform] ??
      variant.platform;
    const lines: string[] = [`--- ${platform} ---`];
    if (variant.hook) lines.push(variant.hook);
    if (variant.caption) lines.push(variant.caption);
    const tags = Array.isArray(variant.hashtags)
      ? (variant.hashtags as string[])
      : [];
    if (tags.length) {
      lines.push(
        tags.map((tag) => (tag.startsWith('#') ? tag : `#${tag}`)).join(' '),
      );
    }
    sections.push(lines.join('\n'));
  }
  return sections.join('\n\n');
}
