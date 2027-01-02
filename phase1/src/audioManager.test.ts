import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import {
  AudioManager, BGM_SCENES, BGM_TRACK_BY_SCENE, SFX_FILE_BY_ID, SFX_IDS, BGM_PLAYBACK_RATE,
  MAX_BGM_BUFFERS, MAX_SFX_VOICES, SFX_COOLDOWN_MS, detectAudioFormat, audioAssetPath, audioAssetUrl,
  isBgmScene, isSfxId,
  type AudioContextLike, type AudioParamLike, type BufferSourceLike, type GainNodeLike,
  type FetchResponseLike, type VisibilityDoc, type GestureTarget,
} from './audioManager';

// ---------- fake WebAudio / fetch / timers ----------
class FakeParam implements AudioParamLike {
  value = 1;
  ramps: Array<[number, number]> = [];
  setValueAtTime(v: number, t: number): void { this.value = v; this.ramps.push([v, t]); }
  linearRampToValueAtTime(v: number, t: number): void { this.ramps.push([v, t]); }
  cancelScheduledValues(): void { /* no-op */ }
}
class FakeGain implements GainNodeLike {
  gain = new FakeParam();
  connect(): unknown { return this; }
  disconnect(): void { /* no-op */ }
}
class FakeSource implements BufferSourceLike {
  buffer: AudioBuffer | null = null;
  loop = false;
  playbackRate = new FakeParam();
  onended: (() => void) | null = null;
  started = 0;
  stopCalls = 0;
  connected = 0;
  start(): void { this.started++; }
  stop(): void { this.stopCalls++; }
  connect(): unknown { this.connected++; return this; }
  disconnect(): void { /* no-op */ }
}
class FakeContext implements AudioContextLike {
  state = 'suspended';
  currentTime = 0;
  destination = {};
  sources: FakeSource[] = [];
  resumeCalls = 0;
  suspendCalls = 0;
  createGain(): GainNodeLike { return new FakeGain(); }
  createBufferSource(): BufferSourceLike { const s = new FakeSource(); this.sources.push(s); return s; }
  async decodeAudioData(data: ArrayBuffer): Promise<AudioBuffer> {
    const text = new TextDecoder().decode(data);
    const duration = text.includes('/bgm/') ? 65 : 0.4;
    return { duration, text } as unknown as AudioBuffer;
  }
  async resume(): Promise<void> { this.resumeCalls++; this.state = 'running'; }
  async suspend(): Promise<void> { this.suspendCalls++; this.state = 'suspended'; }
}

interface SetupOpts {
  format?: 'auto' | 'ogg' | 'mp3';
  version?: string;
  crossfadeMs?: number;
  cooldownMs?: number;
  maxSfxVoices?: number;
  canPlayType?: (mime: string) => string;
  failFetch?: (url: string) => boolean;
  noContext?: boolean;
}
function setup(opts: SetupOpts = {}) {
  let now = 1000;
  const ctx = new FakeContext();
  const fetchUrls: string[] = [];
  const fetchImpl = async (url: string): Promise<FetchResponseLike> => {
    fetchUrls.push(url);
    if (opts.failFetch && opts.failFetch(url)) {
      return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
    }
    const text = `audio:${url}`;
    return {
      ok: true, status: 200,
      arrayBuffer: async () => new TextEncoder().encode(text).buffer as ArrayBuffer,
    };
  };
  const timers: Array<{ id: number; fn: () => void; ms: number; done: boolean; cancelled: boolean }> = [];
  let nextId = 1;
  const schedule = (fn: () => void, ms: number) => {
    const t = { id: nextId++, fn, ms, done: false, cancelled: false };
    timers.push(t);
    return t.id;
  };
  const cancelSchedule = (h: unknown) => {
    const t = timers.find(x => x.id === h);
    if (t) t.cancelled = true;
  };
  const manager = new AudioManager({
    baseUrl: 'https://example.test/audio/',
    version: opts.version,
    format: opts.format ?? 'ogg',
    createContext: opts.noContext ? () => null : () => ctx as unknown as AudioContextLike,
    fetchImpl,
    canPlayType: opts.canPlayType,
    now: () => now,
    schedule,
    cancelSchedule,
    crossfadeMs: opts.crossfadeMs ?? 0,
    cooldownMs: opts.cooldownMs ?? SFX_COOLDOWN_MS,
    maxSfxVoices: opts.maxSfxVoices ?? MAX_SFX_VOICES,
    bgmVolume: 0.5,
    sfxVolume: 0.5,
  });
  return {
    manager, ctx, fetchUrls, timers,
    advance: (ms: number) => { now += ms; },
    runTimers: (maxMs = Number.POSITIVE_INFINITY) => {
      for (let pass = 0; pass < 6; pass++) {
        const due = timers.filter(t => !t.done && !t.cancelled && t.ms <= maxMs);
        if (!due.length) break;
        for (const t of due) { t.done = true; t.fn(); }
      }
    },
  };
}
async function flush(): Promise<void> {
  for (let i = 0; i < 12; i++) await Promise.resolve();
  await new Promise(resolve => setTimeout(resolve, 0));
  for (let i = 0; i < 6; i++) await Promise.resolve();
}

