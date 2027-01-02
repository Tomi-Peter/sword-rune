// Save coordination (QA-001): every save carries a monotonic revision and a
// timestamp. A stale tab must never overwrite a newer save; on load, the
// newest of IndexedDB / LocalStorage wins instead of a fixed priority.
export interface SaveMeta { revision: number; savedAt: number; writerId: string; epoch?: number; }

export function saveMeta(raw: Partial<SaveMeta> | null | undefined): SaveMeta {
  return {
    revision: typeof raw?.revision === 'number' && raw.revision > 0 ? raw.revision : 0,
    savedAt: typeof raw?.savedAt === 'number' ? raw.savedAt : 0,
    writerId: typeof raw?.writerId === 'string' ? raw.writerId : '',
    epoch: typeof raw?.epoch === 'number' && raw.epoch > 0 ? raw.epoch : 0,
  };
}
/** True when `candidate` is strictly newer than `current`. */
export function isNewerSave(
  candidate: Partial<SaveMeta> | null | undefined,
  current: Partial<SaveMeta> | null | undefined,
): boolean {
  const c = saveMeta(candidate), k = saveMeta(current);
  if ((c.epoch ?? 0) !== (k.epoch ?? 0)) return (c.epoch ?? 0) > (k.epoch ?? 0); // QA-022 reset generation wins
  if (c.revision !== k.revision) return c.revision > k.revision;
  return c.savedAt > k.savedAt;
}
export function pickNewestSave<T extends Partial<SaveMeta>>(a: T | null, b: T | null): T | null {
  if (!a) return b;
  if (!b) return a;
  return isNewerSave(b, a) ? b : a;
}
