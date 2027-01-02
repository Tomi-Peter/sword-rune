// Stage 14.5 — Supabase Auth (Kakao OAuth) + cloud save REST transport.
//
// Uses only the PUBLIC publishable key already shipped in online.ts
// (SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY). No service-role key, client
// secret or Kakao app secret is ever present in the client or the repo:
// the Kakao provider (REST API key + secret) is configured in the Supabase
// dashboard by the project owner.
//
// Kakao sign-in goes straight to Kakao's own OIDC authorize endpoint with PKCE
// (S256) + state + hashed nonce, exchanges the code for an `id_token` at
// kauth.kakao.com/oauth/token, then signs in through GoTrue's id_token grant
// (`POST /auth/v1/token?grant_type=id_token`, provider `kakao`). Hosted GoTrue's
// Kakao OAuth redirect always requests `account_email` (supabase/auth#2574) and
// this Kakao app has no Biz-app email scope (KOE205), so the redirect path is
// bypassed. Only the PUBLIC Kakao REST API key (client_id) is ever used here —
// never a client secret. Session refresh/logout and the PostgREST calls for the
// `sr_cloud_saves` table + `sr_cloud_save_put` RPC are unchanged.
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './online';
import { CloudRecord, CloudSummary, CloudTransport, CloudUploadInput, CloudUploadOutcome, CloudStorage } from './cloudSave';

export const CLOUD_SESSION_KEY = 'sword-rune-cloud-session-v1';
export const CLOUD_LINK_PROMPT_KEY = 'sword-rune-cloud-link-prompt-v1';
export const CLOUD_LOCAL_BACKUP_KEY = 'sword-rune-cloud-local-backup-v1';
export const CLOUD_TABLE = 'sr_cloud_saves';
export const CLOUD_RPC_PUT = 'sr_cloud_save_put';

export interface CloudUser {
  id: string;
  nickname: string;
  email: string;
  avatarUrl: string;
}

export interface CloudSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  user: CloudUser;
}

const memoryFallback = new Map<string, string>();

/** localStorage when usable (private mode / quota falls back to memory). */
export function cloudStorage(): CloudStorage {
  return {
    get: (key) => {
      try { const v = localStorage.getItem(key); if (v !== null) return v; } catch { /* memory only */ }
      return memoryFallback.get(key) ?? null;
    },
    set: (key, value) => {
      memoryFallback.set(key, value);
      try { localStorage.setItem(key, value); } catch { /* memory only */ }
    },
  };
}

function normalizeUser(raw: unknown): CloudUser {
  const u = (raw ?? {}) as Record<string, unknown>;
  const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
  const pick = (...keys: string[]): string => {
    for (const k of keys) {
      const v = meta[k] ?? u[k];
      if (typeof v === 'string' && v.trim()) return v.trim();
    }
    return '';
  };
  return {
    id: String(u.id ?? ''),
    // Kakao via Supabase Auth usually exposes nickname as preferred_username / full_name / name.
    // GoTrue's Kakao id_token parser also writes Go-style claim keys (PreferredUsername/Picture).
    nickname: pick('preferred_username', 'PreferredUsername', 'nickname', 'Nickname', 'name', 'Name', 'full_name', 'user_name') || '카카오 사용자',
    email: typeof u.email === 'string' ? u.email : '',
    avatarUrl: pick('avatar_url', 'AvatarURL', 'avatarUrl', 'picture', 'Picture'),
  };
}

export function getCloudSession(): CloudSession | null {
  const raw = cloudStorage().get(CLOUD_SESSION_KEY);
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Partial<CloudSession>;
    if (!s || typeof s.accessToken !== 'string' || !s.accessToken || !s.user || typeof s.user.id !== 'string' || !s.user.id) return null;
    return {
      accessToken: s.accessToken,
      refreshToken: typeof s.refreshToken === 'string' ? s.refreshToken : '',
      expiresAt: Number(s.expiresAt) || 0,
      user: normalizeUser(s.user),
    };
  } catch { return null; }
}

export function saveCloudSession(session: CloudSession): void {
  cloudStorage().set(CLOUD_SESSION_KEY, JSON.stringify(session));
}

export function clearCloudSession(): void {
  cloudStorage().set(CLOUD_SESSION_KEY, '');
}

