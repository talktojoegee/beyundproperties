import {
  buildGenerationProgress,
  type ThumbnailGenerationProgressStage,
} from './generation-progress';
import {
  normalizeThumbnailStyle,
  resolveStyleProfile,
} from '../config/thumbnail-styles.v13';
import { ThumbnailModelRoutingService } from './model-routing.service';
import { extractYoutubeVideoId } from './youtube-reference.resolver';

describe('thumbnail v1.3 helpers', () => {
  it('emits ordered progress stages with percents', () => {
    const stages: ThumbnailGenerationProgressStage[] = [
      'planning',
      'generating',
      'reviewing',
      'refining',
      'completed',
    ];
    let last = -1;
    for (const stage of stages) {
      const progress = buildGenerationProgress(stage, {
        totalVariations: 2,
        currentVariation: 1,
      });
      expect(progress.stage).toBe(stage);
      expect(progress.progressPercent).toBeGreaterThanOrEqual(last);
      last = progress.progressPercent;
    }
  });

  it('maps nine styles and legacy aliases to director keys', () => {
    expect(normalizeThumbnailStyle('Bold & Viral')).toBe('Bold Viral');
    expect(normalizeThumbnailStyle('Educational')).toBe(
      'Educational Explainer',
    );
    expect(resolveStyleProfile('Comparison / Before-After').directorKey).toBe(
      'bold_viral',
    );
    expect(resolveStyleProfile('Luxury / Cinematic').directorKey).toBe(
      'cinematic',
    );
  });

  it('routes Auto to Pro for exact headline / reference / comparison', () => {
    const routing = new ThumbnailModelRoutingService();
    expect(
      routing.resolve(
        {
          mode: 'idea',
          topic: 'AI tools',
          emotion: 'Curious',
          style: 'Bold Viral',
          aspectRatio: '16:9',
          variations: 1,
          includeTextOverlay: true,
          headline: '3 AI Tools',
          headlineMode: 'exact',
          preservePerson: false,
        },
        'auto',
      ),
    ).toBe('pro');
    expect(
      routing.resolve(
        {
          mode: 'idea',
          topic: 'simple tip',
          emotion: 'Curious',
          style: 'Clean Premium',
          aspectRatio: '16:9',
          variations: 1,
          includeTextOverlay: true,
          headlineMode: 'ai_optimize',
          preservePerson: false,
        },
        'auto',
      ),
    ).toBe('standard');
  });

  it('extracts approved YouTube video ids only', () => {
    expect(
      extractYoutubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    ).toBe('dQw4w9WgXcQ');
    expect(extractYoutubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe(
      'dQw4w9WgXcQ',
    );
    expect(
      extractYoutubeVideoId('https://evil.example/watch?v=dQw4w9WgXcQ'),
    ).toBeNull();
  });
});
