// Stage 9.5 (ART-002) — single AudioManager for BGM + SFX.
//
// Design contracts:
// - BGM scene mapping: title / village / field / battle / boss / cutscene (6 approved tracks).
// - SFX mapping: 17 approved sounds (v1 12 + P1 3 + split guard/evade 2).
// - OGG (Opus) preferred, MP3 fallback detected with canPlayType() and also on decode failure.
// - Memory: never decode all BGM at once. Only the current track and (during a crossfade)
//   the next track are retained; previous buffers are released as soon as the fade completes.
// - Never blocks the game: every load/decode/play call is fire-and-forget and failures are
//   recorded for diagnostics while the game continues silently.
// - BGM/SFX playbackRate is always 1.0 (battle speed never changes music speed).
// - Respects save.sound via setEnabled(), pauses on document.visibilitychange, and unlocks
//   playback on the first user gesture.
// Pure helpers + dependency-injected WebAudio surface keep this unit-testable in Node.

export type BgmScene = 'title' | 'village' | 'field' | 'battle' | 'boss' | 'cutscene';
export type AudioFormat = 'ogg' | 'mp3';

export type SfxId =
  | 'sword_slash' | 'critical_hit' | 'player_hurt' | 'magic_attack' | 'heal'
  | 'potion_use' | 'level_up' | 'class_advance' | 'equip_enhance' | 'item_pickup'
  | 'ui_tap' | 'boss_appear'
  | 'boss_victory' | 'battle_defeat' | 'bow_attack'
  | 'guard_block' | 'evade_dodge';

export const BGM_SCENES: readonly BgmScene[] = ['title', 'village', 'field', 'battle', 'boss', 'cutscene'];

/** Exact approved BGM track stem per scene (assets/audio-review v1). */
export const BGM_TRACK_BY_SCENE: Record<BgmScene, string> = {
  title: '01_title_dawn_lighthouse',
  village: '02_dawn_meadow_village',
  field: '03_field_exploration',
  battle: '04_battle_normal',
  boss: '05_battle_boss',
  cutscene: '06_story_cutscene',
};

/** Exact approved SFX id -> file stem (v1 12 + P1 3 + split guard/evade 2). */
export const SFX_FILE_BY_ID: Record<SfxId, string> = {
  sword_slash: 'sfx_sword_slash',
  critical_hit: 'sfx_critical_hit',
  player_hurt: 'sfx_player_hurt',
  magic_attack: 'sfx_magic_attack',
  heal: 'sfx_heal',
  potion_use: 'sfx_potion_use',
  level_up: 'sfx_level_up',
  class_advance: 'sfx_class_advance',
  equip_enhance: 'sfx_equip_enhance',
  item_pickup: 'sfx_item_pickup',
  ui_tap: 'sfx_ui_tap',
  boss_appear: 'sfx_boss_appear',
  boss_victory: 'sfx_boss_victory',
  battle_defeat: 'sfx_battle_defeat',
  bow_attack: 'sfx_bow_attack',
  guard_block: 'sfx_guard_block',
  evade_dodge: 'sfx_evade_dodge',
};

export const SFX_IDS: readonly SfxId[] = Object.keys(SFX_FILE_BY_ID) as SfxId[];

export const BGM_PLAYBACK_RATE = 1;
export const BGM_VOLUME = 0.55;
export const SFX_VOLUME = 0.75;
export const BGM_CROSSFADE_MS = 800;
export const SFX_COOLDOWN_MS = 60;
export const MAX_SFX_VOICES = 8;
export const MAX_BGM_BUFFERS = 2;
export const FAIL_BACKOFF_MS = 5000;

export function isBgmScene(v: unknown): v is BgmScene {
  return typeof v === 'string' && (BGM_SCENES as readonly string[]).includes(v);
}

export function isSfxId(v: unknown): v is SfxId {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(SFX_FILE_BY_ID, v);
}

/**
 * OGG (Opus) is preferred when the browser reports it can decode it.
 * Anything empty / unknown / throwing falls back to MP3.
 */
export function detectAudioFormat(canPlayType: (mime: string) => string): AudioFormat {
  try {
    for (const mime of ['audio/ogg; codecs="opus"', 'audio/ogg; codecs=opus', 'audio/ogg']) {
      const verdict = canPlayType(mime);
      if (verdict === 'probably' || verdict === 'maybe') return 'ogg';
    }
  } catch { /* treat as unsupported */ }
  return 'mp3';
}

