import { parentStatusFromVariations } from './thumbnail-job.types';

describe('parentStatusFromVariations', () => {
  it('marks recompose-only jobs as needing attention instead of queued', () => {
    expect(
      parentStatusFromVariations([
        { status: 'RECOMPOSE_REQUIRED' },
        { status: 'RECOMPOSE_REQUIRED' },
      ]),
    ).toBe('NEEDS_ATTENTION');
  });

  it('keeps partial success when one variation is ready and another needs recompose', () => {
    expect(
      parentStatusFromVariations([
        { status: 'READY' },
        { status: 'RECOMPOSE_REQUIRED' },
      ]),
    ).toBe('PARTIAL_SUCCESS');
  });
});