function authHeaders(token?: string): Record<string, string> {
  const h: Record<string, string> = { apikey: SUPABASE_PUBLISHABLE_KEY, 'content-type': 'application/json', accept: 'application/json' };
  if (token) h.authorization = `Bearer ${token}`;
  return h;
}

async function fetchWithTimeout(url: string, init: RequestInit, ms = 12_000, fetchImpl: typeof fetch = fetch): Promise<Response> {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), ms) : 0;
  try {
    return await fetchImpl(url, ctl ? { ...init, signal: ctl.signal } : init);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Public URL the OAuth provider sends the user back to (no query/hash). */
export function cloudRedirectUrl(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin + window.location.pathname;
}

// ---------- Kakao OIDC direct sign-in (id_token bypass) ----------
//
// Spec facts this flow relies on (verified 2027-01-02):
//  • Kakao OIDC Discovery: response_types_supported = ["code"] only (no implicit
//    `response_type=id_token`); code_challenge_methods_supported = ["S256"].
//  • Kakao token endpoint authenticates the client with `client_secret_post`
//    and the REST API key's Client Secret is ON by default. A browser SPA never
//    holds the secret, so the Kakao app must have the REST API key's Client
//    Secret switched OFF; otherwise Kakao answers HTTP 401 KOE010
//    (`invalid_client / Bad client credentials`).
//  • GoTrue id_token grant for `provider: "kakao"` (supabase/auth#1381) checks
//    iss=https://kauth.kakao.com, aud against the Supabase Kakao Client ID
//    (= the REST API key) and a nonce as `sha256_hex(request nonce)`. Kakao
//    echoes the `nonce` authorize parameter verbatim, so we send the SHA-256
//    hex of a random nonce to Kakao and the raw nonce to Supabase (same pattern
//    as Google's native SDK flow).
//  • A Kakao id_token carries no email (account_email is not requested), so the
//    Supabase project's Kakao provider needs `email_optional`
//    ("Allow users without an email") ON.

/** Public Kakao REST API key (client_id — a public identifier, NOT a secret). */
export const KAKAO_REST_API_KEY = ((import.meta.env.VITE_KAKAO_REST_API_KEY as string | undefined) ?? '').trim()
  || '604741986e1812860b87ccdec72a1c54';
/** OpenID Connect scopes: `openid` is mandatory for id_token issuance; no account_email. */
export const KAKAO_OIDC_SCOPES = 'openid profile_nickname profile_image';
export const KAKAO_AUTHORIZE_URL = 'https://kauth.kakao.com/oauth/authorize';
export const KAKAO_TOKEN_URL = 'https://kauth.kakao.com/oauth/token';
export const KAKAO_OIDC_PENDING_KEY = 'sword-rune-kakao-oidc-pending-v1';
export const KAKAO_OIDC_PENDING_TTL_MS = 10 * 60 * 1000;

/** Legacy GoTrue authorize endpoint (kept for reference; no scopes are appended — PR #80's duplicate `scopes` is removed). */
export function cloudAuthorizeUrl(provider: string, redirectTo: string): string {
  return `${SUPABASE_URL}/auth/v1/authorize?provider=${encodeURIComponent(provider)}&redirect_to=${encodeURIComponent(redirectTo)}`;
}

export interface KakaoOidcPending {
  state: string;
  codeVerifier: string;
  /** Raw nonce: its SHA-256 hex is sent to Kakao; the raw value goes to GoTrue's id_token grant. */
  nonce: string;
  redirectTo: string;
  createdAt: number;
}

export function saveKakaoOidcPending(p: KakaoOidcPending): void {
  cloudStorage().set(KAKAO_OIDC_PENDING_KEY, JSON.stringify(p));
}

export function readKakaoOidcPending(): KakaoOidcPending | null {
  const raw = cloudStorage().get(KAKAO_OIDC_PENDING_KEY);
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<KakaoOidcPending>;
    if (typeof p.state !== 'string' || !p.state || typeof p.codeVerifier !== 'string' || !p.codeVerifier
      || typeof p.nonce !== 'string' || !p.nonce || typeof p.redirectTo !== 'string') return null;
    return { state: p.state, codeVerifier: p.codeVerifier, nonce: p.nonce, redirectTo: p.redirectTo, createdAt: Number(p.createdAt) || 0 };
  } catch { return null; }
}

