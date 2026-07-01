import {
  parseDurationToMs,
  hashToken,
  generateSecureToken,
} from './crypto.utils';

describe('crypto utils', () => {
  it('parses duration strings', () => {
    expect(parseDurationToMs('15m')).toBe(900_000);
    expect(parseDurationToMs('7d')).toBe(7 * 86_400_000);
  });

  it('hashes tokens consistently', () => {
    const token = generateSecureToken(16);
    expect(hashToken(token)).toHaveLength(64);
    expect(hashToken(token)).toBe(hashToken(token));
  });
});
