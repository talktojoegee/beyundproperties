'use client';

import {
  useContentCreatorBrandKit,
  useCreateCreatorMediaTemplate,
  useCreatorMediaAssets,
  useCreatorMediaTemplates,
  useDeleteCreatorMediaTemplate,
  useUploadTenantMediaFiles,
  type CreatorMediaTemplateDto,
} from '@saas/hooks';
import { CREATOR_PLATFORM_LABELS } from '@saas/constants';
import { Badge, Button, Card, CardBody, Input, Pagination, cn } from '@saas/ui';
import {
  ImageIcon,
  Layers,
  Loader2,
  Palette,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';
import { resolveApiAssetUrl } from '../../../../lib/property-utils';

const TEMPLATE_TYPE_LABELS: Record<CreatorMediaTemplateDto['type'], string> = {
  quote_card: 'Quote card',
  carousel: 'Carousel',
  story: 'Story',
  post: 'Post',
};

function QuoteCardPreview({
  template,
  primaryColor,
}: {
  template: CreatorMediaTemplateDto;
  primaryColor: string;
}) {
  const config = template.config ?? {};
  const backgroundColor =
    (config.backgroundColor as string | undefined) ?? primaryColor;
  const textColor = (config.textColor as string | undefined) ?? '#ffffff';
  const quote =
    (config.quote as string | undefined) ?? 'Your inspiring quote here';
  const author = (config.author as string | undefined) ?? 'Author name';
  const layout = (config.layout as string | undefined) ?? 'centered';

  return (
    <div
      className={cn(
        'flex aspect-square flex-col justify-center rounded-xl p-6 text-center shadow-inner',
        layout === 'split' && 'text-left',
      )}
      style={{ backgroundColor, color: textColor }}
    >
      <p className="text-sm font-medium leading-relaxed">
        &ldquo;{quote}&rdquo;
      </p>
      <p className="mt-3 text-xs opacity-80">— {author}</p>
    </div>
  );
}

export default function MediaStudioPage() {
  const [tab, setTab] = useState<'library' | 'templates'>('library');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [templateName, setTemplateName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: brandKit } = useContentCreatorBrandKit();
  const {
    data: assets,
    isLoading: assetsLoading,
    refetch: refetchAssets,
  } = useCreatorMediaAssets({
    page,
    limit: 24,
    search: search || undefined,
    mimeCategory: 'visual',
  });
  const { data: templatesData, isLoading: templatesLoading } =
    useCreatorMediaTemplates();
  const createTemplate = useCreateCreatorMediaTemplate();
  const deleteTemplate = useDeleteCreatorMediaTemplate();
  const upload = useUploadTenantMediaFiles();

  const primaryColor = useMemo(() => {
    const colors = Array.isArray(brandKit?.colors) ? brandKit.colors : [];
    const first = colors[0];
    if (typeof first === 'string') return first;
    if (typeof first === 'object' && first && 'value' in first) {
      return String((first as { value: string }).value);
    }
    return '#6366f1';
  }, [brandKit]);

  const templates = templatesData?.templates ?? [];

  const handleUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    await upload.mutateAsync({ files: Array.from(files) });
    await refetchAssets();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCreateQuoteTemplate = async () => {
    const name = templateName.trim() || 'Custom quote card';
    await createTemplate.mutateAsync({
      name,
      type: 'quote_card',
      config: {
        layout: 'centered',
        backgroundColor: primaryColor,
        textColor: '#ffffff',
        quote: 'Write your quote here',
        author: 'Your brand',
      },
    });
    setTemplateName('');
  };

  return (
    <ContentCreatorAddonGate
      title="Media Studio"
      description="Manage visual assets and reusable templates for social content."
      action={
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            onChange={(event) => handleUpload(event.target.files)}
          />
          <Button
            variant="outline"
            disabled={upload.isPending}
            onClick={() => fileInputRef.current?.click()}
          >
            {upload.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Upload className="mr-2 h-4 w-4" />
            )}
            Upload
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/media">Full media manager</Link>
          </Button>
        </div>
      }
    >
      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            { id: 'library', label: 'Asset library', icon: ImageIcon },
            { id: 'templates', label: 'Templates', icon: Layers },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition',
              tab === item.id
                ? 'bg-brand-500 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-400',
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'library' ? (
        <div className="space-y-4">
          <Input
            placeholder="Search assets…"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />

          {assetsLoading ? (
            <Card>
              <CardBody>
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                </div>
              </CardBody>
            </Card>
          ) : (assets?.data.length ?? 0) === 0 ? (
            <Card>
              <CardBody>
                <p className="py-10 text-center text-sm text-slate-400">
                  No visual assets yet. Upload images or videos to use in posts
                  and templates.
                </p>
              </CardBody>
            </Card>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
                {assets?.data.map((asset) => {
                  const isVideo = asset.mimeType?.startsWith('video/');
                  return (
                    <Card key={asset.id} className="overflow-hidden">
                      <div className="aspect-square bg-slate-100 dark:bg-slate-900">
                        {isVideo ? (
                          <div className="flex h-full items-center justify-center text-sm text-slate-500">
                            Video
                          </div>
                        ) : (
                          <img
                            src={resolveApiAssetUrl(asset.url)}
                            alt={asset.fileName}
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <CardBody className="p-3">
                        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                          {asset.fileName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {asset.mimeType ?? 'Unknown type'}
                        </p>
                      </CardBody>
                    </Card>
                  );
                })}
              </div>
              {(assets?.meta.totalPages ?? 1) > 1 && (
                <Pagination
                  page={page}
                  totalPages={assets?.meta.totalPages ?? 1}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardBody className="space-y-4">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-brand-500" />
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Create quote card template
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                <Input
                  placeholder="Template name"
                  value={templateName}
                  onChange={(event) => setTemplateName(event.target.value)}
                  className="max-w-xs"
                />
                <Button
                  disabled={createTemplate.isPending}
                  onClick={handleCreateQuoteTemplate}
                >
                  {createTemplate.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="mr-2 h-4 w-4" />
                  )}
                  Add template
                </Button>
              </div>
              <p className="text-sm text-slate-500">
                Templates use your brand kit primary color (
                <span
                  className="inline-block h-3 w-3 rounded-full align-middle"
                  style={{ backgroundColor: primaryColor }}
                />
                ). Edit colors in{' '}
                <Link
                  href="/dashboard/content-creator/brand-kit"
                  className="text-brand-600"
                >
                  Brand kit
                </Link>
                .
              </p>
            </CardBody>
          </Card>

          {templatesLoading ? (
            <Card>
              <CardBody>
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                </div>
              </CardBody>
            </Card>
          ) : templates.length === 0 ? (
            <Card>
              <CardBody>
                <p className="py-10 text-center text-sm text-slate-400">
                  No templates yet. Create quote cards, carousels, and story
                  layouts for faster content production.
                </p>
              </CardBody>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {templates.map((template) => (
                <Card key={template.id}>
                  <CardBody className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-semibold text-slate-900 dark:text-white">
                          {template.name}
                        </h4>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <Badge tone="brand">
                            {TEMPLATE_TYPE_LABELS[template.type]}
                          </Badge>
                          {template.platform && (
                            <Badge tone="gray">
                              {CREATOR_PLATFORM_LABELS[
                                template.platform as keyof typeof CREATOR_PLATFORM_LABELS
                              ] ?? template.platform}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={deleteTemplate.isPending}
                        onClick={() => deleteTemplate.mutate(template.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                    {template.type === 'quote_card' ? (
                      <QuoteCardPreview
                        template={template}
                        primaryColor={primaryColor}
                      />
                    ) : (
                      <div className="flex aspect-square items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-500 dark:bg-slate-900">
                        {template.type === 'carousel'
                          ? `${(template.config.slideCount as number | undefined) ?? 3}-slide carousel`
                          : 'Story layout preview'}
                      </div>
                    )}
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </ContentCreatorAddonGate>
  );
}
