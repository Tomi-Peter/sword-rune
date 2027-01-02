import { describe, it, expect } from 'vitest';
import {
  CloudSaveController, CloudTransport, CloudRecord, CloudUploadOutcome, CloudUploadInput, CloudBase,
  CLOUD_AUTO_SAVE_MS, CLOUD_EVENT_DEBOUNCE_MS, CLOUD_BASE_KEY_PREFIX,
  checksumOfSave, checksumText, stableStringify, summarizeCloudSave, formatPlayTime, formatCloudTime,
  decideSync, memoryCloudStorage, CloudStorage,
} from './cloudSave';

const saveA = { v: 5, level: 7, gold: 1200, essence: 30, region: 'meadow', lastHuntRegion: 'meadow', playSeconds: 600,
  items: [{ uid: 'a', defId: 'sword', plus: 1 }], revision: 3, savedAt: 1000, writerId: 'tab-1', lastSeen: 1000, idleSince: 0 };
const saveB = { ...saveA, gold: 9999, level: 9 };

function rec(revision: number, save: unknown, updatedAt = 5000, summaryOverride?: Partial<CloudRecord['summary']>): CloudRecord {
  return { revision, updatedAt, checksum: checksumOfSave(save), summary: { ...summarizeCloudSave(save as never, '새벽 초원'), ...summaryOverride }, save };
}

class FakeTransport implements CloudTransport {
  remote: CloudRecord | null = null;
  fetchCalls = 0;
  uploads: Array<{ userId: string; input: CloudUploadInput }> = [];
  fetchError: Error | null = null;
  uploadPlan: (input: CloudUploadInput) => CloudUploadOutcome = (input) => {
    // Default: behave like the SQL RPC — optimistic lock on expected_revision.
    if (!this.remote) {
      if (input.expectedRevision !== 0) return { ok: false, reason: 'conflict', current: null };
      this.remote = { revision: 1, updatedAt: 7000, checksum: input.checksum, summary: input.summary, save: input.save };
      return { ok: true, record: this.remote };
    }
    if (this.remote.revision !== input.expectedRevision) return { ok: false, reason: 'conflict', current: this.remote };
    this.remote = { revision: this.remote.revision + 1, updatedAt: 7000 + this.uploads.length, checksum: input.checksum, summary: input.summary, save: input.save };
    return { ok: true, record: this.remote };
  };
  async fetchRemote(_userId: string): Promise<CloudRecord | null> {
    this.fetchCalls++;
    if (this.fetchError) throw this.fetchError;
    return this.remote ? { ...this.remote } : null;
  }
  async upload(userId: string, input: CloudUploadInput): Promise<CloudUploadOutcome> {
    this.uploads.push({ userId, input });
    return this.uploadPlan(input);
  }
}

function makeController(transport: FakeTransport, opts: {
  storage?: CloudStorage; online?: { value: boolean }; saveRef?: { current: unknown };
} = {}) {
  const storage = opts.storage ?? memoryCloudStorage();
  const online = opts.online ?? { value: true };
  const saveRef = opts.saveRef ?? { current: saveA as unknown };
  let clock = 100_000;
  const log: string[] = [];
  const backups: unknown[] = [];
  const applied: CloudRecord[] = [];
  const states: string[] = [];
  const ctrl = new CloudSaveController({
    transport,
    storage,
    now: () => clock,
    isOnline: () => online.value,
    getLocal: () => ({ save: saveRef.current, summary: summarizeCloudSave(saveRef.current as never, '새벽 초원'), checksum: checksumOfSave(saveRef.current) }),
    backupLocal: (s) => { backups.push(s); log.push('backup'); },
    applyRemote: (s, r) => { log.push('applyRemote'); applied.push(r); saveRef.current = s; },
    onChange: (st) => { states.push(st.status); },
  });
  return { ctrl, storage, online, saveRef, backups, applied, states, log, advance: (ms: number) => { clock += ms; return clock; }, now: () => clock };
}

