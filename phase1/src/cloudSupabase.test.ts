import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  cloudAuthorizeUrl, KAKAO_REST_API_KEY, KAKAO_OIDC_SCOPES, KAKAO_AUTHORIZE_URL, KAKAO_TOKEN_URL,
  buildKakaoOidcAuthorizeUrl, createKakaoOidcRequest, createPkceChallenge, sha256Hex, base64UrlEncode,
  kakaoTokenRequestBody, supabaseIdTokenRequestBody, kakaoTokenErrorMessage, supabaseIdTokenErrorMessage,
  exchangeKakaoCodeForIdToken, signInSupabaseWithKakaoIdToken,
  saveKakaoOidcPending, readKakaoOidcPending, clearKakaoOidcPending, consumeCloudAuthRedirect,
  getCloudSession, clearCloudSession, supabase, KAKAO_OIDC_PENDING_TTL_MS,
} from './cloudSupabase';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './online';

const REDIRECT = 'https://tomi-peter.github.io/sword-rune/';
const b64urlJson = (v: unknown) => base64UrlEncode(new TextEncoder().encode(JSON.stringify(v)));
const fakeJwt = (payload: Record<string, unknown>) => `${b64urlJson({ alg: 'RS256', typ: 'JWT' })}.${b64urlJson(payload)}.sig`;

function fakeResponse(status: number, body: unknown): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as unknown as Response;
}

type FakeWindow = {
  location: { origin: string; pathname: string; href: string; hash: string; search: string; assign: ReturnType<typeof vi.fn> };
  history: { replaceState: (a: unknown, b: string, url: string) => void };
};
const g = globalThis as unknown as { window?: FakeWindow };
let origWindow: FakeWindow | undefined;

function setWindow(href: string): FakeWindow {
  const u = new URL(href);
  const w: FakeWindow = {
    location: { origin: u.origin, pathname: u.pathname, href, hash: u.hash, search: u.search, assign: vi.fn() },
    history: {
      replaceState: (_a, _b, next) => {
        const nu = new URL(next, u.origin);
        w.location.href = nu.href; w.location.search = nu.search; w.location.hash = nu.hash;
      },
    },
  };
  g.window = w;
  return w;
}

beforeEach(() => {
  origWindow = g.window;
  clearKakaoOidcPending();
  clearCloudSession();
});
afterEach(() => {
  if (origWindow === undefined) delete g.window; else g.window = origWindow;
  clearKakaoOidcPending();
  clearCloudSession();
});

describe('PR #80 cleanup — cloudAuthorizeUrl has no duplicate scopes append', () => {
  it('builds the plain GoTrue authorize URL without scopes/account_email', () => {
    const url = cloudAuthorizeUrl('kakao', REDIRECT);
    expect(url).toBe(`${SUPABASE_URL}/auth/v1/authorize?provider=kakao&redirect_to=${encodeURIComponent(REDIRECT)}`);
    expect(url).not.toContain('scopes=');
    expect(url).not.toContain('account_email');
  });
});

