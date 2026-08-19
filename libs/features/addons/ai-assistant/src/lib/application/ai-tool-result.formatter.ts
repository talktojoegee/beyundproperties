const HIDDEN_KEYS = new Set([
  'id',
  'source',
  'fabricated',
  'executed',
  'found',
  'count',
  'message',
  'periodDays',
]);

export function formatToolResultsForUser(
  results: Array<{ toolName: string; output: Record<string, unknown> }>,
): string {
  const sections = results
    .map((result) => formatToolOutput(result.output))
    .filter(Boolean);

  return sections.join('\n\n');
}

function formatToolOutput(output: Record<string, unknown>): string {
  if (typeof output['error'] === 'string' && output['error'].trim()) {
    return output['error'];
  }

  if (output['found'] === false) {
    return 'I could not find a matching record.';
  }

  if (Array.isArray(output['items'])) {
    const items = output['items'] as unknown[];
    if (items.length === 0) {
      if (typeof output['message'] === 'string' && output['message'].trim()) {
        return output['message'];
      }
      if (output['found'] === true) {
        const name = typeof output['name'] === 'string' ? output['name'] : 'this record';
        return `No recent activity was recorded for ${name}.`;
      }
      return 'I could not find a matching record.';
    }

    const heading =
      typeof output['name'] === 'string'
        ? `**Recent activity for ${output['name']}**`
        : null;
    const details = formatRecord({
      email: output['email'],
      employeeNumber: output['employeeNumber'],
      lastLoginAt: output['lastLoginAt'],
    });
    const list = items
      .map((item, index) =>
        typeof item === 'object' && item
          ? formatRecord(item as Record<string, unknown>, index + 1)
          : `${index + 1}. ${String(item)}`,
      )
      .join('\n\n');

    return [heading, details, list].filter(Boolean).join('\n\n');
  }

  const formatted = formatRecord(output);
  return formatted || 'I found a result, but it did not include any displayable fields.';
}

function formatRecord(record: Record<string, unknown>, index?: number): string {
  const lines: string[] = [];
  const label = typeof record['label'] === 'string' ? record['label'] : null;
  const name = typeof record['name'] === 'string' ? record['name'] : null;
  const heading = label || name;

  if (heading) {
    lines.push(index ? `**${index}. ${heading}**` : `**${heading}**`);
  }

  for (const [key, value] of Object.entries(record)) {
    if (HIDDEN_KEYS.has(key) || key === 'label' || key === 'name' || key === 'items') {
      continue;
    }
    const formatted = formatValue(value);
    if (!formatted) {
      continue;
    }
    lines.push(`**${humanizeKey(key)}:** ${formatted}`);
  }

  return lines.join('\n');
}

function formatValue(value: unknown): string | null {
  if (value == null || value === '') {
    return null;
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (typeof value === 'number') {
    return String(value);
  }
  if (typeof value === 'string') {
    return value.startsWith('20') && value.includes('T')
      ? value.slice(0, 10)
      : value;
  }
  if (Array.isArray(value)) {
    const parts = value.map(formatValue).filter(Boolean);
    return parts.length ? parts.join(', ') : null;
  }
  if (typeof value === 'object') {
    const nested = formatRecord(value as Record<string, unknown>);
    return nested || null;
  }
  return String(value);
}

function humanizeKey(key: string) {
  return key
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (letter) => letter.toUpperCase());
}
