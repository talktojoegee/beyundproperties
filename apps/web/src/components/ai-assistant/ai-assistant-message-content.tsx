'use client';

import { AiAssistantMarkdown } from './ai-assistant-markdown';
import { AiToolResultCard } from './ai-tool-result-card';

type MessageSegment =
  | { type: 'markdown'; text: string }
  | { type: 'tool-result'; toolName: string; data: Record<string, unknown> };

const LEGACY_TOOL_BLOCK = /\*\*([^*]+)\*\*\s*\n```(?:json)?\s*\n([\s\S]*?)```/g;

export function parseAssistantMessageContent(
  content: string,
): MessageSegment[] {
  const segments: MessageSegment[] = [];
  let lastIndex = 0;

  for (const match of content.matchAll(LEGACY_TOOL_BLOCK)) {
    const index = match.index ?? 0;

    if (index > lastIndex) {
      const text = content.slice(lastIndex, index).trim();
      if (text) {
        segments.push({ type: 'markdown', text });
      }
    }

    const toolName = (match[1] ?? '').trim();
    const rawJson = match[2] ?? '{}';

    try {
      const data = JSON.parse(rawJson) as Record<string, unknown>;
      segments.push({ type: 'tool-result', toolName, data });
    } catch {
      segments.push({ type: 'markdown', text: match[0] });
    }

    lastIndex = index + match[0].length;
  }

  if (lastIndex < content.length) {
    const text = content.slice(lastIndex).trim();
    if (text) {
      segments.push({ type: 'markdown', text });
    }
  }

  if (segments.length === 0 && content.trim()) {
    segments.push({ type: 'markdown', text: content.trim() });
  }

  return segments;
}

export function assistantMessageHasToolResults(content: string): boolean {
  return parseAssistantMessageContent(content).some(
    (segment) => segment.type === 'tool-result',
  );
}

export function AiAssistantMessageContent({
  content,
  collapsed = false,
}: {
  content: string;
  collapsed?: boolean;
}) {
  const segments = parseAssistantMessageContent(content);

  return (
    <div className="space-y-3">
      {segments.map((segment, index) => {
        if (segment.type === 'tool-result') {
          return (
            <AiToolResultCard
              key={`tool-${segment.toolName}-${index}`}
              toolName={segment.toolName}
              data={segment.data}
            />
          );
        }

        const text =
          collapsed && segment.text.length > 480
            ? `${segment.text.slice(0, 480).trimEnd()}…`
            : segment.text;

        return <AiAssistantMarkdown key={`md-${index}`} content={text} />;
      })}
    </div>
  );
}