describe('Kakao OIDC authorize URL (direct kauth.kakao.com, no account_email)', () => {
  it('uses the public REST API key default and the OIDC scope set', () => {
    expect(KAKAO_REST_API_KEY).toBe('604741986e1812860b87ccdec72a1c54');
    expect(KAKAO_REST_API_KEY).toMatch(/^[0-9a-f]{32}$/);
    expect(KAKAO_OIDC_SCOPES).toBe('openid profile_nickname profile_image');
    expect(KAKAO_AUTHORIZE_URL).toBe('https://kauth.kakao.com/oauth/authorize');
  });

  it('requests scope=openid profile_nickname profile_image and never account_email or client_secret', () => {
    const url = buildKakaoOidcAuthorizeUrl({
      clientId: KAKAO_REST_API_KEY, redirectUri: REDIRECT, state: 'st-123',
      codeChallenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM', nonceHash: 'a'.repeat(64),
    });
    expect(url.startsWith('https://kauth.kakao.com/oauth/authorize?')).toBe(true);
    const u = new URL(url);
    expect(u.searchParams.get('response_type')).toBe('code');
    expect(u.searchParams.get('client_id')).toBe(KAKAO_REST_API_KEY);
    expect(u.searchParams.get('redirect_uri')).toBe(REDIRECT);
    expect(u.searchParams.get('scope')).toBe('openid profile_nickname profile_image');
    expect(url).toContain('scope=openid%20profile_nickname%20profile_image');
    expect(u.searchParams.get('state')).toBe('st-123');
    expect(u.searchParams.get('code_challenge')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
    expect(u.searchParams.get('code_challenge_method')).toBe('S256');
    expect(u.searchParams.get('nonce')).toBe('a'.repeat(64));
    expect(url).not.toContain('account_email');
    expect(url).not.toContain('client_secret');
    expect(url).not.toContain('response_type=id_token');
  });

  it('fails safe with an empty clientId (no placeholder key invented)', () => {
    const url = buildKakaoOidcAuthorizeUrl({
      clientId: '   ', redirectUri: REDIRECT, state: 's', codeChallenge: 'c', nonceHash: 'n',
    });
    expect(url).toBe('');
  });
});

describe('PKCE S256 + hashed nonce helpers', () => {
  it('matches the RFC 7636 S256 test vector', async () => {
    await expect(createPkceChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'))
      .resolves.toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });

  it('sha256Hex and base64UrlEncode produce canonical encodings', async () => {
    await expect(sha256Hex('test')).resolves.toBe('9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08');
    expect(base64UrlEncode(new TextEncoder().encode('hello'))).toBe('aGVsbG8');
    expect(base64UrlEncode(new Uint8Array([0xfb, 0xff]))).toBe('-_8');
  });
});

describe('createKakaoOidcRequest — state / PKCE / nonce binding', () => {
  it('binds state, S256 challenge and nonce=sha256(rawNonce) into one pending record', async () => {
    const req = await createKakaoOidcRequest(REDIRECT, KAKAO_REST_API_KEY, 1000);
    expect(req).not.toBeNull();
    const { url, pending } = req!;
    const u = new URL(url);
    expect(pending.redirectTo).toBe(REDIRECT);
    expect(pending.createdAt).toBe(1000);
    expect(pending.state).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(pending.codeVerifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(pending.nonce).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(u.searchParams.get('state')).toBe(pending.state);
    await expect(createPkceChallenge(pending.codeVerifier)).resolves.toBe(u.searchParams.get('code_challenge'));
    // GoTrue expects id_token.nonce == sha256_hex(request nonce); Kakao echoes the authorize nonce verbatim.
    const authorizeNonce = u.searchParams.get('nonce');
    expect(authorizeNonce).toBe(await sha256Hex(pending.nonce));
    expect(authorizeNonce).not.toBe(pending.nonce);
    expect(authorizeNonce).toMatch(/^[0-9a-f]{64}$/);
  });

  it('generates a fresh verifier/state/nonce per attempt and returns null without a key', async () => {
    const a = await createKakaoOidcRequest(REDIRECT, KAKAO_REST_API_KEY, 1);
    const b = await createKakaoOidcRequest(REDIRECT, KAKAO_REST_API_KEY, 2);
    expect(a!.pending.state).not.toBe(b!.pending.state);
    expect(a!.pending.codeVerifier).not.toBe(b!.pending.codeVerifier);
    expect(a!.pending.nonce).not.toBe(b!.pending.nonce);
    await expect(createKakaoOidcRequest(REDIRECT, '', 1)).resolves.toBeNull();
  });
});

describe('token exchange request bodies', () => {
  it('kakao token body carries code_verifier but never client_secret', () => {
    const body = kakaoTokenRequestBody({ clientId: KAKAO_REST_API_KEY, redirectUri: REDIRECT, code: 'c0de', codeVerifier: 'v'.repeat(43) });
    const p = new URLSearchParams(body);
    expect(p.get('grant_type')).toBe('authorization_code');
    expect(p.get('client_id')).toBe(KAKAO_REST_API_KEY);
    expect(p.get('redirect_uri')).toBe(REDIRECT);
    expect(p.get('code')).toBe('c0de');
    expect(p.get('code_verifier')).toBe('v'.repeat(43));
    expect(p.has('client_secret')).toBe(false);
    expect(body).not.toContain('client_secret');
  });

  it('Supabase id_token body is { provider:"kakao", id_token, nonce } with the raw nonce', async () => {
    const req = await createKakaoOidcRequest(REDIRECT, KAKAO_REST_API_KEY, 10);
    const payload = JSON.parse(supabaseIdTokenRequestBody('h.p.s', req!.pending.nonce)) as Record<string, unknown>;
    expect(payload).toEqual({ provider: 'kakao', id_token: 'h.p.s', nonce: req!.pending.nonce });
    expect(Object.keys(payload)).not.toContain('access_token');
    // The nonce sent to Supabase hashes to the nonce parameter given to Kakao.
    const authorizeNonce = new URL(req!.url).searchParams.get('nonce');
    expect(await sha256Hex(String(payload.nonce))).toBe(authorizeNonce);
  });

  it('maps Kakao/GoTrue errors to actionable Korean messages', () => {
    expect(kakaoTokenErrorMessage(401, { error: 'invalid_client', error_code: 'KOE010' })).toContain('클라이언트 시크릿');
    expect(kakaoTokenErrorMessage(400, { error: 'invalid_grant', error_code: 'KOE311' })).toContain('PKCE');
    expect(supabaseIdTokenErrorMessage(422, { error_code: 'provider_email_needs_verification' })).toContain('Allow users without an email');
    expect(supabaseIdTokenErrorMessage(400, { error: 'invalid request', error_description: 'Bad ID token' })).toContain('OpenID Connect');
  });
});

describe('exchangeKakaoCodeForIdToken (stubbed fetch)', () => {
  it('POSTs form data to kauth.kakao.com/oauth/token and returns the id_token', async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const fetchImpl = vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return fakeResponse(200, { id_token: 'kakao.id.token', access_token: 'k-access', refresh_token: 'k-refresh' });
    }) as unknown as typeof fetch;
    const res = await exchangeKakaoCodeForIdToken({ code: 'c0de', codeVerifier: 'v'.repeat(43), redirectUri: REDIRECT, clientId: KAKAO_REST_API_KEY, fetchImpl });
    expect(res).toEqual({ ok: true, idToken: 'kakao.id.token' });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(KAKAO_TOKEN_URL);
    expect(calls[0].init.method).toBe('POST');
    expect((calls[0].init.headers as Record<string, string>)['content-type']).toContain('application/x-www-form-urlencoded');
    const body = new URLSearchParams(String(calls[0].init.body));
    expect(body.get('code_verifier')).toBe('v'.repeat(43));
    expect(body.has('client_secret')).toBe(false);
  });

  it('explains the Client Secret requirement on 401 KOE010 and the missing id_token case', async () => {
    const unauthorized = vi.fn(async () => fakeResponse(401, { error: 'invalid_client', error_description: 'Bad client credentials', error_code: 'KOE010' })) as unknown as typeof fetch;
    const r1 = await exchangeKakaoCodeForIdToken({ code: 'c', codeVerifier: 'v', redirectUri: REDIRECT, fetchImpl: unauthorized });
    expect(r1.ok).toBe(false);
    if (!r1.ok) expect(r1.error).toContain('클라이언트 시크릿');

    const noIdToken = vi.fn(async () => fakeResponse(200, { access_token: 'k-access' })) as unknown as typeof fetch;
    const r2 = await exchangeKakaoCodeForIdToken({ code: 'c', codeVerifier: 'v', redirectUri: REDIRECT, fetchImpl: noIdToken });
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.error).toContain('OpenID Connect');
  });
});