// ---------- pure mapping / format tests ----------
describe('Stage 9.5 AudioManager — approved mapping', () => {
  it('maps exactly the six BGM scenes to the approved v1 tracks', () => {
    expect([...BGM_SCENES]).toEqual(['title', 'village', 'field', 'battle', 'boss', 'cutscene']);
    expect(BGM_TRACK_BY_SCENE).toEqual({
      title: '01_title_dawn_lighthouse',
      village: '02_dawn_meadow_village',
      field: '03_field_exploration',
      battle: '04_battle_normal',
      boss: '05_battle_boss',
      cutscene: '06_story_cutscene',
    });
    expect(Object.keys(BGM_TRACK_BY_SCENE)).toHaveLength(6);
  });

  it('maps exactly 17 SFX: v1 12 + P1 3 + split guard/evade 2 (no merged guard_evade)', () => {
    expect(SFX_IDS).toHaveLength(17);
    expect(SFX_FILE_BY_ID).toEqual({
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
    });
    expect(SFX_IDS).not.toContain('guard_evade');
    expect(isSfxId('guard_block')).toBe(true);
    expect(isSfxId('bogus')).toBe(false);
    expect(isBgmScene('cutscene')).toBe(true);
    expect(isBgmScene('menu')).toBe(false);
  });

  it('prefers OGG (Opus) and falls back to MP3 when unsupported or throwing', () => {
    expect(detectAudioFormat(() => 'probably')).toBe('ogg');
    expect(detectAudioFormat(() => 'maybe')).toBe('ogg');
    expect(detectAudioFormat(() => '')).toBe('mp3');
    expect(detectAudioFormat(() => 'no')).toBe('mp3');
    expect(detectAudioFormat(() => { throw new Error('nope'); })).toBe('mp3');
    expect(audioAssetPath('bgm', '01_title_dawn_lighthouse', 'ogg')).toBe('bgm/01_title_dawn_lighthouse.ogg');
    expect(audioAssetPath('sfx', 'sfx_sword_slash', 'mp3')).toBe('sfx/sfx_sword_slash.mp3');
    expect(audioAssetUrl('bgm', '06_story_cutscene', 'ogg', 'https://x.test/audio'))
      .toBe('https://x.test/audio/bgm/06_story_cutscene.ogg');
    // Stage 16: build id version query for cache busting (empty version keeps the plain URL)
    expect(audioAssetUrl('bgm', '06_story_cutscene', 'ogg', 'https://x.test/audio', 'abc123'))
      .toBe('https://x.test/audio/bgm/06_story_cutscene.ogg?v=abc123');
    expect(audioAssetUrl('sfx', 'sfx_sword_slash', 'mp3', 'https://x.test/audio/', 'b_2'))
      .toBe('https://x.test/audio/sfx/sfx_sword_slash.mp3?v=b_2');
  });

  it('appends the build version query to BGM and SFX URLs (including the MP3 fallback)', async () => {
    const t = setup({ version: 'build42' });
    t.manager.setScene('title'); t.manager.unlock(); await flush();
    expect(t.fetchUrls).toEqual(['https://example.test/audio/bgm/01_title_dawn_lighthouse.ogg?v=build42']);
    expect(t.manager.state().currentUrl).toBe('https://example.test/audio/bgm/01_title_dawn_lighthouse.ogg?v=build42');
    t.manager.playSfx('ui_tap'); await flush();
    expect(t.fetchUrls).toContain('https://example.test/audio/sfx/sfx_ui_tap.ogg?v=build42');

    const fb = setup({ version: 'build42', failFetch: url => url.includes('.ogg') });
    fb.manager.setScene('cutscene'); fb.manager.unlock(); await flush();
    expect(fb.fetchUrls).toEqual([
      'https://example.test/audio/bgm/06_story_cutscene.ogg?v=build42',
      'https://example.test/audio/bgm/06_story_cutscene.mp3?v=build42',
    ]);
    expect(fb.manager.state().currentUrl).toBe('https://example.test/audio/bgm/06_story_cutscene.mp3?v=build42');
  });

  it('auto format selects MP3 URLs when the browser reports no OGG support', async () => {
    const t = setup({ format: 'auto', canPlayType: () => '' });
    expect(t.manager.format).toBe('mp3');
    t.manager.setScene('title'); t.manager.unlock(); await flush();
    expect(t.fetchUrls).toEqual(['https://example.test/audio/bgm/01_title_dawn_lighthouse.mp3']);
    expect(t.manager.state().currentUrl).toMatch(/\.mp3$/);
  });

  it('never references WAV or demo HTML paths', () => {
    const paths = [
      ...Object.values(BGM_TRACK_BY_SCENE).map(s => audioAssetPath('bgm', s, 'ogg')),
      ...Object.values(BGM_TRACK_BY_SCENE).map(s => audioAssetPath('bgm', s, 'mp3')),
      ...Object.values(SFX_FILE_BY_ID).map(s => audioAssetPath('sfx', s, 'ogg')),
      ...Object.values(SFX_FILE_BY_ID).map(s => audioAssetPath('sfx', s, 'mp3')),
    ];
    expect(paths).toHaveLength(46);
    expect(paths.some(p => /\.wav$|\.html$/i.test(p))).toBe(false);
  });
});

