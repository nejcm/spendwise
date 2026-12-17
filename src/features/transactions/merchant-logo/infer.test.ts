import { inferMerchantLogoSlug } from './infer';

describe('inferMerchantLogoSlug', () => {
  it('matches rules from merchant_name', () => {
    expect(inferMerchantLogoSlug({ merchant_name: 'NETFLIX.COM', note: null })).toBe('netflix');
    expect(inferMerchantLogoSlug({ merchant_name: 'Spotify AB', note: null })).toBe('spotify');
    expect(inferMerchantLogoSlug({ merchant_name: 'SBUX #1234', note: null })).toBe('starbucks');
  });

  it('matches rules from note when merchant is missing', () => {
    expect(inferMerchantLogoSlug({ merchant_name: null, note: 'Paid netflix subscription' })).toBe('netflix');
  });

  it('falls back to a derived slug', () => {
    expect(inferMerchantLogoSlug({ merchant_name: 'Starbucks Coffee', note: null })).toBe('starbucks');
  });

  it('prefers the more specific brand', () => {
    expect(inferMerchantLogoSlug({ merchant_name: 'GitHub Copilot', note: null })).toBe('githubcopilot');
    expect(inferMerchantLogoSlug({ merchant_name: 'GITHUB, INC.', note: null })).toBe('github');
    expect(inferMerchantLogoSlug({ merchant_name: 'YouTube Music', note: null })).toBe('youtubemusic');
    expect(inferMerchantLogoSlug({ merchant_name: 'APPLE.COM/BILL', note: null })).toBe('apple');
    expect(inferMerchantLogoSlug({ merchant_name: 'Apple Music', note: null })).toBe('applemusic');
  });

  it('matches bare Google without shadowing Google products', () => {
    expect(inferMerchantLogoSlug({ merchant_name: 'Google', note: null })).toBe('google');
    expect(inferMerchantLogoSlug({ merchant_name: 'Google Pay', note: null })).toBe('googlepay');
    expect(inferMerchantLogoSlug({ merchant_name: 'Google Gemini', note: null })).toBe('googlegemini');
    expect(inferMerchantLogoSlug({ merchant_name: 'Google Play', note: null })).toBe('googleplay');
  });

  it('resolves overlapping brands to the specific one', () => {
    expect(inferMerchantLogoSlug({ merchant_name: 'UBER *EATS', note: null })).toBe('ubereats');
    expect(inferMerchantLogoSlug({ merchant_name: 'GOOGLE *YouTube Music', note: null })).toBe('youtubemusic');
    expect(inferMerchantLogoSlug({ merchant_name: 'Apple Services', note: null })).toBe('apple');
    expect(inferMerchantLogoSlug({ merchant_name: 'Mc Donalds', note: null })).toBe('mcdonalds');
  });

  it('checks merchant_name before note and ignores other fields', () => {
    expect(inferMerchantLogoSlug({ merchant_name: 'Spotify', note: 'netflix' })).toBe('spotify');
    expect(inferMerchantLogoSlug({ merchant_name: 'Corner shop', note: 'netflix' })).toBe('netflix');
  });

  it('matches newly added brands', () => {
    expect(inferMerchantLogoSlug({ merchant_name: 'Cursor AI', note: null })).toBe('cursor');
    expect(inferMerchantLogoSlug({ merchant_name: 'Proton AG', note: null })).toBe('proton');
    expect(inferMerchantLogoSlug({ merchant_name: 'Hetzner Online', note: null })).toBe('hetzner');
  });

  it('returns null when no inputs exist', () => {
    expect(inferMerchantLogoSlug({ merchant_name: null, note: null })).toBeNull();
    expect(inferMerchantLogoSlug({})).toBeNull();
  });
});