describe('signInSupabaseWithKakaoIdToken (stubbed fetch)', () => {
  it('POSTs grant_type=id_token with apikey, stores the session and normalizes the user', async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const fetchImpl = vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return fakeResponse(200, {
        access_token: 'sb-access', refresh_token: 'sb-refresh', expires_in: 3600,
        user: { id: 'uid-42', email: '', user_metadata: { preferred_username: '토미', picture: 'https://kakao/p.jpg' }, app_metadata: { provider: 'kakao' } },
      });
    }) as unknown as typeof fetch;
    const res = await signInSupabaseWithKakaoIdToken('h.p.s', 'raw-nonce', fetchImpl);
    expect(res.ok).toBe(true);
    expect(calls[0].url).toBe(`${SUPABASE_URL}/auth/v1/token?grant_type=id_token`);
    expect(calls[0].init.method).toBe('POST');
    const headers = calls[0].init.headers as Record<string, string>;
    expect(headers.apikey).toBe(SUPABASE_PUBLISHABLE_KEY);
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ provider: 'kakao', id_token: 'h.p.s', nonce: 'raw-nonce' });
    const stored = getCloudSession();
    expect(stored?.accessToken).toBe('sb-access');
    expect(stored?.refreshToken).toBe('sb-refresh');
    expect(stored?.user).toEqual({ id: 'uid-42', nickname: '토미', email: '', avatarUrl: 'https://kakao/p.jpg' });
  });

  it('surfaces the Allow users without an email requirement from GoTrue 422', async () => {
    const fetchImpl = vi.fn(async () => fakeResponse(422, { code: 422, error_code: 'provider_email_needs_verification', msg: 'Unverified email with kakao.' })) as unknown as typeof fetch;
    const res = await signInSupabaseWithKakaoIdToken('h.p.s', 'raw-nonce', fetchImpl);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain('Allow users without an email');
    expect(getCloudSession()).toBeNull();
  });
});

