// Stage 14.5 — Kakao account link + Supabase cloud save: pure sync/conflict engine.
//
// Nothing in this file touches the network, DOM, timers or localStorage: the
// CloudSaveController receives its transport, storage, clock, online probe and
// callbacks from the caller, so every decision rule below is unit-testable
// (cloudSave.test.ts) and a cloud failure can never block the game loop.
//
// Decision rules (roadmap 14.5):
//  - no cloud record yet (first guest link)      -> upload local, revision 1
//  - only local changed since base               -> upload (expectedRevision = server revision)
//  - only server changed (other device)          -> restore (auto at boot, otherwise an offer)
//  - both changed                                -> conflict; never overwrite automatically
//  - server revision lower than base (rollback)  -> reject, keep local & sync stopped
//  - upload loses an optimistic lock (409/race)  -> conflict with the fresh server record
//  - any network/transport failure               -> error/offline status only; local play continues

export const CLOUD_AUTO_SAVE_MS = 60_000;
export const CLOUD_EVENT_DEBOUNCE_MS = 4_000;
export const CLOUD_MAX_SAVE_BYTES = 512 * 1024;
export const CLOUD_BASE_KEY_PREFIX = 'sword-rune-cloud-base-v1';

export interface CloudSaveLike {
  level?: number;
  gold?: number;
  essence?: number;
  lastHuntRegion?: string;
  playSeconds?: number;
}

export interface CloudSummary {
  level: number;
  gold: number;
  essence: number;
  region: string;
  playSeconds: number;
}

/** A cloud save as the engine sees it (transport maps the DB row to this). */
export interface CloudRecord {
  revision: number;
  updatedAt: number;
  checksum: string;
  summary: CloudSummary;
  /** Full save payload. Optional only so a summary-only record can be typed. */
  save?: unknown;
}

/** Last server state this device successfully synced (persisted per user). */
export interface CloudBase {
  userId: string;
  revision: number;
  /** Server record checksum at `revision` (wire checksum). */
  checksum: string;
  /** This device's checksum of the state that was synced (after any migration/normalization).
   *  Falls back to `checksum` when absent (older stored base). */
  localChecksum?: string;
  syncedAt: number;
}

// Fields that change on every local write but are not game content: they must
// not make a save look "changed" to the cloud comparison.
const VOLATILE_SAVE_KEYS = new Set([
  'revision', 'savedAt', 'writerId', 'lastSeen', 'idleSince',
  'cloudLinkPrompted', 'onlineName', 'onlineFriendCode', 'serverUrl',
]);

export function summarizeCloudSave(save: CloudSaveLike | null | undefined, regionName = ''): CloudSummary {
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  return {
    level: Math.max(1, Math.floor(num(save?.level) || 1)),
    gold: Math.max(0, Math.floor(num(save?.gold))),
    essence: Math.max(0, Math.floor(num(save?.essence))),
    region: String(regionName || save?.lastHuntRegion || ''),
    playSeconds: Math.max(0, Math.floor(num(save?.playSeconds))),
  };
}

/** Deterministic JSON (object keys sorted) so the checksum is stable across engines. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    const s = JSON.stringify(value);
    return s === undefined ? 'null' : s;
  }
  if (Array.isArray(value)) {
    return `[${value.map(v => (v === undefined ? 'null' : stableStringify(v))).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).filter(k => obj[k] !== undefined).sort();
  return `{${keys.map(k => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(',')}}`;
}

/** 64-bit-ish content fingerprint (two independent 32-bit mixes) as 16 hex chars. */
export function checksumText(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) ^ (h1 >>> 13);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

/** Checksum of game content: volatile bookkeeping fields are excluded. */
export function checksumOfSave(save: unknown): string {
  if (!save || typeof save !== 'object') return checksumText('null');
  const src = save as Record<string, unknown>;
  const content: Record<string, unknown> = {};
  for (const k of Object.keys(src).sort()) {
    if (VOLATILE_SAVE_KEYS.has(k)) continue;
    content[k] = src[k];
  }
  return checksumText(stableStringify(content));
}