describe('14.5 cloudSave — summary, checksum, formatters', () => {
  it('summarizes level, gold, region and play time with safe defaults', () => {
    expect(summarizeCloudSave(saveA as never, '새벽 초원')).toEqual({ level: 7, gold: 1200, essence: 30, region: '새벽 초원', playSeconds: 600 });
    expect(summarizeCloudSave({ level: 0, gold: -5 } as never)).toEqual({ level: 1, gold: 0, essence: 0, region: '', playSeconds: 0 });
    expect(summarizeCloudSave(null)).toEqual({ level: 1, gold: 0, essence: 0, region: '', playSeconds: 0 });
    expect(summarizeCloudSave({ lastHuntRegion: 'forest' } as never).region).toBe('forest');
  });

  it('stableStringify ignores object key order', () => {
    expect(stableStringify({ b: 1, a: { d: [1, { y: 2, x: 1 }], c: null } }))
      .toBe(stableStringify({ a: { c: null, d: [1, { x: 1, y: 2 }] }, b: 1 }));
  });

  it('checksum ignores volatile bookkeeping fields but changes with game content', () => {
    const base = checksumOfSave(saveA);
    expect(checksumOfSave({ ...saveA, revision: 999, savedAt: 123456, writerId: 'other-tab', lastSeen: 5, idleSince: 9 })).toBe(base);
    expect(checksumOfSave({ ...saveA, cloudLinkPrompted: true, onlineName: 'x', serverUrl: 'y' })).toBe(base);
    expect(checksumOfSave(saveB)).not.toBe(base);
    expect(checksumOfSave({ ...saveA, items: [{ uid: 'a', defId: 'sword', plus: 2 }] })).not.toBe(base);
    expect(checksumOfSave({ ...saveA, playSeconds: 601 })).not.toBe(base);
    // Key order of the input object must not matter.
    const reordered: Record<string, unknown> = {};
    for (const k of Object.keys(saveA).reverse()) reordered[k] = (saveA as Record<string, unknown>)[k];
    expect(checksumOfSave(reordered)).toBe(base);
    expect(base).toMatch(/^[0-9a-f]{16}$/);
    expect(checksumText('')).toMatch(/^[0-9a-f]{16}$/);
  });

  it('formats play time and save timestamps', () => {
    expect(formatPlayTime(0)).toBe('0초');
    expect(formatPlayTime(59)).toBe('59초');
    expect(formatPlayTime(60)).toBe('1분');
    expect(formatPlayTime(3599)).toBe('59분');
    expect(formatPlayTime(3660)).toBe('1시간 1분');
    expect(formatCloudTime(0)).toBe('기록 없음');
    expect(formatCloudTime(NaN)).toBe('기록 없음');
    const d = new Date(2027, 0, 2, 9, 5);
    expect(formatCloudTime(d.getTime())).toBe('1월 2일 09:05');
  });
});

