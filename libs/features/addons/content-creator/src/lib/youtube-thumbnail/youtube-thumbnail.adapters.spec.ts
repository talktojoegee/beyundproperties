import {
  collectProviderImageUrls,
  normalizeProviderTaskStatus,
} from './youtube-thumbnail.adapters';

describe('normalizeProviderTaskStatus', () => {
  it('treats unknown provider states as still queued instead of completed', () => {
    expect(normalizeProviderTaskStatus('IN_QUEUE')).toBe('IN_QUEUE');
    expect(normalizeProviderTaskStatus('IN_PROGRESS')).toBe('IN_PROGRESS');
    expect(normalizeProviderTaskStatus('COMPLETED')).toBe('COMPLETED');
    expect(normalizeProviderTaskStatus('FAILED')).toBe('FAILED');
    expect(normalizeProviderTaskStatus('complete')).toBe('COMPLETED');
    expect(normalizeProviderTaskStatus(undefined)).toBe('IN_QUEUE');
  });
});

describe('collectProviderImageUrls', () => {
  it('reads GPT Image and nested fal image urls', () => {
    expect(
      collectProviderImageUrls({
        data: { images: [{ url: 'https://v3b.fal.media/files/a.png' }] },
      }),
    ).toEqual(['https://v3b.fal.media/files/a.png']);
    expect(
      collectProviderImageUrls({
        data: { image: { url: 'https://fal.media/out.webp' } },
      }),
    ).toEqual(['https://fal.media/out.webp']);
  });
});
