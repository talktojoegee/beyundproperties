import {
  buildHardChecks,
  buildQualityGate,
  decideQuality,
} from './thumbnail-hard-checks';

describe('thumbnail quality gate', () => {
  it('recomposites when include-text jobs are missing a composited headline', () => {
    const hard = buildHardChecks({
      width: 1280,
      height: 720,
      aspectRatio: '16:9',
      headlineTruncated: false,
      finalAssetStored: true,
      logoWithinMaxSize: null,
      logoWithinSafeZone: null,
      requiredHeadlineMissing: true,
      textApplied: false,
    });
    expect(decideQuality(hard, { requireHeadline: true })).toBe('RECOMPOSE');
    const gate = buildQualityGate(hard, { requireHeadline: true });
    expect(gate.decision).toBe('RECOMPOSE');
    expect(gate.criticalRisk).toMatch(/composited headline is missing/i);
  });

  it('recomposes when final asset is missing after compositing failure', () => {
    const hard = buildHardChecks({
      width: 1280,
      height: 720,
      aspectRatio: '16:9',
      headlineTruncated: false,
      finalAssetStored: false,
      logoWithinMaxSize: null,
      logoWithinSafeZone: null,
      requiredHeadlineMissing: true,
      textApplied: false,
    });
    expect(decideQuality(hard, { requireHeadline: true })).toBe('RECOMPOSE');
    const gate = buildQualityGate(hard, { requireHeadline: true });
    expect(gate.decision).toBe('RECOMPOSE');
    expect(gate.criticalRisk).toMatch(/recompose/i);
  });

  it('regenerates when poster risk is high', () => {
    const hard = buildHardChecks({
      width: 1280,
      height: 720,
      aspectRatio: '16:9',
      headlineTruncated: false,
      finalAssetStored: true,
      logoWithinMaxSize: null,
      logoWithinSafeZone: null,
      requiredHeadlineMissing: false,
      textApplied: true,
    });
    expect(decideQuality(hard, { posterRisk: 'HIGH' })).toBe('REGENERATE');
  });

  it('passes when required headline was composited and stored', () => {
    const hard = buildHardChecks({
      width: 1280,
      height: 720,
      aspectRatio: '16:9',
      headlineTruncated: false,
      finalAssetStored: true,
      logoWithinMaxSize: true,
      logoWithinSafeZone: true,
      requiredHeadlineMissing: false,
      textApplied: true,
    });
    expect(decideQuality(hard, { requireHeadline: true })).toBe('PASS');
  });
});