// ---------- BGM playback / memory / speed ----------
describe('Stage 9.5 AudioManager — BGM lifecycle', () => {
  it('does not load before unlock, then loads the mapped OGG loop at playbackRate 1.0 on first gesture', async () => {
    const t = setup();
    t.manager.setScene('title');
    await flush();
    expect(t.fetchUrls).toHaveLength(0);
    expect(t.ctx.sources).toHaveLength(0);

    t.manager.unlock();
    await flush();
    expect(t.ctx.state).toBe('running');
    expect(t.fetchUrls).toEqual(['https://example.test/audio/bgm/01_title_dawn_lighthouse.ogg']);
    expect(t.ctx.sources).toHaveLength(1);
    expect(t.ctx.sources[0].loop).toBe(true);
    expect(t.ctx.sources[0].playbackRate.value).toBe(1);
    expect(t.ctx.sources[0].started).toBe(1);
    const st = t.manager.state();
    expect(st.currentScene).toBe('title');
    expect(st.currentTrack).toBe('01_title_dawn_lighthouse');
    expect(st.playbackRate).toBe(1);
    expect(st.bgmPlaying).toBe(true);
    expect(st.bgmRetained).toBe(1);
    expect(st.maxBgmRetained).toBeLessThanOrEqual(MAX_BGM_BUFFERS);
  });

  it('maps each scene to its track and never restarts/reloads the same scene', async () => {
    const t = setup();
    t.manager.unlock();
    const scenes: Array<[Parameters<AudioManager['setScene']>[0], string]> = [
      ['village', '02_dawn_meadow_village'],
      ['field', '03_field_exploration'],
      ['battle', '04_battle_normal'],
      ['boss', '05_battle_boss'],
      ['cutscene', '06_story_cutscene'],
    ];
    for (const [scene, track] of scenes) {
      t.manager.setScene(scene);
      await flush();
      expect(t.manager.state().currentTrack).toBe(track);
      expect(t.manager.state().currentUrl).toBe(`https://example.test/audio/bgm/${track}.ogg`);
      // repeated same-scene calls (as the game loop does every frame) are a no-op
      const before = t.ctx.sources.length;
      for (let i = 0; i < 5; i++) t.manager.setScene(scene);
      await flush();
      expect(t.ctx.sources.length).toBe(before);
      expect(t.manager.state().playbackRate).toBe(1);
    }
    expect(t.ctx.sources.every(s => s.playbackRate.value === BGM_PLAYBACK_RATE)).toBe(true);
    expect(t.manager.state().maxBgmRetained).toBeLessThanOrEqual(2);
  });

  it('keeps at most current + next BGM decoded during a crossfade and releases the old track', async () => {
    const t = setup({ crossfadeMs: 800 });
    t.manager.unlock();
    t.manager.setScene('title'); await flush();
    expect(t.manager.state().bgmRetained).toBe(1);

    t.manager.setScene('cutscene'); await flush();
    expect(t.manager.state().currentScene).toBe('cutscene');
    expect(t.manager.state().bgmRetained).toBe(2); // old fading + new current
    expect(t.manager.state().maxBgmRetained).toBe(2);

    t.runTimers(800); // crossfade ends → old voice released
    expect(t.manager.state().bgmRetained).toBe(1);

    t.manager.setScene('battle'); await flush();
    expect(t.manager.state().bgmRetained).toBe(2);
    expect(t.manager.state().maxBgmRetained).toBeLessThanOrEqual(MAX_BGM_BUFFERS);
    t.runTimers(800);
    expect(t.manager.state().bgmRetained).toBe(1);
    expect(t.manager.state().maxBgmRetained).toBe(2);
  });

  it('serializes rapid scene changes: only the latest scene starts and retained buffers never exceed 2', async () => {
    const t = setup({ crossfadeMs: 800 });
    t.manager.unlock();
    t.manager.setScene('title'); await flush();
    t.runTimers(800);

    t.manager.setScene('field');
    t.manager.setScene('battle');
    t.manager.setScene('boss');
    await flush();
    expect(t.manager.state().currentScene).toBe('boss');
    expect(t.manager.state().currentTrack).toBe('05_battle_boss');
    expect(t.ctx.sources).toHaveLength(2); // title + boss only (field discarded, battle skipped)
    expect(t.manager.state().maxBgmRetained).toBeLessThanOrEqual(2);
    expect(t.manager.state().playbackRate).toBe(1);
  });

  it('pause on hidden: suspends context, stops SFX, resumes the same scene without duplicating the voice', async () => {
    const t = setup();
    t.manager.unlock();
    t.manager.setScene('battle'); await flush();
    expect(t.ctx.sources).toHaveLength(1);

    t.manager.setHidden(true);
    expect(t.ctx.state).toBe('suspended');
    expect(t.ctx.suspendCalls).toBe(1);
    t.manager.playSfx('sword_slash'); await flush();
    expect(t.ctx.sources).toHaveLength(1); // hidden → no SFX created

    t.manager.setHidden(false);
    await flush();
    expect(t.ctx.state).toBe('running');
    expect(t.ctx.sources).toHaveLength(1); // same scene resumed, not recreated
    expect(t.manager.state().currentScene).toBe('battle');

    // scene changed while hidden is applied on return
    t.manager.setHidden(true);
    t.manager.setScene('cutscene'); await flush();
    expect(t.manager.state().currentScene).toBe('battle'); // not started while hidden
    t.manager.setHidden(false); await flush();
    expect(t.manager.state().currentScene).toBe('cutscene');
    expect(t.manager.state().bgmRetained).toBe(1);
  });

  it('save.sound OFF/ON: OFF silences and stops playback, ON resumes the current desired scene', async () => {
    const t = setup();
    t.manager.unlock();
    t.manager.setScene('village'); await flush();
    expect(t.ctx.sources).toHaveLength(1);

    t.manager.setEnabled(false);
    expect(t.manager.state().enabled).toBe(false);
    expect(t.manager.state().currentScene).toBeNull();
    expect(t.manager.state().bgmRetained).toBe(0);
    expect(t.ctx.sources[0].stopCalls).toBeGreaterThanOrEqual(1);

    t.manager.setScene('battle'); await flush();
    expect(t.fetchUrls.some(u => u.includes('04_battle_normal'))).toBe(false);
    t.manager.playSfx('heal'); await flush();
    expect(t.ctx.sources).toHaveLength(1);

    t.manager.setEnabled(true); await flush();
    expect(t.manager.state().currentScene).toBe('battle');
    expect(t.manager.state().currentTrack).toBe('04_battle_normal');
    expect(t.ctx.sources).toHaveLength(2);
    expect(t.manager.state().playbackRate).toBe(1);
  });

  it('bindDocument / bindGesture unlock and visibility listeners work', async () => {
    const t = setup();
    const docListeners: Array<[string, () => void]> = [];
    const winListeners: Array<[string, () => void]> = [];
    const doc: VisibilityDoc = { hidden: false, addEventListener: (type, fn) => { docListeners.push([type, fn]); } };
    const win: GestureTarget = { addEventListener: (type, fn) => { winListeners.push([type, fn]); } };
    t.manager.bindDocument(doc);
    t.manager.bindGesture(win, () => true);
    t.manager.setScene('title');
    const down = winListeners.find(([type]) => type === 'pointerdown')?.[1];
    expect(down).toBeTypeOf('function');
    down!();
    await flush();
    expect(t.manager.state().currentScene).toBe('title');
    expect(t.ctx.state).toBe('running');

    doc.hidden = true;
    docListeners.find(([type]) => type === 'visibilitychange')?.[1]();
    expect(t.ctx.state).toBe('suspended');
    doc.hidden = false;
    docListeners.find(([type]) => type === 'visibilitychange')?.[1]();
    await flush();
    expect(t.ctx.state).toBe('running');
    expect(t.ctx.sources).toHaveLength(1);
  });
});