export function audioAssetPath(kind: 'bgm' | 'sfx', stem: string, format: AudioFormat): string {
  return `${kind}/${stem}.${format}`;
}

export function audioAssetUrl(kind: 'bgm' | 'sfx', stem: string, format: AudioFormat, baseUrl = './audio/', version = ''): string {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const url = `${base}${audioAssetPath(kind, stem, format)}`;
  // Stage 16: version query (?v=<build id>) lets a new deploy bypass cached
  // audio entries; omitted (empty version) in unit tests / legacy callers.
  return version ? `${url}?v=${encodeURIComponent(version)}` : url;
}

// ---------- minimal WebAudio surface (injectable for Node tests) ----------
export interface AudioParamLike {
  value: number;
  setValueAtTime?(value: number, time: number): void;
  linearRampToValueAtTime?(value: number, time: number): void;
  cancelScheduledValues?(time: number): void;
}
export interface GainNodeLike {
  gain: AudioParamLike;
  connect?(dest: unknown): unknown;
  disconnect?(): void;
}
export interface BufferSourceLike {
  buffer: AudioBuffer | null;
  loop: boolean;
  playbackRate: AudioParamLike;
  onended: (() => void) | null;
  connect?(dest: unknown): unknown;
  disconnect?(): void;
  start(when?: number): void;
  stop(when?: number): void;
}
export interface AudioContextLike {
  state: string;
  currentTime: number;
  destination: unknown;
  createGain(): GainNodeLike;
  createBufferSource(): BufferSourceLike;
  decodeAudioData(data: ArrayBuffer): Promise<AudioBuffer>;
  resume?(): Promise<void>;
  suspend?(): Promise<void>;
}
export interface FetchResponseLike {
  ok: boolean;
  status: number;
  arrayBuffer(): Promise<ArrayBuffer>;
}
export type FetchLike = (url: string) => Promise<FetchResponseLike>;

export interface VisibilityDoc {
  hidden: boolean;
  addEventListener(type: string, listener: () => void): void;
}
export interface GestureTarget {
  addEventListener(type: string, listener: () => void, options?: unknown): void;
}

export interface AudioManagerOptions {
  baseUrl?: string;
  /** Build id appended as ?v= to every audio URL (cache busting across deploys). */
  version?: string;
  format?: 'auto' | AudioFormat;
  enabled?: boolean;
  createContext?: () => AudioContextLike | null;
  fetchImpl?: FetchLike;
  canPlayType?: (mime: string) => string;
  now?: () => number;
  schedule?: (fn: () => void, ms: number) => unknown;
  cancelSchedule?: (handle: unknown) => void;
  crossfadeMs?: number;
  cooldownMs?: number;
  maxSfxVoices?: number;
  bgmVolume?: number;
  sfxVolume?: number;
}

export interface AudioDebugState {
  enabled: boolean;
  unlocked: boolean;
  paused: boolean;
  format: AudioFormat;
  desiredScene: BgmScene | null;
  currentScene: BgmScene | null;
  currentTrack: string | null;
  currentUrl: string | null;
  playbackRate: number;
  bgmPlaying: boolean;
  bgmRetained: number;
  maxBgmRetained: number;
  loadingScene: BgmScene | null;
  activeSfx: number;
  lastSfx: SfxId | null;
  suppressedSfx: number;
  sfxCount: Record<string, number>;
  requested: string[];
  errors: string[];
  fallbacks: string[];
}

interface BgmVoice {
  scene: BgmScene;
  stem: string;
  buffer: AudioBuffer;
  source: BufferSourceLike;
  gain: GainNodeLike;
  url: string;
  stopped: boolean;
}
interface SfxVoice {
  id: SfxId;
  source: BufferSourceLike;
  gain: GainNodeLike;
}

function defaultCanPlayType(): (mime: string) => string {
  try {
    if (typeof document !== 'undefined') {
      const el = document.createElement('audio');
      if (el && typeof el.canPlayType === 'function') return (mime: string) => el.canPlayType(mime);
    }
  } catch { /* ignore */ }
  return () => '';
}

function defaultCreateContext(): AudioContextLike | null {
  try {
    const g = globalThis as unknown as {
      AudioContext?: new () => unknown;
      webkitAudioContext?: new () => unknown;
    };
    const Ctor = g.AudioContext ?? g.webkitAudioContext;
    if (!Ctor) return null;
    return new Ctor() as AudioContextLike;
  } catch { return null; }
}