describe('14.5 cloudSave — decideSync decision table', () => {
  const remote1 = rec(1, saveA);
  const base1: CloudBase = { userId: 'u1', revision: 1, checksum: remote1.checksum, syncedAt: 1 };

  it('first guest link (no record, no base) uploads local as revision 1', () => {
    const d = decideSync({ base: null, localChecksum: checksumOfSave(saveA), remote: null });
    expect(d).toMatchObject({ action: 'upload', expectedRevision: 0, nextRevision: 1, reason: 'first-link' });
  });

  it('base exists but cloud row vanished → re-create from local (expectedRevision 0)', () => {
    const d = decideSync({ base: base1, localChecksum: checksumOfSave(saveA), remote: null });
    expect(d).toMatchObject({ action: 'upload', expectedRevision: 0, nextRevision: 1, reason: 'server-missing' });
  });

  it('only local changed → upload with optimistic lock against the server revision', () => {
    const base3: CloudBase = { userId: 'u1', revision: 3, checksum: checksumOfSave(saveA), localChecksum: checksumOfSave(saveA), syncedAt: 1 };
    const d = decideSync({ base: base3, localChecksum: checksumOfSave(saveB), remote: rec(3, saveA) });
    expect(d).toMatchObject({ action: 'upload', expectedRevision: 3, nextRevision: 4, reason: 'local-change' });
  });

  it('a stored base without localChecksum falls back to its wire checksum', () => {
    const legacyBase: CloudBase = { userId: 'u1', revision: 3, checksum: checksumOfSave(saveA), syncedAt: 1 };
    expect(decideSync({ base: legacyBase, localChecksum: checksumOfSave(saveA), remote: rec(3, saveA) }).action).toBe('synced');
    expect(decideSync({ base: legacyBase, localChecksum: checksumOfSave(saveB), remote: rec(3, saveA) }).action).toBe('upload');
  });

  it('only server changed → restore (remote newer)', () => {
    const remote = rec(2, saveB);
    const d = decideSync({ base: base1, localChecksum: checksumOfSave(saveA), remote });
    expect(d.action).toBe('restore');
    if (d.action === 'restore') expect(d.record.revision).toBe(2);
  });

  it('both sides changed → conflict, never an automatic overwrite', () => {
    const remote = rec(2, { ...saveA, gold: 4242 });
    const d = decideSync({ base: base1, localChecksum: checksumOfSave(saveB), remote });
    expect(d).toMatchObject({ action: 'conflict', reason: 'both-changed' });
  });

  it('same content on both sides → synced', () => {
    const d = decideSync({ base: base1, localChecksum: remote1.checksum, remote: rec(1, saveA) });
    expect(d).toMatchObject({ action: 'synced', reason: 'equal', revision: 1 });
  });

  it('first link to an account that already has a different save → conflict (no blind overwrite)', () => {
    const d = decideSync({ base: null, localChecksum: checksumOfSave(saveB), remote: rec(4, saveA) });
    expect(d).toMatchObject({ action: 'conflict', reason: 'unlinked-remote-exists' });
    expect(d.action === 'conflict' && d.remote.revision).toBe(4);
  });

  it('first link whose content is already identical → synced, adopts the server revision', () => {
    const d = decideSync({ base: null, localChecksum: checksumOfSave(saveA), remote: rec(5, saveA) });
    expect(d).toMatchObject({ action: 'synced', revision: 5 });
  });

  it('server revision below the synced base (rollback) is rejected', () => {
    const base3: CloudBase = { userId: 'u1', revision: 3, checksum: 'x', syncedAt: 1 };
    const d = decideSync({ base: base3, localChecksum: checksumOfSave(saveA), remote: rec(2, saveA) });
    expect(d).toEqual({ action: 'rejected', reason: 'stale-remote' });
  });

  it('malformed server record is rejected', () => {
    expect(decideSync({ base: null, localChecksum: 'x', remote: { revision: 0, updatedAt: 1, checksum: 'a', summary: summarizeCloudSave(null) } }))
      .toEqual({ action: 'rejected', reason: 'invalid-remote' });
    expect(decideSync({ base: null, localChecksum: 'x', remote: { revision: 1, updatedAt: 1, checksum: '', summary: summarizeCloudSave(null) } }))
      .toEqual({ action: 'rejected', reason: 'invalid-remote' });
  });
});