export function clearKakaoOidcPending(): void {
  cloudStorage().set(KAKAO_OIDC_PENDING_KEY, '');
}

const B64URL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Base64url without padding (RFC 4648 §5), dependency-free so it runs in browser and tests alike. */
export function base64UrlEncode(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const n = (a << 16) | (b << 8) | c;
    out += B64URL_ALPHABET[(n >>> 18) & 63] + B64URL_ALPHABET[(n >>> 12) & 63];
    if (i + 1 < bytes.length) out += B64URL_ALPHABET[(n >>> 6) & 63];
    if (i + 2 < bytes.length) out += B64URL_ALPHABET[n & 63];
  }
  return out;
}

function utf8Bytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function hexEncode(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, '0');
  return out;
}

async function sha256(data: Uint8Array): Promise<Uint8Array> {
  const c = globalThis.crypto;
  if (!c || !c.subtle) throw new Error('PKCE(SHA-256)를 사용할 수 없어요');
  return new Uint8Array(await c.subtle.digest('SHA-256', data as unknown as BufferSource));
}

/** Lowercase hex SHA-256 of text (GoTrue compares the id_token `nonce` claim with this). */
export async function sha256Hex(text: string): Promise<string> {
  return hexEncode(await sha256(utf8Bytes(text)));
}

/** RFC 7636 S256 challenge: BASE64URL(SHA256(ASCII(code_verifier))). */
export async function createPkceChallenge(codeVerifier: string): Promise<string> {
  return base64UrlEncode(await sha256(utf8Bytes(codeVerifier)));
}

/** Cryptographically random base64url string (43 chars for 32 bytes — valid RFC 7636 code_verifier). */
export function randomUrlSafe(byteLength = 32): string {
  const out = new Uint8Array(byteLength);
  const c = globalThis.crypto;
  if (!c || typeof c.getRandomValues !== 'function') throw new Error('보안 난수 생성기를 사용할 수 없어요');
  c.getRandomValues(out);
  return base64UrlEncode(out);
}

export interface KakaoOidcAuthorizeParams {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
  /** SHA-256 hex of the raw nonce stored in KakaoOidcPending. */
  nonceHash: string;
  scopes?: string;
}

/**
 * Direct Kakao OIDC authorize URL. Empty string when no REST API key is set
 * (safe fallback: callers must not navigate; no placeholder key is invented).
 */
export function buildKakaoOidcAuthorizeUrl(p: KakaoOidcAuthorizeParams): string {
  const clientId = p.clientId.trim();
  if (!clientId) return '';
  const query = [
    'response_type=code',
    `client_id=${encodeURIComponent(clientId)}`,
    `redirect_uri=${encodeURIComponent(p.redirectUri)}`,
    `scope=${encodeURIComponent(p.scopes ?? KAKAO_OIDC_SCOPES)}`,
    `state=${encodeURIComponent(p.state)}`,
    `nonce=${encodeURIComponent(p.nonceHash)}`,
    `code_challenge=${encodeURIComponent(p.codeChallenge)}`,
    'code_challenge_method=S256',
  ];
  return `${KAKAO_AUTHORIZE_URL}?${query.join('&')}`;
}

/** Builds the PKCE/state/nonce pair and authorize URL for one sign-in attempt. */
export async function createKakaoOidcRequest(
  redirectUri: string, clientId: string = KAKAO_REST_API_KEY, now: number = Date.now(),
): Promise<{ url: string; pending: KakaoOidcPending } | null> {
  if (!clientId.trim()) return null;
  const codeVerifier = randomUrlSafe(32);
  const state = randomUrlSafe(24);
  const nonce = randomUrlSafe(32);
  const [codeChallenge, nonceHash] = await Promise.all([createPkceChallenge(codeVerifier), sha256Hex(nonce)]);
  const pending: KakaoOidcPending = { state, codeVerifier, nonce, redirectTo: redirectUri, createdAt: now };
  const url = buildKakaoOidcAuthorizeUrl({ clientId, redirectUri, state, codeChallenge, nonceHash });
  return url ? { url, pending } : null;
}

