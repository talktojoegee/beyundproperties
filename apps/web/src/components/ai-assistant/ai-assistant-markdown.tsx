import { Fragment, type ReactNode } from 'react';

export function AiAssistantMarkdown({ content }: { content: string }) {
  const blocks = parseBlocks(content.trim());

  if (blocks.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2.5 text-sm leading-relaxed">
      {blocks.map((block, index) => {
        if (block.type === 'list') {
          return (
            <ul
              key={index}
              className="list-disc space-y-1 pl-5 marker:text-slate-400"
            >
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  {renderInline(item, `l-${index}-${itemIndex}`)}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ordered') {
          return (
            <ol
              key={index}
              className="list-decimal space-y-1 pl-5 marker:text-slate-400"
            >
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  {renderInline(item, `o-${index}-${itemIndex}`)}
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={index}
              className="border-l-2 border-brand-300/80 pl-3 text-sm italic text-slate-600 dark:border-brand-700 dark:text-slate-300"
            >
              {renderInline(block.text, `q-${index}`)}
            </blockquote>
          );
        }

        if (block.type === 'heading') {
          return (
            <h3
              key={index}
              className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100"
            >
              {renderInline(block.text, `h-${index}`)}
            </h3>
          );
        }

        return <p key={index}>{renderInline(block.text, `p-${index}`)}</p>;
      })}
    </div>
  );
}

type MarkdownBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'ordered'; items: string[] };

function parseBlocks(content: string): MarkdownBlock[] {
  const lines = content.split(/\r?\n/);
  const blocks: MarkdownBlock[] = [];
  let paragraph: string[] = [];
  let bullets: string[] = [];
  let numbered: string[] = [];

  const flushParagraph = () => {
    const text = paragraph.join(' ').trim();
    if (text) {
      blocks.push({ type: 'paragraph', text });
    }
    paragraph = [];
  };

  const flushBullets = () => {
    if (bullets.length) {
      blocks.push({ type: 'list', items: bullets });
    }
    bullets = [];
  };

  const flushNumbered = () => {
    if (numbered.length) {
      blocks.push({ type: 'ordered', items: numbered });
    }
    numbered = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const bullet = line.match(/^[-*+•]\s+(.*)$/);
    const ordered = line.match(/^\d+[.)]\s+(.*)$/);
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const quote = line.match(/^>\s?(.*)$/);

    if (!line) {
      flushParagraph();
      flushBullets();
      flushNumbered();
      continue;
    }

    if (bullet) {
      flushParagraph();
      flushNumbered();
      bullets.push(bullet[1] ?? '');
      continue;
    }

    if (ordered) {
      flushParagraph();
      flushBullets();
      numbered.push(ordered[1] ?? '');
      continue;
    }

    if (heading) {
      flushParagraph();
      flushBullets();
      flushNumbered();
      blocks.push({ type: 'heading', text: heading[1] ?? '' });
      continue;
    }

    if (quote) {
      flushParagraph();
      flushBullets();
      flushNumbered();
      blocks.push({ type: 'quote', text: quote[1] ?? '' });
      continue;
    }

    flushBullets();
    flushNumbered();
    paragraph.push(line);
  }

  flushParagraph();
  flushBullets();
  flushNumbered();
  return blocks;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+?\*\*|__[^_]+?__|\*[^*]+?\*|_[^_]+?_|`[^`]+?`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = pattern.exec(text))) {
    if (match.index > lastIndex) {
      nodes.push(
        <Fragment key={`${keyPrefix}-t-${index}`}>
          {text.slice(lastIndex, match.index)}
        </Fragment>,
      );
      index += 1;
    }

    const token = match[0];
    if (token.startsWith('**') || token.startsWith('__')) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${index}`} className="font-semibold">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`')) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${index}`}
          className="rounded bg-slate-100 px-1 py-0.5 text-[0.85em] dark:bg-slate-800"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else {
      nodes.push(<em key={`${keyPrefix}-i-${index}`}>{token.slice(1, -1)}</em>);
    }

    lastIndex = match.index + token.length;
    index += 1;
  }

  if (lastIndex < text.length) {
    nodes.push(
      <Fragment key={`${keyPrefix}-t-end`}>{text.slice(lastIndex)}</Fragment>,
    );
  }

  return nodes;
}