// ---------- SFX tests ----------
describe('Stage 9.5 AudioManager — SFX cooldown / voices / cache', () => {
  it('plays mapped SFX once, caches the decoded buffer, and suppresses rapid repeats within cooldown', async () => {
    const t = setup();
    t.manager.unlock();
    t.manager.playSfx('sword_slash'); await flush();
    expect(t.fetchUrls).toEqual(['https://example.test/audio/sfx/sfx_sword_slash.ogg']);
    expect(t.ctx.sources).toHaveLength(1);
    expect(t.ctx.sources[0].loop).toBe(false);
    expect(t.ctx.sources[0].playbackRate.value).toBe(1);
    expect(t.ctx.sources[0].started).toBe(1);
    expect(t.manager.state().lastSfx).toBe('sword_slash');
    expect(t.manager.state().activeSfx).toBe(1);

    // Same SFX immediately (e.g. AoE hitting 4 foes) → suppressed, no extra voice/request.
    t.manager.playSfx('sword_slash'); t.manager.playSfx('sword_slash'); await flush();
    expect(t.ctx.sources).toHaveLength(1);
    expect(t.manager.state().sfxCount.sword_slash).toBe(1);
    expect(t.manager.state().suppressedSfx).toBe(2);

    t.advance(SFX_COOLDOWN_MS - 1);
    t.manager.playSfx('sword_slash'); await flush();
    expect(t.ctx.sources).toHaveLength(1);
    t.advance(1);
    t.manager.playSfx('sword_slash'); await flush();
    expect(t.ctx.sources).toHaveLength(2);
    expect(t.fetchUrls).toHaveLength(1); // cached decode reused
    expect(t.manager.state().sfxCount.sword_slash).toBe(2);
  });

  it('caps concurrent SFX voices and releases slots when voices end', async () => {
    const t = setup({ maxSfxVoices: 3, cooldownMs: 0 });
    t.manager.unlock();
    for (const id of ['sword_slash', 'critical_hit', 'player_hurt', 'heal', 'ui_tap'] as const) {
      t.manager.playSfx(id); await flush();
    }
    expect(t.manager.state().activeSfx).toBe(3);
    expect(t.ctx.sources).toHaveLength(3);
    expect(t.manager.state().suppressedSfx).toBeGreaterThanOrEqual(2);

    // voice guard timers fire → slots freed
    t.runTimers(2000);
    expect(t.manager.state().activeSfx).toBe(0);
    t.manager.playSfx('heal'); await flush();
    expect(t.manager.state().activeSfx).toBe(1);
    expect(t.ctx.sources).toHaveLength(4);
  });

  it('ignores SFX when disabled or before unlock; no game-facing throw', async () => {
    const t = setup();
    t.manager.playSfx('heal');
    await flush();
    expect(t.ctx.sources).toHaveLength(0);
    t.manager.unlock();
    t.manager.setEnabled(false);
    t.manager.playSfx('heal'); await flush();
    expect(t.ctx.sources).toHaveLength(0);
    expect(t.manager.state().lastSfx).toBeNull();
  });
});

