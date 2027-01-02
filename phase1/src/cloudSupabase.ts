// Stage 14.5 — Supabase Auth (Kakao OAuth) + cloud save REST transport.
//
// Uses only the PUBLIC publishable key already shipped in online.ts
// (SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY). No service-role key, client
// secret or Kakao app secret is ever present in the client or the repo:
// the Kakao provider (REST API key + secret) is configured in the Supabase
// dashboard by the project owner.
//
// This module is deliberately small: GoTrue REST for the OAuth redirect,
// session refresh and logout, and PostgREST calls for the `sr_cloud_saves`
// table + `sr_cloud_save_put` RPC drafted in supabase/migrations. The live
// Kakao OAuth round-trip and live RLS have NOT been tested from here (see the
// draft PR's NOT_TESTED list).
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
    nickname: pick('preferred_username', 'nickname', 'name', 'full_name', 'user_name') || '카카오 사용자',
    email: typeof u.email === 'string' ? u.email : '',
    avatarUrl: pick('avatar_url', 'picture'),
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

async function fetchWithTimeout(url: string, init: RequestInit, ms = 12_000): Promise<Response> {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), ms) : 0;
  try {
    return await fetch(url, ctl ? { ...init, signal: ctl.signal } : init);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Public URL the OAuth provider sends the user back to (no query/hash). */
export function cloudRedirectUrl(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin + window.location.pathname;
}

/**
 * Kakao consent items the app actually consumes (nickname + profile image).
 * The Kakao app has no business number, so `account_email` is not an approved
 * scope; when GoTrue falls back to its default scopes it requests
 * `account_email` and Kakao rejects the authorize step with KOE205
 * (`Unset consent item(s): account_email,profile_image,profile_nickname`).
 * Passing `scopes` explicitly makes GoTrue request only these items.
 */
export const KAKAO_OAUTH_SCOPES = 'profile_nickname profile_image';

/** GoTrue authorize endpoint (same URL supabase-js signInWithOAuth builds for the implicit flow). */
export function cloudAuthorizeUrl(provider: string, redirectTo: string, scopes?: string): string {
  const base = `${SUPABASE_URL}/auth/v1/authorize?provider=${encodeURIComponent(provider)}&redirect_to=${encodeURIComponent(redirectTo)}`;
  const scopeParam = scopes ?? (provider === 'kakao' ? KAKAO_OAUTH_SCOPES : '');
  return scopeParam ? `${base}&scopes=${encodeURIComponent(scopeParam)}` : base;
}

/**
 * Minimal shape of `supabase.auth.signInWithOAuth({ provider: 'kakao' })`
 * (no SDK dependency added; same GoTrue endpoint and publishable key).
 */
export const supabase = {
  auth: {
    async signInWithOAuth(options: { provider: 'kakao'; options?: { redirectTo?: string } }): Promise<{ data: { provider: string; url: string }; error: null }> {
      const redirectTo = options.options?.redirectTo ?? cloudRedirectUrl();
      const url = cloudAuthorizeUrl(options.provider, redirectTo);
      if (typeof window !== 'undefined' && window.location) window.location.assign(url);
      return { data: { provider: options.provider, url }, error: null };
    },
  },
};

async function fetchCloudUser(accessToken: string): Promise<CloudUser> {
  const res = await fetchWithTimeout(`${SUPABASE_URL}/auth/v1/user`, { headers: authHeaders(accessToken) });
  if (!res.ok) throw new Error(`auth user ${res.status}`);
  return normalizeUser(await res.json());
}

function cleanAuthUrl(): void {
  try {
    const u = new URL(window.location.href);
    u.hash = '';
    u.searchParams.delete('code');
    u.searchParams.delete('state');
    window.history.replaceState(null, '', u.pathname + (u.search || ''));
  } catch { /* history unavailable */ }
}

/**
 * After the Kakao redirect: read the implicit-flow tokens from the URL hash,
 * confirm the user with GoTrue, store the session and clean the URL.
 * Returns ok:false with no error when there was nothing to consume.
 */
export async function consumeCloudAuthRedirect(): Promise<{ ok: boolean; error?: string }> {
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
    // A PKCE-configured project returns ?code=... which requires a stored code_verifier.
    const q = new URLSearchParams(window.location.search);
    if (q.get('code')) {
      cleanAuthUrl();
      return { ok: false, error: '카카오 연동 응답(PKCE)은 처리할 수 없어요. Supabase Auth Flow를 Implicit로 설정해 주세요' };
    }
    return { ok: false };
  }
  const refreshToken = params.get('refresh_token') ?? '';
  const expiresIn = Number(params.get('expires_in')) || 3600;
  cleanAuthUrl();
  try {
    const user = await fetchCloudUser(accessToken);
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