/** Form body for POST https://kauth.kakao.com/oauth/token — never includes client_secret. */
export function kakaoTokenRequestBody(p: { clientId: string; redirectUri: string; code: string; codeVerifier: string }): string {
  return new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: p.clientId,
    redirect_uri: p.redirectUri,
    code: p.code,
    code_verifier: p.codeVerifier,
  }).toString();
}

/** JSON body for GoTrue `POST /auth/v1/token?grant_type=id_token` (supabase-js signInWithIdToken shape). */
export function supabaseIdTokenRequestBody(idToken: string, nonce: string, provider = 'kakao'): string {
  return JSON.stringify({ provider, id_token: idToken, nonce });
}

export function decodeJwtPayload(jwt: string): Record<string, unknown> | null {
  try {
    const part = jwt.split('.')[1] ?? '';
    if (!part) return null;
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
  } catch { return null; }
}

export function kakaoTokenErrorMessage(status: number, body: unknown): string {
  const b = (body ?? {}) as Record<string, unknown>;
  const code = String(b.error_code ?? '');
  const err = String(b.error ?? '');
  const desc = String(b.error_description ?? b.error ?? '');
  if (code === 'KOE010' || err === 'invalid_client' || status === 401) {
    return '카카오 토큰 교환에 실패했어요 — 카카오 콘솔에서 REST API 키의 클라이언트 시크릿(Client Secret)을 OFF로 바꿔야 브라우저에서 로그인할 수 있어요';
  }
  if (code === 'KOE311' || /pkce/i.test(desc)) {
    return '카카오 로그인 검증(PKCE)에 실패했어요. 처음부터 다시 시도해 주세요';
  }
  if (err === 'invalid_grant') {
    return '카카오 인가 코드가 만료됐거나 이미 사용됐어요. 다시 시도해 주세요';
  }
  return `카카오 로그인 토큰을 받지 못했어요${desc ? ` (${desc})` : ` (HTTP ${status})`}`;
}

export function supabaseIdTokenErrorMessage(status: number, body: unknown): string {
  const b = (body ?? {}) as Record<string, unknown>;
  const code = String(b.error_code ?? '');
  const desc = String(b.error_description ?? b.msg ?? b.error ?? '');
  if (code === 'provider_email_needs_verification') {
    return '카카오 로그인에 이메일 동의가 필요해요 — Supabase Kakao 설정에서 "Allow users without an email"을 켜 주세요';
  }
  if (code === 'provider_disabled' || /not enabled|provider.*disabled/i.test(desc)) {
    return 'Supabase에서 카카오 로그인 제공자가 비활성화되어 있어요';
  }
  if (/audience/i.test(desc)) {
    return '카카오 ID 토큰의 앱 키가 Supabase Kakao Client ID와 달라요 — 두 곳 모두 같은 REST API 키인지 확인해 주세요';
  }
  if (/nonce/i.test(desc)) {
    return '카카오 로그인 검증(nonce)에 실패했어요. 다시 시도해 주세요';
  }
  if (/id token/i.test(desc)) {
    return '카카오 ID 토큰을 Supabase가 확인하지 못했어요 — 카카오 콘솔에서 OpenID Connect가 ON인지 확인해 주세요';
  }
  return `카카오 로그인 세션을 확인하지 못했어요${code ? ` (${code})` : desc ? ` (${desc})` : ` (HTTP ${status})`}`;
}

export async function exchangeKakaoCodeForIdToken(args: {
  code: string; codeVerifier: string; redirectUri: string; clientId?: string; fetchImpl?: typeof fetch;
}): Promise<{ ok: true; idToken: string } | { ok: false; error: string }> {
  const clientId = (args.clientId ?? KAKAO_REST_API_KEY).trim();
  if (!clientId) return { ok: false, error: '카카오 REST API 키가 설정되지 않았어요' };
  try {
    const res = await fetchWithTimeout(KAKAO_TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded;charset=utf-8', accept: 'application/json' },
      body: kakaoTokenRequestBody({ clientId, redirectUri: args.redirectUri, code: args.code, codeVerifier: args.codeVerifier }),
    }, 12_000, args.fetchImpl ?? fetch);
    const body = await res.json().catch(() => null) as { id_token?: string } | null;
    if (!res.ok) return { ok: false, error: kakaoTokenErrorMessage(res.status, body) };
    const idToken = typeof body?.id_token === 'string' ? body.id_token : '';
    if (!idToken) {
      return { ok: false, error: '카카오 응답에 id_token이 없어요 — 카카오 콘솔에서 OpenID Connect를 ON으로 켜 주세요' };
    }
    return { ok: true, idToken };
  } catch (e) {
    return { ok: false, error: `카카오 로그인 서버에 연결하지 못했어요${e instanceof Error && e.message ? ` (${e.message})` : ''}` };
  }
}