// ---------- failure fallbacks ----------
describe('Stage 9.5 AudioManager — silent failure and format fallback', () => {
  it('404/decode failure never throws; game continues and retries after backoff', async () => {
    let fail = true;
    const t = setup({ failFetch: () => fail });
    t.manager.unlock();
    t.manager.setScene('cutscene'); await flush();
    expect(t.ctx.sources).toHaveLength(0);
    expect(t.manager.state().currentScene).toBeNull();
    expect(t.manager.state().errors.length).toBeGreaterThan(0);
    expect(t.manager.state().desiredScene).toBe('cutscene');

    t.manager.playSfx('heal'); await flush();
    expect(t.ctx.sources).toHaveLength(0);

    fail = false;
    t.advance(6000); // past failure backoff
    t.manager.setScene('cutscene'); await flush();
    expect(t.manager.state().currentScene).toBe('cutscene');
    expect(t.manager.state().currentTrack).toBe('06_story_cutscene');
  });

  it('falls back to MP3 when the OGG file fails to load/decode', async () => {
    const t = setup({ failFetch: url => url.endsWith('.ogg') });
    t.manager.unlock();
    t.manager.setScene('cutscene'); await flush();
    expect(t.fetchUrls).toEqual([
      'https://example.test/audio/bgm/06_story_cutscene.ogg',
      'https://example.test/audio/bgm/06_story_cutscene.mp3',
    ]);
    expect(t.manager.state().currentScene).toBe('cutscene');
    expect(t.manager.state().currentUrl).toMatch(/06_story_cutscene\.mp3$/);
    expect(t.manager.state().fallbacks.length).toBe(1);
    expect(t.ctx.sources).toHaveLength(1);
  });

  it('stays silent without crashing when AudioContext is unavailable', async () => {
    const t = setup({ noContext: true });
    expect(() => t.manager.unlock()).not.toThrow();
    t.manager.setScene('title');
    await flush();
    expect(() => t.manager.playSfx('ui_tap')).not.toThrow();
    await flush();
    expect(t.manager.state().currentScene).toBeNull();
    expect(t.manager.state().bgmPlaying).toBe(false);
  });
});

