'use client';

import { getWorkflowTypeGuidance } from '@saas/constants';
import { RichTextContent } from '@saas/ui';

function looksLikeHtml(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

export function WorkflowTypeGuidance({
  code,
  description,
}: {
  code?: string;
  description?: string | null;
}) {
  if (!code) {
    return null;
  }

  const guidance = getWorkflowTypeGuidance(code, description);
  if (!guidance) {
    return null;
  }

  return (
    <div className="mt-2 rounded-xl border border-brand-100 bg-brand-50/60 px-3 py-2.5 dark:border-brand-900/40 dark:bg-brand-950/20">
      {looksLikeHtml(guidance) ? (
        <RichTextContent
          html={guidance}
          className="text-sm text-slate-600 dark:text-slate-300 [&_p]:my-0"
        />
      ) : (
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {guidance}
        </p>
      )}
    </div>
  );
}
