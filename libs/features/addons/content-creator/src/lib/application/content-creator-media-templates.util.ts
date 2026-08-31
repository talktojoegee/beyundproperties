import { randomUUID } from 'crypto';

export type CreatorMediaTemplateRecord = {
  id: string;
  name: string;
  type: 'quote_card' | 'carousel' | 'story' | 'post';
  platform?: string;
  config: Record<string, unknown>;
  previewMediaAssetId?: string;
  createdAt: string;
  updatedAt: string;
};

export function defaultCreatorMediaTemplates(): CreatorMediaTemplateRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: randomUUID(),
      name: 'Quote card — centered',
      type: 'quote_card',
      config: {
        layout: 'centered',
        backgroundColor: '#6366f1',
        textColor: '#ffffff',
        quote: 'Your inspiring quote here',
        author: 'Author name',
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: randomUUID(),
      name: 'Quote card — split',
      type: 'quote_card',
      config: {
        layout: 'split',
        backgroundColor: '#0f172a',
        textColor: '#f8fafc',
        accentColor: '#6366f1',
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: randomUUID(),
      name: 'Carousel — 3 slides',
      type: 'carousel',
      config: { slideCount: 3, aspectRatio: '1:1' },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: randomUUID(),
      name: 'Story — vertical',
      type: 'story',
      platform: 'instagram',
      config: { aspectRatio: '9:16', backgroundColor: '#111827' },
      createdAt: now,
      updatedAt: now,
    },
  ];
}
