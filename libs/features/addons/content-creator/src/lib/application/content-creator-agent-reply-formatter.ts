const TOOL_LABELS: Record<string, string> = {
  creator_get_brand_kit: 'Brand kit',
  creator_list_social_accounts: 'Connected accounts',
  creator_list_posts: 'Content library',
  creator_get_post: 'Post details',
  creator_get_calendar: 'Content calendar',
  creator_generate_content: 'Generated content',
  creator_create_draft_post: 'Draft created',
  creator_update_post: 'Post updated',
  creator_schedule_post: 'Post scheduled',
  creator_publish_post: 'Post published',
};

function toolLabel(toolName: string): string {
  return (
    TOOL_LABELS[toolName] ??
    toolName.replace(/^creator_/, '').replace(/_/g, ' ')
  );
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function formatBrandKit(output: Record<string, unknown>): string {
  const lines = [`### ${toolLabel('creator_get_brand_kit')}`];

  const name = asString(output.name);
  if (name) {
    lines.push(`**${name}**`);
  }

  const voice = asString(output.voice);
  if (voice) {
    lines.push(`**Voice:** ${voice}`);
  }

  const colors = asRecord(output.colors);
  if (colors && Object.keys(colors).length > 0) {
    lines.push('', '**Brand colors**');
    for (const [key, value] of Object.entries(colors)) {
      const hex = asString(value);
      if (hex) {
        lines.push(`- ${key.replace(/_/g, ' ')} · \`${hex}\``);
      }
    }
  }

  const rules = asArray(output.contentRules).filter(
    (rule): rule is string =>
      typeof rule === 'string' && rule.trim().length > 0,
  );
  if (rules.length > 0) {
    lines.push('', '**Content rules**');
    for (const rule of rules) {
      lines.push(`- ${rule}`);
    }
  }

  return lines.join('\n');
}

function formatSocialAccounts(output: Record<string, unknown>): string {
  const accounts = asArray(output.accounts) as Array<Record<string, unknown>>;
  const lines = [
    `### ${toolLabel('creator_list_social_accounts')}`,
    `${accounts.length} account${accounts.length === 1 ? '' : 's'} connected`,
    '',
  ];

  if (accounts.length === 0) {
    lines.push('_No social accounts connected yet._');
    return lines.join('\n');
  }

  for (const account of accounts) {
    const platform = asString(account.platform) ?? 'unknown';
    const displayName =
      asString(account.displayName) ?? asString(account.username) ?? 'Account';
    const status = asString(account.status) ?? 'unknown';
    lines.push(
      `- **${capitalize(platform)}** — ${displayName} · ${capitalize(status)}`,
    );
  }

  return lines.join('\n');
}

function formatPostsList(output: Record<string, unknown>): string {
  const items = asArray(output.items) as Array<Record<string, unknown>>;
  const total = Number(output.total ?? items.length);
  const lines = [
    `### ${toolLabel('creator_list_posts')}`,
    `${total} post${total === 1 ? '' : 's'} found`,
    '',
  ];

  if (items.length === 0) {
    lines.push('_No posts match your filters._');
    return lines.join('\n');
  }

  for (const item of items.slice(0, 8)) {
    const title = asString(item.title) ?? 'Untitled';
    const status = asString(item.status) ?? 'draft';
    const platforms = asArray(item.platforms)
      .filter((platform): platform is string => typeof platform === 'string')
      .map(capitalize)
      .join(', ');
    lines.push(
      `- **${title}** · ${capitalize(status)}${platforms ? ` · ${platforms}` : ''}`,
    );
  }

  if (items.length > 8) {
    lines.push(`- _…and ${items.length - 8} more_`);
  }

  return lines.join('\n');
}

function formatPostDetail(output: Record<string, unknown>): string {
  const title = asString(output.title) ?? 'Untitled';
  const status = asString(output.status) ?? 'draft';
  const variants = asArray(output.variants) as Array<Record<string, unknown>>;
  const lines = [
    `### ${toolLabel('creator_get_post')}`,
    `**${title}** · ${capitalize(status)}`,
    '',
  ];

  for (const variant of variants) {
    const platform = capitalize(asString(variant.platform) ?? 'unknown');
    const hook = asString(variant.hook);
    const caption = asString(variant.caption);
    lines.push(`**${platform}**`);
    if (hook) {
      lines.push(`> ${hook}`);
    }
    if (caption) {
      lines.push(caption.length > 220 ? `${caption.slice(0, 220)}…` : caption);
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}

function formatCalendar(output: Record<string, unknown>): string {
  const items = asArray(output.items) as Array<Record<string, unknown>>;
  const lines = [
    `### ${toolLabel('creator_get_calendar')}`,
    `${items.length} item${items.length === 1 ? '' : 's'} in range`,
    '',
  ];

  if (items.length === 0) {
    lines.push('_Nothing scheduled in this period._');
    return lines.join('\n');
  }

  for (const item of items.slice(0, 8)) {
    const title = asString(item.title) ?? 'Untitled';
    const status = asString(item.status) ?? 'draft';
    const when = asString(item.scheduledAt);
    lines.push(
      `- **${title}** · ${capitalize(status)}${when ? ` · ${formatShortDate(when)}` : ''}`,
    );
  }

  return lines.join('\n');
}

function formatGeneratedContent(output: Record<string, unknown>): string {
  const platforms = asArray(output.platforms)
    .filter((platform): platform is string => typeof platform === 'string')
    .map(capitalize);
  const lines = [`### ${toolLabel('creator_generate_content')}`];

  if (platforms.length > 0) {
    lines.push(`Platforms: ${platforms.join(', ')}`);
  }

  if (output.savedPostId) {
    lines.push('', 'Saved as a draft in your content library.');
  }

  return lines.join('\n');
}

function formatSimpleAction(
  toolName: string,
  output: Record<string, unknown>,
): string {
  const title = asString(output.title);
  const status = asString(output.status);
  const lines = [`### ${toolLabel(toolName)}`];

  if (title) {
    lines.push(`**${title}**`);
  }
  if (status) {
    lines.push(`Status: ${capitalize(status)}`);
  }
  if (output.id) {
    lines.push(`ID: \`${String(output.id)}\``);
  }

  return lines.join('\n');
}

function capitalize(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatShortDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatCreatorToolResultMarkdown(
  toolName: string,
  output: Record<string, unknown>,
): string {
  if (output.error) {
    return `### ${toolLabel(toolName)}\nUnable to complete this step: ${String(output.error)}`;
  }

  switch (toolName) {
    case 'creator_get_brand_kit':
      return formatBrandKit(output);
    case 'creator_list_social_accounts':
      return formatSocialAccounts(output);
    case 'creator_list_posts':
      return formatPostsList(output);
    case 'creator_get_post':
      return formatPostDetail(output);
    case 'creator_get_calendar':
      return formatCalendar(output);
    case 'creator_generate_content':
      return formatGeneratedContent(output);
    case 'creator_create_draft_post':
    case 'creator_update_post':
    case 'creator_schedule_post':
    case 'creator_publish_post':
      return formatSimpleAction(toolName, output);
    default:
      return `### ${toolLabel(toolName)}\nCompleted successfully.`;
  }
}

export function formatCreatorToolResultsMarkdown(
  results: Array<{ toolName: string; output: Record<string, unknown> }>,
): string {
  if (results.length === 0) {
    return 'How can I help with your content today?';
  }

  return results
    .map((result) =>
      formatCreatorToolResultMarkdown(result.toolName, result.output),
    )
    .join('\n\n');
}