export function formatPlayTime(seconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  if (s < 60) return `${s}초`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}분`;
  return `${Math.floor(m / 60)}시간 ${m % 60}분`;
}

/** Local wall-clock label for a save timestamp ("기록 없음" when absent). */
export function formatCloudTime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '기록 없음';
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function isValidRecord(r: CloudRecord | null | undefined): r is CloudRecord {
  return !!r && Number.isInteger(r.revision) && r.revision >= 1
    && typeof r.checksum === 'string' && r.checksum.length > 0
    && Number.isFinite(r.updatedAt);
}

export type SyncDecision =
  | { action: 'upload'; expectedRevision: number; nextRevision: number; reason: 'first-link' | 'server-missing' | 'local-change' }
  | { action: 'restore'; record: CloudRecord; reason: 'remote-newer' }
  | { action: 'conflict'; reason: 'both-changed' | 'unlinked-remote-exists'; remote: CloudRecord }
  | { action: 'synced'; reason: 'equal'; revision: number; checksum: string }
  | { action: 'rejected'; reason: 'stale-remote' | 'invalid-remote' };

/**
 * The single decision table for "local vs cloud". Pure: same inputs, same answer.
 * `base` is the last server state this device synced (null = never synced / new link).
 */
export function decideSync(input: { base: CloudBase | null; localChecksum: string; remote: CloudRecord | null }): SyncDecision {
  const { base, localChecksum, remote } = input;
  if (!remote) {
    // No cloud save yet: first guest link uploads with revision 1; if a base
    // exists but the row vanished, re-create it from local at revision 1 too.
    return { action: 'upload', expectedRevision: 0, nextRevision: 1, reason: base ? 'server-missing' : 'first-link' };
  }
  if (!isValidRecord(remote)) return { action: 'rejected', reason: 'invalid-remote' };

  if (base) {
    // A server revision lower than what we already synced is a rollback: refuse
    // to silently adopt or overwrite it (no reverse progress / double reward).
    if (remote.revision < base.revision) return { action: 'rejected', reason: 'stale-remote' };
    const localChanged = localChecksum !== (base.localChecksum ?? base.checksum);
    const remoteChanged = remote.revision !== base.revision || remote.checksum !== base.checksum;
    if (!localChanged && !remoteChanged) return { action: 'synced', reason: 'equal', revision: remote.revision, checksum: remote.checksum };
    if (localChanged && !remoteChanged) {
      return { action: 'upload', expectedRevision: remote.revision, nextRevision: remote.revision + 1, reason: 'local-change' };
    }
    if (!localChanged && remoteChanged) return { action: 'restore', record: remote, reason: 'remote-newer' };
    return { action: 'conflict', reason: 'both-changed', remote };
  }

  // No base yet (first link to an account): identical content is already in sync,
  // anything else must be chosen by the user — never overwritten blindly.
  if (remote.checksum === localChecksum) {
    return { action: 'synced', reason: 'equal', revision: remote.revision, checksum: remote.checksum };
  }
  return { action: 'conflict', reason: 'unlinked-remote-exists', remote };
}

export type CloudUploadOutcome =
  | { ok: true; record: CloudRecord }
  | { ok: false; reason: 'conflict'; current: CloudRecord | null }
  | { ok: false; reason: 'rejected'; message: string }
  | { ok: false; reason: 'network'; message: string };

export interface CloudUploadInput {
  expectedRevision: number;
  checksum: string;
  summary: CloudSummary;
  save: unknown;
}

export interface CloudTransport {
  fetchRemote(userId: string): Promise<CloudRecord | null>;
  upload(userId: string, input: CloudUploadInput): Promise<CloudUploadOutcome>;
}

export interface CloudStorage {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

export function memoryCloudStorage(): CloudStorage {
  const m = new Map<string, string>();
  return { get: k => m.get(k) ?? null, set: (k, v) => { m.set(k, v); } };
}

export type CloudStatus =
  | 'guest'       // not linked
  | 'idle'        // linked, nothing to push yet
  | 'dirty'       // local changed, waiting for the 60s / event save
  | 'syncing'     // request in flight
  | 'synced'      // local == server
  | 'offline'     // no network; kept dirty, retries on 'online'
  | 'conflict'    // both sides changed — user must choose
  | 'remote-newer'// server only — offer to load it
  | 'error';

export interface CloudConflictView {
  reason: 'both-changed' | 'unlinked-remote-exists' | 'remote-newer';
  local: CloudSummary;
  remote: Omit<CloudRecord, 'save'>;
}

export interface CloudViewState {
  status: CloudStatus;
  userId: string | null;
  revision: number;
  lastSyncAt: number;
  lastError: string;
  conflict: CloudConflictView | null;
  remoteOffer: CloudConflictView | null;
}

export interface CloudLocalSnapshot {
  save: unknown;
  summary: CloudSummary;
  checksum: string;
}

export interface CloudControllerDeps {
  transport: CloudTransport;
  storage: CloudStorage;
  getLocal: () => CloudLocalSnapshot;
  /** Replace the local save with a server record (backup runs right before). */
  applyRemote: (save: unknown, record: CloudRecord) => void;
  /** Keep a local backup before the server save replaces it. */
  backupLocal?: (save: unknown) => void;
  now?: () => number;
  isOnline?: () => boolean;
  onChange?: (state: CloudViewState) => void;
  autoSaveMs?: number;
  eventDebounceMs?: number;
  maxSaveBytes?: number;
}

export type CloudSyncReason = 'boot' | 'auto' | 'event' | 'manual' | 'online';

function stripRecord(r: CloudRecord): Omit<CloudRecord, 'save'> {
  return { revision: r.revision, updatedAt: r.updatedAt, checksum: r.checksum, summary: r.summary };
}

function byteLength(text: string): number {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text).length;
  return text.length * 2;
}

export class CloudSaveController {
  private userId: string | null = null;
  private base: CloudBase | null = null;
  private dirty = false;
  private syncing = false;
  private status: CloudStatus = 'guest';
  private lastSyncAt = 0;
  private lastError = '';
  private conflict: { reason: CloudConflictView['reason']; local: CloudSummary; remote: CloudRecord } | null = null;
  private remoteOffer: { local: CloudSummary; remote: CloudRecord } | null = null;
  private eventDueAt = 0;
  private lastAutoAt = 0;
  private online = true;
  private readonly now: () => number;
  private readonly isOnline: () => boolean;
  private readonly autoSaveMs: number;
  private readonly eventDebounceMs: number;
  private readonly maxSaveBytes: number;

  constructor(private readonly deps: CloudControllerDeps) {
    this.now = deps.now ?? (() => Date.now());
    this.isOnline = deps.isOnline ?? (() => true);
    this.autoSaveMs = deps.autoSaveMs ?? CLOUD_AUTO_SAVE_MS;
    this.eventDebounceMs = deps.eventDebounceMs ?? CLOUD_EVENT_DEBOUNCE_MS;
    this.maxSaveBytes = deps.maxSaveBytes ?? CLOUD_MAX_SAVE_BYTES;
    this.online = this.isOnline();
  }

  get state(): CloudViewState {
    return {
      status: this.status,
      userId: this.userId,
      revision: this.base?.revision ?? 0,
      lastSyncAt: this.lastSyncAt,
      lastError: this.lastError,
      conflict: this.conflict
        ? { reason: this.conflict.reason, local: this.conflict.local, remote: stripRecord(this.conflict.remote) }
        : null,
      remoteOffer: this.remoteOffer
        ? { reason: 'remote-newer', local: this.remoteOffer.local, remote: stripRecord(this.remoteOffer.remote) }
        : null,
    };
  }

  /** Records a pending conflict's full server payload for resolveConflict(). */
  pendingRemote(): CloudRecord | null {
    return this.conflict?.remote ?? this.remoteOffer?.remote ?? null;
  }

  private emit(): void {
    try { this.deps.onChange?.(this.state); } catch { /* UI listeners must never break sync */ }
  }

  private storeBase(base: CloudBase): void {
    try { this.deps.storage.set(`${CLOUD_BASE_KEY_PREFIX}:${base.userId}`, JSON.stringify(base)); } catch { /* quota */ }
  }

  private loadBase(userId: string): CloudBase | null {
    try {
      const raw = this.deps.storage.get(`${CLOUD_BASE_KEY_PREFIX}:${userId}`);
      if (!raw) return null;
      const b = JSON.parse(raw) as Partial<CloudBase>;
      if (b.userId !== userId || !Number.isInteger(b.revision) || typeof b.checksum !== 'string') return null;
      return {
        userId, revision: b.revision as number, checksum: b.checksum,
        localChecksum: typeof b.localChecksum === 'string' ? b.localChecksum : b.checksum,
        syncedAt: Number(b.syncedAt) || 0,
      };
    } catch { return null; }
  }

  /** null = guest. Switching users clears in-memory sync state (base is per user). */
  setUser(userId: string | null): void {
    if (userId === this.userId) return;
    this.userId = userId;
    this.conflict = null; this.remoteOffer = null; this.eventDueAt = 0; this.dirty = false; this.lastError = '';
    this.base = userId ? this.loadBase(userId) : null;
    this.lastSyncAt = this.base?.syncedAt ?? 0;
    this.lastAutoAt = this.now();
    this.syncing = false;
    this.status = !userId ? 'guest' : (this.online ? 'idle' : 'offline');
    this.emit();
  }

  /** Cheap, called from every local persist(): only flips the dirty flag. */
  markDirty(): void {
    if (!this.userId || this.dirty) return;
    this.dirty = true;
    if (this.status === 'synced' || this.status === 'idle' || this.status === 'dirty' || this.status === 'offline') {
      this.status = this.online ? 'dirty' : 'offline';
      this.emit();
    }
  }

  /** Growth / equipment / reward hook: dirty now, pushed after a short debounce. */
  notifyGrowthEvent(_reason: string): void {
    if (!this.userId) return;
    this.dirty = true;
    this.eventDueAt = this.now() + this.eventDebounceMs;
    if (this.status === 'synced' || this.status === 'idle' || this.status === 'dirty' || this.status === 'offline') {
      this.status = this.online ? 'dirty' : 'offline';
      this.emit();
    }
  }

  setOnline(online: boolean): void {
    const changed = this.online !== online;
    this.online = online;
    if (!this.userId) return;
    if (!online) {
      if (this.status !== 'conflict' && this.status !== 'remote-newer' && this.status !== 'offline') {
        this.status = 'offline'; this.emit();
      }
      return;
    }
    if (changed && this.status === 'offline') {
      this.status = this.dirty ? 'dirty' : (this.base ? 'synced' : 'idle');
      this.emit();
      void this.sync('online'); // resync automatically when the network returns
    }
  }

  /** Called every few seconds by the host; decides whether a save is due. */
  tick(now: number = this.now()): void {
    if (!this.userId) return;
    if (!this.online) {
      if (this.status !== 'offline' && this.status !== 'conflict' && this.status !== 'remote-newer') {
        this.status = 'offline'; this.emit();
      }
      return;
    }
    if (this.syncing || this.conflict || this.remoteOffer) return;
    if (this.eventDueAt > 0 && now >= this.eventDueAt) {
      this.eventDueAt = 0;
      void this.sync('event');
      return;
    }
    // The 60s scheduler wakes on a fixed cadence and saves only when dirty.
    if (now - this.lastAutoAt >= this.autoSaveMs) {
      this.lastAutoAt = now;
      if (this.dirty) void this.sync('auto');
    }
  }

  private failNetwork(e: unknown): void {
    this.lastError = e instanceof Error ? e.message : String(e);
    this.status = this.online ? 'error' : 'offline';
  }

  private applyServerRecord(record: CloudRecord, userId: string): void {
    const before = this.deps.getLocal();
    try { this.deps.backupLocal?.(before.save); } catch { /* backup is best-effort */ }
    this.deps.applyRemote(record.save, record);
    // migrate/normalize may add default fields, so the restored local content can
    // differ from the wire checksum; store the post-restore local checksum so the
    // restored state is not needlessly uploaded again.
    let localChecksum = record.checksum;
    try { localChecksum = this.deps.getLocal().checksum || record.checksum; } catch { /* keep wire checksum */ }
    this.base = { userId, revision: record.revision, checksum: record.checksum, localChecksum, syncedAt: this.now() };
    this.storeBase(this.base);
    this.dirty = false; this.conflict = null; this.remoteOffer = null; this.lastError = '';
    this.lastSyncAt = this.now();
  }

  /**
   * Compare local vs cloud and act. `autoRestore` (boot only) applies a
   * server-only-newer record immediately because local has nothing unsynced.
   * Never throws: every failure lands in `status`/`lastError`.
   */
  async sync(reason: CloudSyncReason, opts: { autoRestore?: boolean } = {}): Promise<CloudStatus> {
    const userId = this.userId;
    if (!userId) return this.status;
    if (this.syncing) return this.status;
    if (!this.online) {
      if (this.status !== 'conflict' && this.status !== 'remote-newer') { this.status = 'offline'; this.emit(); }
      return this.status;
    }
    this.syncing = true;
    this.lastAutoAt = this.now();
    if (this.status !== 'conflict' && this.status !== 'remote-newer') this.status = 'syncing';
    this.lastError = '';
    this.emit();
    try {
      let remote: CloudRecord | null;
      try {
        remote = await this.deps.transport.fetchRemote(userId);
      } catch (e) {
        this.failNetwork(e);
        return this.status;
      }
      if (this.userId !== userId) return this.status; // account changed mid-request
      const local = this.deps.getLocal();
      const decision = decideSync({ base: this.base, localChecksum: local.checksum, remote });
      switch (decision.action) {
        case 'synced': {
          this.base = {
            userId, revision: decision.revision, checksum: remote?.checksum || decision.checksum,
            localChecksum: local.checksum, syncedAt: this.base?.syncedAt ?? this.now(),
          };
          this.storeBase(this.base);
          this.dirty = false; this.conflict = null; this.remoteOffer = null;
          this.status = 'synced';
          if (!this.lastSyncAt) this.lastSyncAt = this.now();
          break;
        }
        case 'upload': {
          let bytes = 0;
          try { bytes = byteLength(JSON.stringify(local.save ?? null)); } catch { /* treat as 0 */ }
          if (bytes > this.maxSaveBytes) {
            this.lastError = '저장 데이터가 너무 커서 서버에 올리지 않았어요';
            this.status = 'error';
            this.dirty = true;
            break;
          }
          let outcome: CloudUploadOutcome;
          try {
            outcome = await this.deps.transport.upload(userId, {
              expectedRevision: decision.expectedRevision, checksum: local.checksum, summary: local.summary, save: local.save,
            });
          } catch (e) { outcome = { ok: false, reason: 'network', message: e instanceof Error ? e.message : String(e) }; }
          if (this.userId !== userId) return this.status;
          if (outcome.ok) {
            const rec = outcome.record;
            if (rec.revision < decision.nextRevision) {
              // A lower revision than the one we just produced is a reversal: refuse it.
              this.lastError = '서버가 더 낮은 버전을 돌려줘 동기화를 멈췄어요';
              this.status = 'error';
              this.dirty = true;
              break;
            }
            this.base = { userId, revision: rec.revision, checksum: rec.checksum || local.checksum, localChecksum: local.checksum, syncedAt: this.now() };
            this.storeBase(this.base);
            this.dirty = false; this.conflict = null; this.remoteOffer = null;
            this.status = 'synced';
            this.lastSyncAt = this.now();
          } else if (outcome.reason === 'conflict') {
            const cur = outcome.current;
            if (cur) {
              this.conflict = { reason: decision.reason === 'first-link' || decision.reason === 'server-missing' ? 'unlinked-remote-exists' : 'both-changed', local: local.summary, remote: cur };
              this.status = 'conflict';
            } else {
              // Optimistic-lock race without the fresh record: re-compare on next attempt.
              this.lastError = '서버 저장이 그 사이 바뀌었어요';
              this.status = this.online ? 'error' : 'offline';
              this.dirty = true;
            }
          } else if (outcome.reason === 'network') {
            this.lastError = outcome.message;
            this.status = this.online ? 'error' : 'offline';
            this.dirty = true;
          } else {
            this.lastError = outcome.message;
            this.status = 'error';
            this.dirty = true;
          }
          break;
        }
        case 'restore': {
          if (decision.record.save === undefined) {
            this.lastError = '서버 저장 내용을 읽지 못했어요';
            this.status = 'error';
            break;
          }
          if (opts.autoRestore) {
            this.applyServerRecord(decision.record, userId);
            this.status = 'synced';
          } else {
            this.remoteOffer = { local: local.summary, remote: decision.record };
            this.status = 'remote-newer';
          }
          break;
        }
        case 'conflict': {
          this.conflict = { reason: decision.reason, local: local.summary, remote: decision.remote };
          this.status = 'conflict';
          break;
        }
        case 'rejected': {
          this.lastError = decision.reason === 'stale-remote'
            ? '서버 저장이 이전 버전으로 되돌아가 있어 자동 동기화를 멈췄어요'
            : '서버 저장 데이터가 올바르지 않아요';
          this.status = 'error';
          break;
        }
      }
      return this.status;
    } catch (e) {
      this.failNetwork(e);
      return this.status;
    } finally {
      if (this.userId === userId) { this.syncing = false; this.emit(); }
    }
  }

  /** Manual "수동 저장": same safe path as auto (never overwrites a newer server save). */
  async saveNow(): Promise<CloudStatus> {
    return this.sync('manual');
  }

  /**
   * Explicit user choice on a conflict / server offer.
   *  'local'  -> overwrite the server with this device (optimistic lock against the
   *              exact revision the user compared; a newer server move returns 'conflict')
   *  'server' -> back up local, then load the server save
   */
  async resolveConflict(choice: 'local' | 'server'): Promise<'ok' | 'conflict' | 'error'> {
    const userId = this.userId;
    const pending = this.conflict ?? (this.remoteOffer ? { reason: 'remote-newer' as const, local: this.remoteOffer.local, remote: this.remoteOffer.remote } : null);
    if (!userId || !pending) return 'error';
    if (!this.online) { this.status = 'offline'; this.emit(); return 'error'; }
    if (this.syncing) return 'error';
    this.syncing = true;
    this.status = 'syncing';
    this.lastError = '';
    this.emit();
    try {
      if (choice === 'server') {
        if (pending.remote.save === undefined) {
          this.lastError = '서버 저장을 불러올 수 없어요';
          this.status = 'error';
          return 'error';
        }
        this.applyServerRecord(pending.remote, userId);
        this.status = 'synced';
        return 'ok';
      }
      const local = this.deps.getLocal();
      let outcome: CloudUploadOutcome;
      try {
        outcome = await this.deps.transport.upload(userId, {
          expectedRevision: pending.remote.revision, checksum: local.checksum, summary: local.summary, save: local.save,
        });
      } catch (e) { outcome = { ok: false, reason: 'network', message: e instanceof Error ? e.message : String(e) }; }
      if (this.userId !== userId) return 'error';
      if (outcome.ok) {
        const rec = outcome.record;
        if (rec.revision <= pending.remote.revision) {
          // Overwriting with a revision that did not advance would be a reversal.
          this.lastError = '서버가 갱신된 버전을 돌려주지 않았어요';
          this.status = 'error';
          return 'error';
        }
        this.base = { userId, revision: rec.revision, checksum: rec.checksum || local.checksum, localChecksum: local.checksum, syncedAt: this.now() };
        this.storeBase(this.base);
        this.dirty = false; this.conflict = null; this.remoteOffer = null;
        this.status = 'synced';
        this.lastSyncAt = this.now();
        return 'ok';
      }
      if (outcome.reason === 'conflict') {
        if (outcome.current) {
          this.conflict = { reason: pending.reason === 'remote-newer' ? 'both-changed' : pending.reason, local: local.summary, remote: outcome.current };
          this.remoteOffer = null;
          this.status = 'conflict';
          this.lastError = '그 사이 서버 저장이 또 바뀌었어요';
          return 'conflict';
        }
        this.lastError = '서버 저장이 그 사이 바뀌었어요';
        this.status = this.online ? 'error' : 'offline';
        return 'error';
      }
      if (outcome.reason === 'network') {
        this.lastError = outcome.message;
        this.status = this.online ? 'error' : 'offline';
        return 'error';
      }
      this.lastError = outcome.message;
      this.status = 'error';
      return 'error';
    } catch (e) {
      this.failNetwork(e);
      return 'error';
    } finally {
      if (this.userId === userId) { this.syncing = false; this.emit(); }
    }
  }
}