function defaultFetch(url: string): Promise<FetchResponseLike> {
  if (typeof fetch !== 'function') return Promise.reject(new Error('fetch unavailable'));
  return fetch(url) as unknown as Promise<FetchResponseLike>;
}

function errText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export class AudioManager {
  readonly format: AudioFormat;
  private readonly baseUrl: string;
  private readonly version: string;
  private readonly createContext: () => AudioContextLike | null;
  private readonly fetchImpl: FetchLike;
  private readonly now: () => number;
  private readonly schedule: (fn: () => void, ms: number) => unknown;
  private readonly cancelSchedule: (handle: unknown) => void;
  private readonly crossfadeMs: number;
  private readonly cooldownMs: number;
  private readonly maxSfxVoices: number;
  private readonly bgmVolume: number;
  private readonly sfxVolume: number;

  private ctx: AudioContextLike | null = null;
  private master: GainNodeLike | null = null;

  private enabled: boolean;
  private unlocked = false;
  private paused = false;
  private desiredScene: BgmScene | null = null;

  private current: BgmVoice | null = null;
  private fading = new Set<BgmVoice>();
  private fadeTimers = new Map<BgmVoice, unknown>();
  private bgmBuffers = new Map<string, AudioBuffer>();
  private loadingScene: BgmScene | null = null;
  private loadEpoch = 0;
  private failedSceneAt = new Map<BgmScene, number>();

  private sfxBuffers = new Map<SfxId, AudioBuffer>();
  private sfxLoading = new Map<SfxId, Promise<AudioBuffer | null>>();
  private sfxLastAt = new Map<SfxId, number>();
  private sfxFailedAt = new Map<SfxId, number>();
  private sfxVoices = new Set<SfxVoice>();

  private requested: string[] = [];
  private errors: string[] = [];
  private fallbacks: string[] = [];
  private lastSfx: SfxId | null = null;
  private sfxCount: Record<string, number> = {};
  private suppressedSfx = 0;
  private maxBgmRetained = 0;

  private docBound = false;
  private gestureBound = false;

  constructor(options: AudioManagerOptions = {}) {
    this.baseUrl = options.baseUrl ?? './audio/';
    this.version = options.version ?? '';
    const canPlayType = options.canPlayType ?? defaultCanPlayType();
    this.format = options.format && options.format !== 'auto' ? options.format : detectAudioFormat(canPlayType);
    this.createContext = options.createContext ?? defaultCreateContext;
    this.fetchImpl = options.fetchImpl ?? defaultFetch;
    this.now = options.now ?? (() => Date.now());
    this.schedule = options.schedule ?? ((fn, ms) => setTimeout(fn, ms));
    this.cancelSchedule = options.cancelSchedule ?? ((h) => clearTimeout(h as ReturnType<typeof setTimeout>));
    this.crossfadeMs = Math.max(0, options.crossfadeMs ?? BGM_CROSSFADE_MS);
    this.cooldownMs = Math.max(0, options.cooldownMs ?? SFX_COOLDOWN_MS);
    this.maxSfxVoices = Math.max(1, options.maxSfxVoices ?? MAX_SFX_VOICES);
    this.bgmVolume = Math.max(0, options.bgmVolume ?? BGM_VOLUME);
    this.sfxVolume = Math.max(0, options.sfxVolume ?? SFX_VOLUME);
    this.enabled = options.enabled ?? true;
  }

  // ---------- lifecycle ----------
  bindDocument(doc: VisibilityDoc): void {
    if (this.docBound) return;
    this.docBound = true;
    doc.addEventListener('visibilitychange', () => this.setHidden(!!doc.hidden));
    this.setHidden(!!doc.hidden);
  }

  /** Unlock playback on the first user gesture (pointer/touch/key). Optional guard lets the game skip the title screen. */
  bindGesture(target: GestureTarget, allow?: () => boolean): void {
    if (this.gestureBound) return;
    this.gestureBound = true;
    const onGesture = () => {
      if (allow && !allow()) return;
      this.unlock();
    };
    target.addEventListener('pointerdown', onGesture, { passive: true });
    target.addEventListener('touchstart', onGesture, { passive: true });
    target.addEventListener('keydown', onGesture);
  }

  unlock(): void {
    if (this.unlocked) { this.resumeContext(); return; }
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.resumeContext();
    this.applyDesired();
  }

  setEnabled(enabled: boolean): void {
    const next = !!enabled;
    if (this.enabled === next) return;
    this.enabled = next;
    if (!next) {
      this.loadEpoch++;
      this.stopBgm();
      this.stopAllSfx();
    } else if (this.unlocked) {
      this.resumeContext();
      this.applyDesired();
    }
  }

  isEnabled(): boolean { return this.enabled; }
  isUnlocked(): boolean { return this.unlocked; }

  setHidden(hidden: boolean): void {
    const next = !!hidden;
    if (this.paused === next) return;
    this.paused = next;
    if (!this.ctx) return;
    try {
      if (next) {
        this.stopAllSfx();
        void Promise.resolve(this.ctx.suspend?.()).catch((e) => this.recordError('suspend', e));
      } else {
        this.resumeContext();
        this.applyDesired();
      }
    } catch (e) { this.recordError(next ? 'suspend' : 'resume', e); }
  }

  // ---------- BGM ----------
  setScene(scene: BgmScene | null): void {
    if (scene !== null && !isBgmScene(scene)) return;
    if (this.desiredScene === scene) {
      if (scene && this.enabled && this.unlocked && !this.paused) this.applyDesired();
      return;
    }
    this.desiredScene = scene;
    if (scene === null) { this.stopBgm(); return; }
    if (this.enabled && this.unlocked && !this.paused) this.applyDesired();
  }

  getScene(): BgmScene | null { return this.desiredScene; }

  private applyDesired(): void {
    if (!this.enabled || !this.unlocked || this.paused) return;
    const scene = this.desiredScene;
    if (!scene) return;
    if (this.current && this.current.scene === scene) return;
    if (this.loadingScene) return; // serialize: one in-flight BGM load at a time (current + loading <= 2)
    const failedAt = this.failedSceneAt.get(scene);
    if (failedAt !== undefined && this.now() - failedAt < FAIL_BACKOFF_MS) return;
    void this.loadAndStartBgm(scene);
  }

  private async loadAndStartBgm(scene: BgmScene): Promise<void> {
    const epoch = this.loadEpoch;
    this.loadingScene = scene;
    const stem = BGM_TRACK_BY_SCENE[scene];
    let loaded: { buffer: AudioBuffer; url: string } | null = null;
    let failure: unknown = null;
    try {
      loaded = await this.fetchDecode('bgm', stem);
    } catch (e) { failure = e; }

    if (this.loadingScene === scene) this.loadingScene = null;

    if (epoch !== this.loadEpoch) {
      // Disabled/replaced while loading — discard the decoded buffer and re-evaluate.
      if (this.enabled && this.unlocked && !this.paused) this.applyDesired();
      return;
    }
    if (!loaded || failure) {
      this.failedSceneAt.set(scene, this.now());
      if (failure) this.recordError(`bgm:${scene}`, failure);
      return;
    }
    if (!this.enabled || !this.unlocked || this.paused || this.desiredScene !== scene) {
      // Scene changed while loading — never retain an unwanted buffer.
      if (this.enabled && this.unlocked && !this.paused) this.applyDesired();
      return;
    }
    this.failedSceneAt.delete(scene);
    this.startBgmTransition(scene, stem, loaded.buffer, loaded.url);
  }

  private startBgmTransition(scene: BgmScene, stem: string, buffer: AudioBuffer, url: string): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    // Only current + next may exist. Drop any older fading voice before starting the next one.
    this.hardStopFading();

    const old = this.current;
    let voice: BgmVoice;
    try {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.playbackRate.value = BGM_PLAYBACK_RATE; // music speed is never tied to battle speed
      const gain = ctx.createGain();
      gain.gain.value = this.crossfadeMs > 0 ? 0 : this.bgmVolume;
      source.connect?.(gain);
      gain.connect?.(master);
      source.start(0);
      voice = { scene, stem, buffer, source, gain, url, stopped: false };
      source.onended = () => {
        if (this.current === voice) { this.current = null; this.bgmBuffers.delete(voice.stem); }
        this.finishBgmVoice(voice);
      };
    } catch (e) {
      this.recordError(`start:${scene}`, e);
      return;
    }

    this.current = voice;
    this.bgmBuffers.clear();
    this.bgmBuffers.set(stem, buffer);
    this.maxBgmRetained = Math.max(this.maxBgmRetained, this.retainedBgmCount());

    if (old && old !== voice) {
      if (this.crossfadeMs > 0) {
        this.fading.add(old);
        const now = ctx.currentTime || 0;
        const fadeSec = this.crossfadeMs / 1000;
        try {
          old.gain.gain.cancelScheduledValues?.(now);
          old.gain.gain.setValueAtTime?.(this.bgmVolume, now);
          old.gain.gain.linearRampToValueAtTime?.(0, now + fadeSec);
          voice.gain.gain.setValueAtTime?.(0, now);
          voice.gain.gain.linearRampToValueAtTime?.(this.bgmVolume, now + fadeSec);
        } catch { /* fall back to scheduled stop */ }
        const oldVoice = old;
        const handle = this.schedule(() => this.finishBgmVoice(oldVoice), this.crossfadeMs);
        this.fadeTimers.set(oldVoice, handle);
        try { old.source.stop?.(now + fadeSec); } catch { /* already stopped */ }
      } else {
        this.finishBgmVoice(old);
      }
    }
    this.maxBgmRetained = Math.max(this.maxBgmRetained, this.retainedBgmCount());
  }

  private finishBgmVoice(voice: BgmVoice): void {
    if (voice.stopped) {
      this.fading.delete(voice);
      return;
    }
    voice.stopped = true;
    this.fading.delete(voice);
    const handle = this.fadeTimers.get(voice);
    if (handle !== undefined) { this.cancelSchedule(handle); this.fadeTimers.delete(voice); }
    try {
      voice.source.onended = null;
      voice.source.stop?.();
      voice.source.disconnect?.();
      voice.gain.disconnect?.();
    } catch { /* ignore */ }
    if (this.current === voice) {
      this.current = null;
      this.bgmBuffers.delete(voice.stem);
    } else if (!this.current || this.current.stem !== voice.stem) {
      this.bgmBuffers.delete(voice.stem);
    }
  }

  private hardStopFading(): void {
    for (const voice of [...this.fading]) this.finishBgmVoice(voice);
  }

  private stopBgm(): void {
    this.hardStopFading();
    if (this.current) this.finishBgmVoice(this.current);
    this.current = null;
    this.bgmBuffers.clear();
  }

  private retainedBgmCount(): number {
    const buffers = new Set<AudioBuffer>();
    if (this.current) buffers.add(this.current.buffer);
    for (const v of this.fading) buffers.add(v.buffer);
    for (const b of this.bgmBuffers.values()) buffers.add(b);
    return buffers.size;
  }

  // ---------- SFX ----------
  playSfx(id: SfxId): void {
    if (!isSfxId(id)) return;
    if (!this.enabled || !this.unlocked || this.paused) return;
    const now = this.now();
    const last = this.sfxLastAt.get(id);
    if (last !== undefined && now - last < this.cooldownMs) { this.suppressedSfx++; return; }
    const failedAt = this.sfxFailedAt.get(id);
    if (failedAt !== undefined && now - failedAt < FAIL_BACKOFF_MS) return;
    this.sfxLastAt.set(id, now);
    this.lastSfx = id;
    this.sfxCount[id] = (this.sfxCount[id] ?? 0) + 1;

    const cached = this.sfxBuffers.get(id);
    if (cached) { this.startSfx(id, cached); return; }
    void this.getSfxBuffer(id).then((buf) => {
      if (!buf) return;
      if (!this.enabled || !this.unlocked || this.paused) return;
      this.startSfx(id, buf);
    });
  }

  private getSfxBuffer(id: SfxId): Promise<AudioBuffer | null> {
    const cached = this.sfxBuffers.get(id);
    if (cached) return Promise.resolve(cached);
    const inflight = this.sfxLoading.get(id);
    if (inflight) return inflight;
    const p = (async (): Promise<AudioBuffer | null> => {
      try {
        const stem = SFX_FILE_BY_ID[id];
        const loaded = await this.fetchDecode('sfx', stem);
        this.sfxBuffers.set(id, loaded.buffer);
        this.sfxFailedAt.delete(id);
        return loaded.buffer;
      } catch (e) {
        this.sfxFailedAt.set(id, this.now());
        this.recordError(`sfx:${id}`, e);
        return null;
      } finally {
        this.sfxLoading.delete(id);
      }
    })();
    this.sfxLoading.set(id, p);
    return p;
  }

  private startSfx(id: SfxId, buffer: AudioBuffer): void {
    if (this.sfxVoices.size >= this.maxSfxVoices) { this.suppressedSfx++; return; }
    const ctx = this.ctx;
    if (!ctx) return;
    try {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = false;
      source.playbackRate.value = BGM_PLAYBACK_RATE;
      const gain = ctx.createGain();
      gain.gain.value = this.sfxVolume;
      source.connect?.(gain);
      gain.connect?.(this.master ?? ctx.destination);
      const voice: SfxVoice = { id, source, gain };
      this.sfxVoices.add(voice);
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        this.sfxVoices.delete(voice);
        try { source.onended = null; source.disconnect?.(); gain.disconnect?.(); } catch { /* ignore */ }
      };
      source.onended = finish;
      source.start(0);
      const dur = typeof buffer.duration === 'number' && Number.isFinite(buffer.duration) ? buffer.duration : 0.5;
      const guardMs = Math.max(60, Math.ceil(dur * 1000) + 120);
      this.schedule(finish, guardMs);
    } catch (e) {
      this.recordError(`sfx-start:${id}`, e);
    }
  }

  stopAllSfx(): void {
    for (const voice of [...this.sfxVoices]) {
      try {
        voice.source.onended = null;
        voice.source.stop?.();
        voice.source.disconnect?.();
        voice.gain.disconnect?.();
      } catch { /* ignore */ }
    }
    this.sfxVoices.clear();
  }

  // ---------- loading ----------
  private async fetchDecode(kind: 'bgm' | 'sfx', stem: string): Promise<{ buffer: AudioBuffer; url: string }> {
    const formats: AudioFormat[] = this.format === 'ogg' ? ['ogg', 'mp3'] : ['mp3'];
    const failures: string[] = [];
    for (const fmt of formats) {
      const url = audioAssetUrl(kind, stem, fmt, this.baseUrl, this.version);
      try {
        this.requested.push(url);
        if (this.requested.length > 300) this.requested.splice(0, this.requested.length - 300);
        const res = await this.fetchImpl(url);
        if (!res || !res.ok) throw new Error(`HTTP ${res?.status ?? 'ERR'}`);
        const data = await res.arrayBuffer();
        const ctx = this.ctx;
        if (!ctx) throw new Error('audio context unavailable');
        const buffer = await ctx.decodeAudioData(data);
        if (!buffer) throw new Error('decode returned no buffer');
        if (failures.length) this.fallbacks.push(`${stem}:${failures.join('|')}->${fmt}`);
        return { buffer, url };
      } catch (e) {
        failures.push(`${fmt}:${errText(e)}`);
      }
    }
    throw new Error(failures.join('; ') || 'audio load failed');
  }

  private ensureContext(): AudioContextLike | null {
    if (this.ctx) return this.ctx;
    try {
      const ctx = this.createContext();
      if (!ctx) return null;
      this.ctx = ctx;
      const master = ctx.createGain();
      master.gain.value = 1;
      master.connect?.(ctx.destination);
      this.master = master;
      return ctx;
    } catch (e) {
      this.recordError('context', e);
      return null;
    }
  }

  private resumeContext(): void {
    const ctx = this.ctx;
    if (!ctx || this.paused) return;
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      try { void Promise.resolve(ctx.resume()).catch((e) => this.recordError('resume', e)); } catch (e) { this.recordError('resume', e); }
    }
  }

  private recordError(where: string, e: unknown): void {
    this.errors.push(`${where}:${errText(e)}`);
    if (this.errors.length > 50) this.errors.splice(0, this.errors.length - 50);
  }

  // ---------- diagnostics ----------
  state(): AudioDebugState {
    const current = this.current;
    return {
      enabled: this.enabled,
      unlocked: this.unlocked,
      paused: this.paused,
      format: this.format,
      desiredScene: this.desiredScene,
      currentScene: current?.scene ?? null,
      currentTrack: current?.stem ?? null,
      currentUrl: current?.url ?? null,
      playbackRate: current ? current.source.playbackRate.value : BGM_PLAYBACK_RATE,
      bgmPlaying: !!current && !current.stopped,
      bgmRetained: this.retainedBgmCount(),
      maxBgmRetained: this.maxBgmRetained,
      loadingScene: this.loadingScene,
      activeSfx: this.sfxVoices.size,
      lastSfx: this.lastSfx,
      suppressedSfx: this.suppressedSfx,
      sfxCount: { ...this.sfxCount },
      requested: [...this.requested],
      errors: [...this.errors],
      fallbacks: [...this.fallbacks],
    };
  }
}