export async function signInSupabaseWithKakaoIdToken(
  idToken: string, nonce: string, fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true; session: CloudSession } | { ok: false; error: string }> {
  try {
    const res = await fetchWithTimeout(`${SUPABASE_URL}/auth/v1/token?grant_type=id_token`, {
      method: 'POST', headers: authHeaders(), body: supabaseIdTokenRequestBody(idToken, nonce),
    }, 12_000, fetchImpl);
    const body = await res.json().catch(() => null) as {
      access_token?: string; refresh_token?: string; expires_in?: number; user?: unknown;
    } | null;
    if (!res.ok) return { ok: false, error: supabaseIdTokenErrorMessage(res.status, body) };
    const accessToken = typeof body?.access_token === 'string' ? body.access_token : '';
    if (!accessToken) return { ok: false, error: '카카오 로그인 세션 응답이 올바르지 않아요' };
    const user = body?.user ? normalizeUser(body.user) : await fetchCloudUser(accessToken, fetchImpl);
    if (!user.id) return { ok: false, error: '카카오 계정 정보를 확인하지 못했어요' };
    const session: CloudSession = {
      accessToken,
      refreshToken: typeof body?.refresh_token === 'string' ? body.refresh_token : '',
      expiresAt: Date.now() + (Number(body?.expires_in) || 3600) * 1000,
      user,
    };
    saveCloudSession(session);
    return { ok: true, session };
  } catch (e) {
    return { ok: false, error: `Supabase 로그인 서버에 연결하지 못했어요${e instanceof Error && e.message ? ` (${e.message})` : ''}` };
  }
}

/**
 * Minimal shape of `supabase.auth.signInWithOAuth({ provider: 'kakao' })`
 * (no SDK dependency added). Starts the direct Kakao OIDC + PKCE flow above.
 */
export const supabase = {
  auth: {
    async signInWithOAuth(options: { provider: 'kakao'; options?: { redirectTo?: string; clientId?: string } }): Promise<{ data: { provider: string; url: string }; error: null }> {
      const redirectTo = options.options?.redirectTo ?? cloudRedirectUrl();
      const clientId = options.options?.clientId ?? KAKAO_REST_API_KEY;
      const req = await createKakaoOidcRequest(redirectTo, clientId);
      if (!req) throw new Error('카카오 REST API 키가 설정되지 않았어요');
      saveKakaoOidcPending(req.pending);
      if (typeof window !== 'undefined' && window.location) window.location.assign(req.url);
      return { data: { provider: options.provider, url: req.url }, error: null };
    },
  },
};

async function fetchCloudUser(accessToken: string, fetchImpl: typeof fetch = fetch): Promise<CloudUser> {
  const res = await fetchWithTimeout(`${SUPABASE_URL}/auth/v1/user`, { headers: authHeaders(accessToken) }, 12_000, fetchImpl);
  if (!res.ok) throw new Error(`auth user ${res.status}`);
  return normalizeUser(await res.json());
}

function cleanAuthUrl(): void {
  try {
    const u = new URL(window.location.href);
    u.hash = '';
    for (const k of ['code', 'state', 'error', 'error_description']) u.searchParams.delete(k);
    window.history.replaceState(null, '', u.pathname + (u.search || ''));
  } catch { /* history unavailable */ }
}

export interface ConsumeAuthRedirectDeps {
  fetchImpl?: typeof fetch;
  now?: () => number;
}

/**
 * After the redirect back to the app:
 *  • Kakao OIDC returns ?code=&state= → verify state + PKCE verifier, exchange the
 *    code for an id_token, sign in through GoTrue's id_token grant and store the session.
 *  • A legacy GoTrue implicit redirect (#access_token=…) is still consumed as before.
 * Returns ok:false with no error when there was nothing to consume.
 */
