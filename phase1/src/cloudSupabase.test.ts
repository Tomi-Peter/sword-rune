import { describe, it, expect } from 'vitest';
import { cloudAuthorizeUrl, KAKAO_OAUTH_SCOPES } from './cloudSupabase';

describe('cloudAuthorizeUrl — Kakao OAuth scopes (KOE205 fix)', () => {
  it('requests only profile_nickname and profile_image for kakao and never account_email', () => {
    const url = cloudAuthorizeUrl('kakao', 'https://tomi-peter.github.io/sword-rune/');
    const u = new URL(url);
    expect(u.pathname).toBe('/auth/v1/authorize');
    expect(u.searchParams.get('provider')).toBe('kakao');
    expect(u.searchParams.get('redirect_to')).toBe('https://tomi-peter.github.io/sword-rune/');
    expect(u.searchParams.get('scopes')).toBe('profile_nickname profile_image');
    expect(url).toContain('scopes=profile_nickname%20profile_image');
    expect(url).not.toContain('account_email');
    expect(KAKAO_OAUTH_SCOPES).toBe('profile_nickname profile_image');
  });

  it('omits scopes for non-kakao providers and honors an explicit override', () => {
    expect(cloudAuthorizeUrl('github', 'https://example.test/')).not.toContain('scopes=');
    const override = cloudAuthorizeUrl('kakao', 'https://example.test/', 'openid');
    expect(override).toContain('scopes=openid');
    expect(override).not.toContain('account_email');
  });
});