describe('14.5 cloudSave — controller sync, scheduler and safety', () => {
  it('guest: tick does nothing and never touches the transport', () => {
    const t = new FakeTransport();
    const { ctrl, advance } = makeController(t);
    ctrl.tick(advance(CLOUD_AUTO_SAVE_MS * 3));
    expect(ctrl.state.status).toBe('guest');
    expect(t.fetchCalls).toBe(0);
    expect(t.uploads.length).toBe(0);
  });

  it('first link uploads local as revision 1 and records the base', async () => {
    const t = new FakeTransport();
    const { ctrl, storage } = makeController(t);
    ctrl.setUser('u1');
    expect(ctrl.state.status).toBe('idle');
    await ctrl.sync('boot');
    expect(t.uploads.length).toBe(1);
    expect(t.uploads[0]).toMatchObject({ userId: 'u1', input: { expectedRevision: 0, checksum: checksumOfSave(saveA) } });
    expect(ctrl.state).toMatchObject({ status: 'synced', revision: 1, lastSyncAt: expect.any(Number) });
    const savedBase = JSON.parse(storage.get(`${CLOUD_BASE_KEY_PREFIX}:u1`)!);
    expect(savedBase).toMatchObject({ userId: 'u1', revision: 1, checksum: checksumOfSave(saveA) });
  });

  it('60s auto-save only fires while dirty', async () => {
    const t = new FakeTransport();
    const { ctrl, saveRef, advance } = makeController(t);
    ctrl.setUser('u1');
    await ctrl.sync('boot'); // upload rev 1 → synced
    expect(t.uploads.length).toBe(1);

    // Not dirty: even after the interval nothing is uploaded.
    ctrl.tick(advance(CLOUD_AUTO_SAVE_MS + 1000));
    await Promise.resolve();
    expect(t.uploads.length).toBe(1);

    // Local changes → dirty; before 60s: no upload; after 60s: upload with expectedRevision 1.
    saveRef.current = saveB;
    ctrl.markDirty();
    expect(ctrl.state.status).toBe('dirty');
    ctrl.tick(advance(CLOUD_AUTO_SAVE_MS - 1));
    await Promise.resolve();
    expect(t.uploads.length).toBe(1);
    ctrl.tick(advance(2));
    await new Promise(r => setTimeout(r, 0));
    expect(t.uploads.length).toBe(2);
    expect(t.uploads[1].input.expectedRevision).toBe(1);
    expect(ctrl.state).toMatchObject({ status: 'synced', revision: 2 });
  });

  it('growth/equipment events are debounced, then saved', async () => {
    const t = new FakeTransport();
    const { ctrl, saveRef, advance, now } = makeController(t);
    ctrl.setUser('u1');
    await ctrl.sync('boot');
    saveRef.current = saveB;
    ctrl.notifyGrowthEvent('levelup');
    advance(1000); ctrl.notifyGrowthEvent('equip'); // debounce restarts
    ctrl.tick(now() + CLOUD_EVENT_DEBOUNCE_MS - 1);
    await Promise.resolve();
    expect(t.uploads.length).toBe(1);
    ctrl.tick(now() + CLOUD_EVENT_DEBOUNCE_MS + 1);
    await new Promise(r => setTimeout(r, 0));
    expect(t.uploads.length).toBe(2);
    expect(ctrl.state.status).toBe('synced');
  });

  it('network failure keeps local state, reports error and retries on a later tick', async () => {
    const t = new FakeTransport();
    const { ctrl, saveRef, advance, states } = makeController(t);
    ctrl.setUser('u1');
    t.uploadPlan = () => ({ ok: false, reason: 'network', message: 'offline' });
    await ctrl.sync('boot');
    expect(ctrl.state.status).toBe('error');
    expect(ctrl.state.lastError).toBe('offline');
    expect(saveRef.current).toBe(saveA); // local save untouched
    expect(states).toContain('error');
    // The next auto tick retries because the save is still dirty.
    t.uploadPlan = (input) => {
      t.remote = { revision: 1, updatedAt: 9000, checksum: input.checksum, summary: input.summary, save: input.save };
      return { ok: true, record: t.remote };
    };
    ctrl.tick(advance(CLOUD_AUTO_SAVE_MS + 1));
    await new Promise(r => setTimeout(r, 0));
    expect(ctrl.state.status).toBe('synced');
    expect(t.uploads.length).toBe(2);
  });

  it('a thrown transport error never rejects sync()', async () => {
    const t = new FakeTransport();
    t.fetchError = new Error('boom');
    const { ctrl } = makeController(t);
    ctrl.setUser('u1');
    await expect(ctrl.sync('boot')).resolves.toBe('error');
    expect(ctrl.state.lastError).toBe('boom');
  });

  it('offline: no request, status offline, and online return re-syncs automatically', async () => {
    const t = new FakeTransport();
    const online = { value: false };
    const { ctrl, saveRef } = makeController(t, { online });
    ctrl.setUser('u1');
    expect(ctrl.state.status).toBe('offline');
    ctrl.tick(200_000);
    await Promise.resolve();
    expect(t.fetchCalls).toBe(0);
    expect(t.uploads.length).toBe(0);

    saveRef.current = saveB; // played offline
    ctrl.markDirty();
    expect(ctrl.state.status).toBe('offline');
    online.value = true;
    ctrl.setOnline(true);
    await new Promise(r => setTimeout(r, 0));
    expect(t.uploads.length).toBe(1);
    expect(ctrl.state.status).toBe('synced');
  });

  it('both changed → conflict; nothing is uploaded or applied until the user chooses', async () => {
    const t = new FakeTransport();
    const { ctrl, saveRef, advance, backups, applied } = makeController(t);
    ctrl.setUser('u1');
    await ctrl.sync('boot'); // rev 1 = saveA
    // Another device saved rev 2, and this device changed locally too.
    t.remote = rec(2, { ...saveA, gold: 5555 });
    saveRef.current = saveB;
    ctrl.markDirty();
    ctrl.tick(advance(CLOUD_AUTO_SAVE_MS + 1));
    await new Promise(r => setTimeout(r, 0));
    expect(ctrl.state.status).toBe('conflict');
    expect(ctrl.state.conflict).toMatchObject({ reason: 'both-changed', local: { level: 9, gold: 9999 }, remote: { revision: 2, summary: { level: 7, gold: 5555 } } });
    expect(t.uploads.length).toBe(1); // only the first-link upload; no overwrite
    expect(applied.length).toBe(0);
    expect(backups.length).toBe(0);
    expect(saveRef.current).toBe(saveB);
    // Conflict blocks further automatic attempts.
    ctrl.tick(advance(CLOUD_AUTO_SAVE_MS * 2));
    await Promise.resolve();
    expect(t.uploads.length).toBe(1);
  });

  it('choosing "local" overwrites the server with the compared revision as the lock', async () => {
    const t = new FakeTransport();
    const { ctrl, saveRef } = makeController(t);
    ctrl.setUser('u1');
    await ctrl.sync('boot');
    t.remote = rec(2, { ...saveA, gold: 5555 });
    saveRef.current = saveB;
    ctrl.markDirty();
    await ctrl.sync('auto');
    expect(ctrl.state.status).toBe('conflict');
    const r = await ctrl.resolveConflict('local');
    expect(r).toBe('ok');
    expect(t.uploads.length).toBe(2);
    expect(t.uploads[1].input.expectedRevision).toBe(2);
    expect(t.remote).toMatchObject({ revision: 3, checksum: checksumOfSave(saveB) });
    expect(ctrl.state).toMatchObject({ status: 'synced', revision: 3, conflict: null });
  });

  it('choosing "local" while the server moved again returns conflict with the fresh record', async () => {
    const t = new FakeTransport();
    const { ctrl, saveRef } = makeController(t);
    ctrl.setUser('u1');
    await ctrl.sync('boot');
    t.remote = rec(2, { ...saveA, gold: 5555 });
    saveRef.current = saveB;
    ctrl.markDirty();
    await ctrl.sync('auto');
    // Another device writes rev 3 before the user decides.
    t.remote = rec(3, { ...saveA, gold: 7777 });
    const r = await ctrl.resolveConflict('local');
    expect(r).toBe('conflict');
    expect(ctrl.state.status).toBe('conflict');
    expect(ctrl.state.conflict?.remote.revision).toBe(3);
    expect(t.remote.revision).toBe(3); // server row untouched by the losing write
  });

  it('choosing "server" backs up the local save first, then applies the server save', async () => {
    const t = new FakeTransport();
    const { ctrl, saveRef, backups, applied, log, storage } = makeController(t);
    ctrl.setUser('u1');
    await ctrl.sync('boot');
    const serverSave = { ...saveA, gold: 5555 };
    t.remote = rec(2, serverSave);
    saveRef.current = saveB;
    ctrl.markDirty();
    await ctrl.sync('auto');
    expect(ctrl.state.status).toBe('conflict');
    const r = await ctrl.resolveConflict('server');
    expect(r).toBe('ok');
    expect(log).toEqual(['backup', 'applyRemote']);
    expect(backups[0]).toBe(saveB); // the local save as it was before replacing
    expect(applied[0].revision).toBe(2);
    expect(saveRef.current).toEqual(serverSave);
    expect(ctrl.state).toMatchObject({ status: 'synced', revision: 2, conflict: null });
    expect(JSON.parse(storage.get(`${CLOUD_BASE_KEY_PREFIX}:u1`)!).revision).toBe(2);
  });

  it('server-only change: boot auto-restores safely, mid-session it only offers', async () => {
    const t = new FakeTransport();
    const sharedStorage = memoryCloudStorage();
    // Device synced saveA at rev 1.
    const first = makeController(t, { storage: sharedStorage });
    first.ctrl.setUser('u1');
    await first.ctrl.sync('boot');
    expect(first.ctrl.state.revision).toBe(1);

    // Another device wrote rev 2.
    t.remote = rec(2, { ...saveA, gold: 31337 });

    // Same device, same storage, new session: mid-session sync offers instead of replacing.
    const clean = makeController(t, { storage: sharedStorage });
    clean.ctrl.setUser('u1');
    const st = await clean.ctrl.sync('auto');
    expect(st).toBe('remote-newer');
    expect(clean.ctrl.state.remoteOffer).toMatchObject({ remote: { revision: 2 } });
    expect(clean.applied.length).toBe(0);
    expect(clean.saveRef.current).toBe(saveA);

    // The offer can be accepted explicitly (backup + apply).
    expect(await clean.ctrl.resolveConflict('server')).toBe('ok');
    expect(clean.log).toEqual(['backup', 'applyRemote']);
    expect(clean.saveRef.current).toEqual({ ...saveA, gold: 31337 });
    expect(clean.ctrl.state.status).toBe('synced');

    // Boot with autoRestore applies immediately (local had nothing unsynced).
    t.remote = rec(3, { ...saveA, gold: 40404 });
    const boot = makeController(t, { storage: sharedStorage, saveRef: { current: { ...saveA, gold: 31337 } } });
    boot.ctrl.setUser('u1');
    await boot.ctrl.sync('boot', { autoRestore: true });
    expect(boot.applied.length).toBe(1);
    expect(boot.backups.length).toBe(1);
    expect(boot.saveRef.current).toEqual({ ...saveA, gold: 40404 });
    expect(boot.ctrl.state.status).toBe('synced');
  });

  it('auto-restored save whose normalized local checksum differs from the wire checksum is not re-uploaded', async () => {
    const t = new FakeTransport();
    const saveRef = { current: saveA as unknown };
    const normalizedOf = (s: unknown) => ({ ...(s as Record<string, unknown>), normalized: true });
    const ctrl = new CloudSaveController({
      transport: t,
      storage: memoryCloudStorage(),
      now: () => 1000,
      getLocal: () => ({ save: saveRef.current, summary: summarizeCloudSave(saveRef.current as never), checksum: checksumOfSave(saveRef.current) }),
      backupLocal: () => {},
      applyRemote: (s) => { saveRef.current = normalizedOf(s); },
    });
    ctrl.setUser('u1');
    await ctrl.sync('boot'); // rev 1 = saveA
    const serverSave = { ...saveA, gold: 5555 };
    t.remote = rec(2, serverSave);
    expect(await ctrl.sync('boot', { autoRestore: true })).toBe('synced');
    expect(saveRef.current).toEqual(normalizedOf(serverSave));
    const uploadsAfterRestore = t.uploads.length;
    // Next tick: neither side changed → synced, no upload loop.
    ctrl.markDirty();
    ctrl.tick(1000 + CLOUD_AUTO_SAVE_MS + 1);
    await new Promise(r => setTimeout(r, 0));
    expect(t.uploads.length).toBe(uploadsAfterRestore);
    expect(ctrl.state.status).toBe('synced');
  });

  it('refuses to adopt a server record with a lower revision than the base (no reversal)', async () => {
    const t = new FakeTransport();
    const { ctrl, saveRef, applied } = makeController(t);
    ctrl.setUser('u1');
    await ctrl.sync('boot'); // rev 1
    saveRef.current = saveB; ctrl.markDirty();
    await ctrl.sync('auto'); // rev 2
    expect(ctrl.state.revision).toBe(2);
    t.remote = rec(1, saveA); // server rolled back
    const st = await ctrl.sync('auto');
    expect(st).toBe('error');
    expect(ctrl.state.lastError).toContain('이전 버전');
    expect(applied.length).toBe(0);
    expect(saveRef.current).toBe(saveB);
  });

  it('rejects a server response whose revision did not advance', async () => {
    const t = new FakeTransport();
    const { ctrl } = makeController(t);
    ctrl.setUser('u1');
    t.uploadPlan = (input) => ({ ok: true, record: { revision: 0, updatedAt: 1, checksum: input.checksum, summary: input.summary, save: input.save } });
    await ctrl.sync('boot');
    expect(ctrl.state.status).toBe('error');
  });

  it('oversized saves are not uploaded (free-tier payload guard) and never throw', async () => {
    const t = new FakeTransport();
    const big = { ...saveA, blob: 'x'.repeat(600 * 1024) };
    const { ctrl } = makeController(t, { saveRef: { current: big } });
    ctrl.setUser('u1');
    await ctrl.sync('boot');
    expect(ctrl.state.status).toBe('error');
    expect(ctrl.state.lastError).toContain('너무 커서');
    expect(t.uploads.length).toBe(0);
  });

  it('upload race (409) becomes a conflict with the fresh server record', async () => {
    const t = new FakeTransport();
    const { ctrl, saveRef } = makeController(t);
    ctrl.setUser('u1');
    await ctrl.sync('boot');
    const fresh = rec(2, { ...saveA, gold: 8080 });
    t.uploadPlan = () => ({ ok: false, reason: 'conflict', current: fresh });
    saveRef.current = saveB; ctrl.markDirty();
    ctrl.tick(200_000);
    await new Promise(r => setTimeout(r, 0));
    expect(ctrl.state.status).toBe('conflict');
    expect(ctrl.state.conflict?.remote.revision).toBe(2);
  });

  it('setUser(null) returns to guest and stops syncing; switching users uses their own base', async () => {
    const t = new FakeTransport();
    const { ctrl, storage } = makeController(t);
    ctrl.setUser('u1');
    await ctrl.sync('boot'); // rev 1 under u1
    ctrl.setUser(null);
    expect(ctrl.state).toMatchObject({ status: 'guest', userId: null });
    ctrl.tick(500_000);
    expect(t.fetchCalls).toBe(1);

    // u2 has never synced; the cloud already holds u1's rows only (per-user RLS in production).
    t.remote = null;
    ctrl.setUser('u2');
    await ctrl.sync('boot');
    expect(t.uploads[t.uploads.length - 1].userId).toBe('u2');
    expect(JSON.parse(storage.get(`${CLOUD_BASE_KEY_PREFIX}:u2`)!).revision).toBe(1);
    expect(JSON.parse(storage.get(`${CLOUD_BASE_KEY_PREFIX}:u1`)!).revision).toBe(1);
  });
});