export async function consumeCloudAuthRedirect(deps: ConsumeAuthRedirectDeps = {}): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === 'undefined') return { ok: false };
  const hash = (window.location.hash || '').replace(/^#/, '');
  const params = new URLSearchParams(hash);
  const err = params.get('error_description') || params.get('error');
  if (hash && err) {
    cleanAuthUrl();
    return { ok: false, error: `카카오 연동에 실패했어요 (${err})` };
  }
  const accessToken = params.get('access_token');
  if (!accessToken) {
    const q = new URLSearchParams(window.location.search);
    const qErr = q.get('error_description') || q.get('error');
    if (qErr) {
      cleanAuthUrl();
      clearKakaoOidcPending();
      return { ok: false, error: `카카오 연동에 실패했어요 (${qErr})` };
    }
    const code = q.get('code');
    if (!code) return { ok: false };
    const state = q.get('state');
    const pending = readKakaoOidcPending();
    cleanAuthUrl();
    if (!pending) {
      // A GoTrue PKCE-configured project returns ?code=... without our pending verifier.
      return { ok: false, error: '카카오 연동 응답(PKCE)은 처리할 수 없어요. Supabase Auth Flow를 Implicit로 설정해 주세요' };
    }
    clearKakaoOidcPending();
    if (!state || state !== pending.state) {
      return { ok: false, error: '카카오 로그인 요청을 확인하지 못했어요(state 불일치). 다시 시도해 주세요' };
    }
    const now = (deps.now ?? Date.now)();
    if (!pending.createdAt || now - pending.createdAt > KAKAO_OIDC_PENDING_TTL_MS) {
      return { ok: false, error: '카카오 로그인 요청이 만료됐어요. 다시 시도해 주세요' };
    }
    const token = await exchangeKakaoCodeForIdToken({
      code, codeVerifier: pending.codeVerifier, redirectUri: pending.redirectTo,
      clientId: KAKAO_REST_API_KEY, fetchImpl: deps.fetchImpl,
    });
    if (!token.ok) return { ok: false, error: token.error };
    const expectedNonceHash = await sha256Hex(pending.nonce);
    const claims = decodeJwtPayload(token.idToken);
    if (!claims || claims.nonce !== expectedNonceHash) {
      return { ok: false, error: '카카오 ID 토큰 검증(nonce)에 실패했어요. 다시 시도해 주세요' };
    }
    const signIn = await signInSupabaseWithKakaoIdToken(token.idToken, pending.nonce, deps.fetchImpl);
    if (!signIn.ok) return { ok: false, error: signIn.error };
    return { ok: true };
  }
  const refreshToken = params.get('refresh_token') ?? '';
  const expiresIn = Number(params.get('expires_in')) || 3600;
  cleanAuthUrl();
  try {
    const user = await fetchCloudUser(accessToken, deps.fetchImpl);
    saveCloudSession({ accessToken, refreshToken, expiresAt: Date.now() + expiresIn * 1000, user });
    return { ok: true };
  } catch {
    return { ok: false, error: '카카오 로그인 세션을 확인하지 못했어요' };
  }
}

/** Refresh an expiring session; clears it when GoTrue rejects the refresh token. */
export async function ensureFreshCloudSession(): Promise<CloudSession | null> {
  const s = getCloudSession();
  if (!s) return null;
  if (s.expiresAt && Date.now() < s.expiresAt - 60_000) return s;
  if (!s.refreshToken) return s;
  try {
    const res = await fetchWithTimeout(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST', headers: authHeaders(), body: JSON.stringify({ refresh_token: s.refreshToken }),
    });
    if (!res.ok) {
      if (res.status === 400 || res.status === 401) { clearCloudSession(); return null; }
      return s;
    }
    const j = await res.json() as { access_token?: string; refresh_token?: string; expires_in?: number };
    if (!j.access_token) return s;
    const next: CloudSession = {
      ...s, accessToken: j.access_token, refreshToken: j.refresh_token ?? s.refreshToken,
      expiresAt: Date.now() + (Number(j.expires_in) || 3600) * 1000,
    };
    saveCloudSession(next);
    return next;
  } catch { return s; }
}

