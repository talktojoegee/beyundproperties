'use client';

import { cn } from './utils';

export function sanitizeRichTextHtml(html: string): string {
  if (!html.trim()) {
    return '';
  }

  if (typeof window === 'undefined') {
    return html
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/\son\w+="[^"]*"/gi, '')
      .replace(/\son\w+='[^']*'/gi, '');
  }

  const template = document.createElement('template');
  template.innerHTML = html;
  template.content
    .querySelectorAll('script,style,iframe,object,embed')
    .forEach((node) => {
      node.remove();
    });
  template.content.querySelectorAll('*').forEach((node) => {
    for (const attribute of Array.from(node.attributes)) {
      if (attribute.name.startsWith('on')) {
        node.removeAttribute(attribute.name);
      }
    }
  });
  return template.innerHTML;
}

export interface RichTextContentProps {
  html: string;
  className?: string;
}

export function RichTextContent({ html, className }: RichTextContentProps) {
  if (!html.trim()) {
    return null;
  }

  return (
    <div
      className={cn(
        'rich-text-content text-sm leading-relaxed text-slate-700 dark:text-slate-200',
        '[&_a]:text-brand-600 [&_a]:underline',
        '[&_ol]:list-decimal [&_ol]:pl-5',
        '[&_ul]:list-disc [&_ul]:pl-5',
        '[&_strong]:font-semibold',
        '[&_b]:font-semibold',
        '[&_em]:italic',
        '[&_i]:italic',
        '[&_u]:underline',
        '[&_p+p]:mt-3',
        className,
      )}
      dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(html) }}
    />
  );
}