describe('pending storage', () => {
  it('round-trips and clears', () => {
    saveKakaoOidcPending({ state: 's1', codeVerifier: 'v1', nonce: 'n1', redirectTo: REDIRECT, createdAt: 123 });
    expect(readKakaoOidcPending()).toEqual({ state: 's1', codeVerifier: 'v1', nonce: 'n1', redirectTo: REDIRECT, createdAt: 123 });
    clearKakaoOidcPending();
    expect(readKakaoOidcPending()).toBeNull();
  });
});

describe('supabase.auth.signInWithOAuth — starts the direct Kakao OIDC flow', () => {
  it('navigates to kauth.kakao.com with scope/PKCE/nonce and stores the pending request', async () => {
    const w = setWindow(REDIRECT);
    const res = await supabase.auth.signInWithOAuth({ provider: 'kakao', options: { redirectTo: REDIRECT } });
    const url = res.data.url;
    expect(url.startsWith('https://kauth.kakao.com/oauth/authorize?')).toBe(true);
    expect(url).toContain('scope=openid%20profile_nickname%20profile_image');
    expect(url).not.toContain('account_email');
    expect(w.location.assign).toHaveBeenCalledWith(url);
    const pending = readKakaoOidcPending();
    expect(pending).not.toBeNull();
    expect(new URL(url).searchParams.get('state')).toBe(pending!.state);
    expect(new URL(url).searchParams.get('code_challenge_method')).toBe('S256');
  });

  it('throws a clean error without navigating when no REST API key is configured', async () => {
    const w = setWindow(REDIRECT);
    await expect(supabase.auth.signInWithOAuth({ provider: 'kakao', options: { redirectTo: REDIRECT, clientId: '' } }))
      .rejects.toThrow('카카오 REST API 키가 설정되지 않았어요');
    expect(w.location.assign).not.toHaveBeenCalled();
    expect(readKakaoOidcPending()).toBeNull();
  });
});