/** Local session is cleared first, so logout always works offline too. */
export async function cloudSignOut(): Promise<void> {
  const s = getCloudSession();
  clearCloudSession();
  if (!s) return;
  try {
    await fetchWithTimeout(`${SUPABASE_URL}/auth/v1/logout`, { method: 'POST', headers: authHeaders(s.accessToken) }, 5_000);
  } catch { /* best effort */ }
}

// ---------- cloud save REST transport ----------
interface CloudRow {
  user_id?: string; revision?: number; checksum?: string; summary?: unknown;
  save_data?: unknown; updated_at?: string;
}
interface RpcPutResult {
  ok?: boolean; conflict?: boolean; error?: string;
  record?: CloudRow; current?: CloudRow;
}

function parseTime(v: unknown): number {
  const t = typeof v === 'string' ? Date.parse(v) : NaN;
  return Number.isFinite(t) ? t : 0;
}

function toSummary(raw: unknown): CloudSummary {
  const s = (raw ?? {}) as Record<string, unknown>;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  return {
    level: Math.max(1, Math.floor(n(s.level) || 1)),
    gold: Math.max(0, Math.floor(n(s.gold))),
    essence: Math.max(0, Math.floor(n(s.essence))),
    region: typeof s.region === 'string' ? s.region : '',
    playSeconds: Math.max(0, Math.floor(n(s.playSeconds))),
  };
}

function rowToRecord(row: CloudRow): CloudRecord {
  return {
    revision: Number(row.revision) || 0,
    updatedAt: parseTime(row.updated_at),
    checksum: String(row.checksum ?? ''),
    summary: toSummary(row.summary),
    save: row.save_data,
  };
}

/** `getAccessToken` lets the host refresh an expiring session before each call. */
export function createSupabaseCloudTransport(getAccessToken: () => Promise<string | null>): CloudTransport {
  const fetchRemote = async (userId: string): Promise<CloudRecord | null> => {
    const token = await getAccessToken();
    if (!token) throw new Error('로그인 세션이 없어요');
    const url = `${SUPABASE_URL}/rest/v1/${CLOUD_TABLE}?user_id=eq.${encodeURIComponent(userId)}`
      + '&select=user_id,revision,checksum,summary,save_data,updated_at';
    const res = await fetchWithTimeout(url, { headers: authHeaders(token) });
    if (!res.ok) throw new Error(`Supabase ${res.status}`);
    const rows = await res.json() as CloudRow[];
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return rowToRecord(rows[0]);
  };

  const upload = async (_userId: string, input: CloudUploadInput): Promise<CloudUploadOutcome> => {
    const token = await getAccessToken();
    if (!token) return { ok: false, reason: 'rejected', message: '로그인 세션이 필요해요' };
    try {
      const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/rpc/${CLOUD_RPC_PUT}`, {
        method: 'POST', headers: authHeaders(token),
        body: JSON.stringify({
          p_expected_revision: input.expectedRevision,
          p_checksum: input.checksum,
          p_summary: input.summary,
          p_save_data: input.save,
        }),
      });
      if (res.status === 401 || res.status === 403) return { ok: false, reason: 'rejected', message: '로그인이 만료됐어요' };
      if (res.status === 413) return { ok: false, reason: 'rejected', message: '저장 데이터가 너무 커요' };
      if (res.status === 409) {
        const b = await res.json().catch(() => null) as RpcPutResult | null;
        return { ok: false, reason: 'conflict', current: b?.current ? rowToRecord(b.current) : null };
      }
      if (!res.ok) return { ok: false, reason: 'rejected', message: `Supabase ${res.status}` };
      const body = await res.json().catch(() => null) as RpcPutResult | null;
      if (body && body.ok && body.record) return { ok: true, record: rowToRecord(body.record) };
      if (body && body.conflict) return { ok: false, reason: 'conflict', current: body.current ? rowToRecord(body.current) : null };
      return { ok: false, reason: 'rejected', message: body?.error ?? '서버가 저장을 거부했어요' };
    } catch (e) {
      return { ok: false, reason: 'network', message: e instanceof Error ? e.message : String(e) };
    }
  };

  return { fetchRemote, upload };
}