// ---------- shipped asset / integration guards ----------
describe('Stage 9.5 shipped audio assets and main.ts wiring', () => {
  const audioDir = new URL('../public/audio/', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('manifest.json', audioDir), 'utf8')) as {
    formatPreference: string[];
    bgm: Array<{ id: string; scene: string; files: Record<'ogg' | 'mp3', { path: string; bytes: number; sha256: string }> }>;
    sfx: Array<{ id: string; stem: string; files: Record<'ogg' | 'mp3', { path: string; bytes: number; sha256: string }> }>;
  };

  it('ships 6 BGM + 17 SFX in OGG and MP3 (46 files) with matching manifest hashes', () => {
    expect(manifest.formatPreference).toEqual(['ogg', 'mp3']);
    expect(manifest.bgm.map(b => b.id).sort()).toEqual(Object.values(BGM_TRACK_BY_SCENE).sort());
    expect(manifest.sfx.map(s => s.id).sort()).toEqual([...SFX_IDS].sort());
    expect(manifest.bgm.map(b => b.scene).sort()).toEqual([...BGM_SCENES].sort());
    let count = 0;
    for (const entry of [...manifest.bgm, ...manifest.sfx]) {
      for (const fmt of ['ogg', 'mp3'] as const) {
        const f = entry.files[fmt];
        const bytes = readFileSync(new URL(f.path, audioDir));
        count++;
        expect(bytes.length).toBe(f.bytes);
        expect(createHash('sha256').update(bytes).digest('hex')).toBe(f.sha256);
        if (fmt === 'ogg') expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('OggS');
        if (fmt === 'mp3' && f.bytes > 3) {
          const head = String.fromCharCode(...bytes.slice(0, 3));
          expect(head === 'ID3' || (bytes[0] === 0xff)).toBe(true);
        }
      }
    }
    expect(count).toBe(46);
  });

  it('excludes WAV masters, demo HTML, and merged guard_evade from public/audio', () => {
    const bgmFiles = readdirSync(new URL('bgm/', audioDir));
    const sfxFiles = readdirSync(new URL('sfx/', audioDir));
    const rootFiles = readdirSync(audioDir);
    expect(bgmFiles).toHaveLength(12);
    expect(sfxFiles).toHaveLength(34);
    expect(rootFiles.sort()).toEqual(['bgm', 'manifest.json', 'sfx']);
    const all = [...bgmFiles, ...sfxFiles];
    expect(all.some(n => /\.(wav|html?)$/i.test(n))).toBe(false);
    expect(all.some(n => n.includes('guard_evade'))).toBe(false);
    expect(all.filter(n => n.endsWith('.ogg')).length).toBe(23);
    expect(all.filter(n => n.endsWith('.mp3')).length).toBe(23);
  });

  it('main.ts has no SoundFx synth/BGM timer left and wires every approved SFX id', () => {
    const main = readFileSync(new URL('./main.ts', import.meta.url), 'utf8');
    expect(main).not.toContain('class SoundFx');
    expect(main).not.toContain('startBgm');
    expect(main).not.toMatch(/\bsfx\./);
    expect(main).toContain('new AudioManager(');
    expect(main).toContain('audio.setEnabled(this.save.sound)');
    expect(main).toContain('audio.bindDocument(document');
    expect(main).toContain('updateAudioScene(): void { audio.setScene(this.desiredBgmScene()); }');
    for (const id of SFX_IDS) {
      // Every approved SFX id is referenced by the game (directly or via heroAttackSfx).
      if (id === 'sword_slash') expect(main).toContain("'sword_slash'");
      else if (id === 'bow_attack') expect(main).toContain("'bow_attack'");
      else if (id === 'magic_attack') expect(main).toContain("'magic_attack'");
      else expect(main).toContain(`'${id}'`);
    }
    // Battle speed changes must not touch music speed.
    const pacingStart = main.indexOf('applyBattlePacing(): void');
    const pacingEnd = main.indexOf('syncBattleSpeedHud(): void');
    expect(pacingStart).toBeGreaterThan(0);
    expect(main.slice(pacingStart, pacingEnd)).not.toContain('playbackRate');
  });
});
