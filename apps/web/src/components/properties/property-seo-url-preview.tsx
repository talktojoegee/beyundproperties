import { Label } from '@saas/ui';

export function PropertySeoUrlPreview({ slug }: { slug: string }) {
  const preview = slug || 'your-property-title';

  return (
    <div className="space-y-1.5">
      <Label>SEO URL</Label>
      <div className="rounded-xl border border-white/60 bg-white/50 px-3 py-2.5 text-sm text-slate-500 backdrop-blur-sm dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
        /properties/{preview}
      </div>
      <p className="text-xs text-slate-400">
        Generated from the property title for search-friendly links.
      </p>
    </div>
  );
}