describe('consumeCloudAuthRedirect — Kakao OIDC callback', () => {
  async function seedPending(createdAt = 1000) {
    const req = await createKakaoOidcRequest(REDIRECT, KAKAO_REST_API_KEY, createdAt);
    saveKakaoOidcPending(req!.pending);
    return req!;
  }

  it('verifies state + nonce, exchanges the code, signs in through GoTrue and cleans the URL', async () => {
    const req = await seedPending(1000);
    const nonceHash = await sha256Hex(req.pending.nonce);
    const idToken = fakeJwt({ iss: 'https://kauth.kakao.com', aud: KAKAO_REST_API_KEY, sub: '777', nonce: nonceHash });
    const calls: string[] = [];
    const fetchImpl = vi.fn(async (url: string, init: RequestInit) => {
      calls.push(url);
      if (url === KAKAO_TOKEN_URL) {
        expect(new URLSearchParams(String(init.body)).get('code_verifier')).toBe(req.pending.codeVerifier);
        return fakeResponse(200, { id_token: idToken });
      }
      if (url === `${SUPABASE_URL}/auth/v1/token?grant_type=id_token`) {
        expect(JSON.parse(String(init.body))).toEqual({ provider: 'kakao', id_token: idToken, nonce: req.pending.nonce });
        return fakeResponse(200, { access_token: 'sb-access', refresh_token: 'sb-refresh', expires_in: 3600, user: { id: 'uid-777', user_metadata: { nickname: '카카오토미' } } });
      }
      throw new Error(`unexpected fetch ${url}`);
    }) as unknown as typeof fetch;
    const w = setWindow(`${REDIRECT}?code=kcode&state=${encodeURIComponent(req.pending.state)}`);
    const res = await consumeCloudAuthRedirect({ fetchImpl, now: () => 1000 + 5000 });
    expect(res).toEqual({ ok: true });
    expect(calls).toEqual([KAKAO_TOKEN_URL, `${SUPABASE_URL}/auth/v1/token?grant_type=id_token`]);
    expect(getCloudSession()?.user).toEqual({ id: 'uid-777', nickname: '카카오토미', email: '', avatarUrl: '' });
    expect(readKakaoOidcPending()).toBeNull();
    expect(w.location.search).toBe('');
    expect(w.location.hash).toBe('');
  });

  it('rejects a state mismatch without calling any endpoint', async () => {
    await seedPending(1000);
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    setWindow(`${REDIRECT}?code=kcode&state=wrong-state`);
    const res = await consumeCloudAuthRedirect({ fetchImpl, now: () => 2000 });
    expect(res.ok).toBe(false);
    expect(res.error).toContain('state 불일치');
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(readKakaoOidcPending()).toBeNull();
  });

  it('rejects an expired pending request', async () => {
    const req = await seedPending(1000);
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    setWindow(`${REDIRECT}?code=kcode&state=${encodeURIComponent(req.pending.state)}`);
    const res = await consumeCloudAuthRedirect({ fetchImpl, now: () => 1000 + KAKAO_OIDC_PENDING_TTL_MS + 1 });
    expect(res.ok).toBe(false);
    expect(res.error).toContain('만료');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('rejects an id_token whose nonce does not match sha256(raw nonce)', async () => {
    const req = await seedPending(1000);
    const badToken = fakeJwt({ sub: '777', nonce: 'f'.repeat(64) });
    const fetchImpl = vi.fn(async () => fakeResponse(200, { id_token: badToken })) as unknown as typeof fetch;
    setWindow(`${REDIRECT}?code=kcode&state=${encodeURIComponent(req.pending.state)}`);
    const res = await consumeCloudAuthRedirect({ fetchImpl, now: () => 2000 });
    expect(res.ok).toBe(false);
    expect(res.error).toContain('nonce');
    expect(getCloudSession()).toBeNull();
  });

  it('handles a Kakao error redirect and the legacy GoTrue ?code= case cleanly', async () => {
    await seedPending(1000);
    setWindow(`${REDIRECT}?error=access_denied&error_description=User%20denied%20access&state=x`);
    const r1 = await consumeCloudAuthRedirect();
    expect(r1.ok).toBe(false);
    expect(r1.error).toContain('User denied access');
    expect(readKakaoOidcPending()).toBeNull();

    setWindow(`${REDIRECT}?code=legacy-goTrue-code`);
    const r2 = await consumeCloudAuthRedirect();
    expect(r2.ok).toBe(false);
    expect(r2.error).toContain('PKCE');
  });

  it('does nothing when there is no callback in the URL', async () => {
    setWindow(REDIRECT);
    await expect(consumeCloudAuthRedirect()).resolves.toEqual({ ok: false });
  });
});
