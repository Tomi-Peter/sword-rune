// Phase 5: online expansion core.
// Protocol + authoritative-server logic shared by:
//  - LocalAuthoritativeServer: in-browser simulation used until a real server is deployed.
//    It enforces the same rules (validation, server-side battle/reward resolution) so the
//    client never decides rewards itself.
//  - server/ (Node.js): the same command/event protocol over REST + WebSocket.
// The client talks only through NetworkAdapter, so swapping local sim -> real server
// is a configuration change (server URL), not a rewrite.
import { makeRng, calcDamage, atbAdvance, gainExp, heroStats , adjustedExp } from './domain';

export const PROTOCOL_VERSION = 1;

export interface CharacterSnapshot {
  level: number; exp: number; gold: number; essence: number;
  classId: string; x: number; y: number; saveVersion: number;
  [key: string]: unknown;
}
export interface PublicPlayer {
  accountId: string; name: string; level: number; classId: string;
  x: number; y: number; online: boolean; isBot: boolean; sprite: string;
}
export interface FriendInfo extends PublicPlayer { friendCode: string; }
export interface PartyInfo {
  partyId: string; code: string; leaderId: string;
  members: PublicPlayer[]; createdAt: number;
}
export interface CoopEvent { t: number; text: string; }
export interface CoopResult {
  sessionId: string; victory: boolean; wavesCleared: number;
  events: CoopEvent[];
  rewards: Record<string, { gold: number; exp: number; essence: number }>;
  character: CharacterSnapshot; // authoritative post-battle character for the requester
}
export interface ServerSnapshot {
  serverTime: number; tick: number;
  me: PublicPlayer | null;
  party: PartyInfo | null;
  friends: FriendInfo[];
  worldPlayers: PublicPlayer[];
  characterVersion: number;
}

export type Command =
  | { type: 'register'; name: string; password: string }
  | { type: 'login'; name: string; password: string }
  | { type: 'guest'; name: string }
  | { type: 'logout' }
  | { type: 'saveCharacter'; character: CharacterSnapshot }
  | { type: 'loadCharacter' }
  | { type: 'addFriend'; friendCode: string }
  | { type: 'createParty' }
  | { type: 'joinParty'; code: string }
  | { type: 'inviteToParty'; accountId: string }
  | { type: 'leaveParty' }
  | { type: 'move'; x: number; y: number }
  | { type: 'startCoopDungeon' }
  | { type: 'snapshot' };

export interface CommandResult {
  ok: boolean; error?: string;
  accountId?: string; name?: string; friendCode?: string; token?: string;
  character?: CharacterSnapshot | null; characterVersion?: number;
  party?: PartyInfo | null; snapshot?: ServerSnapshot; coop?: CoopResult;
  message?: string;
}

export interface NetworkAdapter {
  readonly kind: 'local-sim' | 'websocket' | 'supabase';
  send(cmd: Command): Promise<CommandResult>;
}

// ---------- authority: character validation (anti-cheat bounds) ----------
const CLASSES = ['swordsman', 'mage', 'guardian', 'archer'];
export function validateCharacter(raw: unknown): { ok: boolean; error?: string; character?: CharacterSnapshot } {
  if (!raw || typeof raw !== 'object') return { ok: false, error: '캐릭터 데이터가 없습니다' };
  const c = raw as Record<string, unknown>;
  const num = (k: string) => (typeof c[k] === 'number' && Number.isFinite(c[k] as number) ? (c[k] as number) : NaN);
  const level = num('level'), exp = num('exp'), gold = num('gold'), essence = num('essence');
  if (!Number.isInteger(level) || level < 1 || level > 200) return { ok: false, error: '레벨 값이 올바르지 않습니다' };
  if (!(exp >= 0 && exp < 100_000_000)) return { ok: false, error: '경험치 값이 올바르지 않습니다' };
  if (!(gold >= 0 && gold <= 1_000_000_000_000)) return { ok: false, error: '골드 값이 올바르지 않습니다' };
  if (!(essence >= 0 && essence <= 100_000_000)) return { ok: false, error: '정수 값이 올바르지 않습니다' };
  if (!CLASSES.includes(String(c.classId))) return { ok: false, error: '직업 값이 올바르지 않습니다' };
  const x = Math.min(1560, Math.max(0, num('x') || 430));
  const y = Math.min(16380, Math.max(0, num('y') || 1010));
  return {
    ok: true,
    character: {
      ...c, level, exp, gold: Math.floor(gold), essence: Math.floor(essence),
      classId: String(c.classId), x, y, saveVersion: Number(c.saveVersion ?? c.v ?? 5),
    } as CharacterSnapshot,
  };
}

// ---------- authority: co-op dungeon battle resolution (server decides) ----------
export interface Combatant { accountId: string; name: string; level: number; classId: string; }
const COOP_WAVES = [
  { name: '심연 해골기사 무리', hp: 340, atk: 28, def: 10, spd: 58, gold: 90, exp: 70, essence: 4, level: 14 },
  { name: '정예 룬 고블린', hp: 500, atk: 36, def: 14, spd: 66, gold: 140, exp: 110, essence: 6, level: 15 },
  { name: '심연의 룬 군주', hp: 900, atk: 46, def: 18, spd: 62, gold: 320, exp: 260, essence: 14, level: 18 },
];
export function resolveCoopDungeon(seed: number, party: Combatant[]): Omit<CoopResult, 'character' | 'sessionId'> {
  const rng = makeRng(seed);
  const events: CoopEvent[] = [];
  const members = party.map(p => {
    const s = heroStats(p.level);
    const mult = p.classId === 'guardian' ? 1.35 : p.classId === 'mage' ? 0.85 : 1;
    return { ...p, hp: Math.round(s.maxHp * mult), maxHp: Math.round(s.maxHp * mult),
      atk: s.atk, def: s.def, spd: s.spd, gauge: 0, critRate: s.critRate, critDmg: s.critDmg };
  });
  const rewards: CoopResult['rewards'] = {};
  for (const m of members) rewards[m.accountId] = { gold: 0, exp: 0, essence: 0 };
  let t = 0, wavesCleared = 0;
  for (let w = 0; w < COOP_WAVES.length; w++) {
    const wave = COOP_WAVES[w];
    const scale = 1 + Math.max(0, members.length - 1) * 0.55; // party-size scaling, server-side
    let foeHp = Math.round(wave.hp * scale);
    let foeGauge = 0;
    for (const m of members) m.gauge = 0;
    events.push({ t, text: `${w + 1}웨이브 — ${wave.name} 등장! (체력 ${foeHp})` });
    let guard = 0;
    while (foeHp > 0 && members.some(m => m.hp > 0) && guard++ < 4000) {
      t += 0.1;
      for (const m of members) if (m.hp > 0) m.gauge = atbAdvance(m.gauge, m.spd, 0.1);
      foeGauge = atbAdvance(foeGauge, wave.spd, 0.1);
      for (const m of members) {
        if (m.hp <= 0 || m.gauge < 100 || foeHp <= 0) continue;
        m.gauge = 0;
        const skill = rng() < 0.3;
        const hit = calcDamage(m.atk, wave.def, skill ? 1.9 : 1, m.critRate, m.critDmg, rng);
        foeHp -= hit.damage;
        events.push({ t, text: `${m.name}의 ${skill ? '룬 스킬' : '공격'}! ${wave.name}에게 ${hit.damage} 피해${hit.crit ? ' (치명타!)' : ''}` });
      }
      if (foeHp > 0 && foeGauge >= 100) {
        foeGauge = 0;
        const alive = members.filter(m => m.hp > 0);
        const target = alive[Math.floor(rng() * alive.length)];
        const hit = calcDamage(wave.atk, target.def, 1, 0.08, 1.6, rng);
        target.hp -= hit.damage;
        events.push({ t, text: `${wave.name}의 반격! ${target.name}에게 ${hit.damage} 피해` });
        if (target.hp <= 0) events.push({ t, text: `${target.name}이(가) 쓰러졌다…` });
      }
    }
    if (foeHp > 0) {
      events.push({ t, text: '파티가 전멸했다. 던전에서 후퇴한다.' });
      return { victory: false, wavesCleared, events, rewards };
    }
    wavesCleared++;
    events.push({ t, text: `${wave.name} 격파!` });
    for (const m of members) {
      if (m.hp <= 0) m.hp = Math.round(m.maxHp * 0.4); // revive between waves
      else m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * 0.35));
      rewards[m.accountId].gold += wave.gold;
      rewards[m.accountId].exp += adjustedExp(wave.exp, m.level, wave.level); // GP-007 same penalty as solo
      rewards[m.accountId].essence += wave.essence;
    }
  }
  events.push({ t, text: '협동 던전 클리어! 보상은 서버에서 정산됐다.' });
  return { victory: true, wavesCleared, events, rewards };
}

// ---------- local authoritative server simulation ----------
interface AccountRec {
  accountId: string; name: string; passHash: string; friendCode: string;
  character: CharacterSnapshot | null; characterVersion: number;
  friends: string[]; isBot: boolean; sprite: string;
  x: number; y: number; homeX: number; homeY: number; phase: number;
}
interface PartyRec { partyId: string; code: string; leaderId: string; memberIds: string[]; createdAt: number; }
interface DbShape { accounts: Record<string, AccountRec>; parties: Record<string, PartyRec>; seq: number; }

export interface KvStore { get(key: string): string | null; set(key: string, value: string): void; }
export const memoryStore = (): KvStore => {
  const m = new Map<string, string>();
  return { get: k => m.get(k) ?? null, set: (k, v) => { m.set(k, v); } };
};
export const browserStore = (): KvStore => ({
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
});

// Simulation-only hash. The real server (server/) uses scrypt + HMAC tokens.
function simHash(s: string): string {
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    h1 = Math.imul(h1 ^ s.charCodeAt(i), 0x01000193);
    h2 = Math.imul(h2 + s.charCodeAt(i), 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(36)}.${(h2 >>> 0).toString(36)}`;
}
const BOTS: Array<[string, string, number, string, number, number]> = [
  // name, classId, level, sprite, homeX, homeY — simulated online players (not real users)
  ['새벽지기', 'guardian', 8, 'hero-guardian', 560, 980],
  ['룬탐험가', 'mage', 7, 'hero-mage', 700, 1120],
  ['바람궁수', 'archer', 9, 'hero-archer', 380, 1180],
];

export class LocalAuthoritativeServer {
  private db: DbShape;
  private sessionAccountId: string | null = null;
  private tickCount = 0;
  constructor(private store: KvStore, private now: () => number = Date.now) {
    const raw = store.get('sword-rune-online-sim-db');
    this.db = raw ? JSON.parse(raw) as DbShape : { accounts: {}, parties: {}, seq: 0 };
    this.seedBots();
    const session = store.get('sword-rune-online-sim-session');
    if (session && this.db.accounts[session]) this.sessionAccountId = session;
  }
  private persist(): void { this.store.set('sword-rune-online-sim-db', JSON.stringify(this.db)); }
  private seedBots(): void {
    for (const [name, classId, level, sprite, hx, hy] of BOTS) {
      const id = `bot-${name}`;
      if (this.db.accounts[id]) continue;
      this.db.accounts[id] = {
        accountId: id, name, passHash: '', friendCode: this.makeCode(name),
        character: { level, exp: 0, gold: 500, essence: 20, classId, x: hx, y: hy, saveVersion: 5 },
        characterVersion: 1, friends: [], isBot: true, sprite, x: hx, y: hy, homeX: hx, homeY: hy,
        phase: Math.random() * Math.PI * 2,
      };
    }
    this.persist();
  }
  private makeCode(seed: string): string {
    let h = 0; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193);
    return `SR-${(Math.abs(h) % 90000 + 10000)}`;
  }
  private pub(a: AccountRec): PublicPlayer {
    return {
      accountId: a.accountId, name: a.name, level: a.character?.level ?? 1,
      classId: a.character?.classId ?? 'swordsman', x: Math.round(a.x), y: Math.round(a.y),
      online: true, isBot: a.isBot, sprite: a.sprite,
    };
  }
  private partyOf(accountId: string): PartyRec | null {
    return Object.values(this.db.parties).find(p => p.memberIds.includes(accountId)) ?? null;
  }
  private partyInfo(p: PartyRec): PartyInfo {
    return {
      partyId: p.partyId, code: p.code, leaderId: p.leaderId, createdAt: p.createdAt,
      members: p.memberIds.map(id => this.pub(this.db.accounts[id])).filter(Boolean),
    };
  }
  private snapshot(): ServerSnapshot {
    const me = this.sessionAccountId ? this.db.accounts[this.sessionAccountId] : null;
    const party = me ? this.partyOf(me.accountId) : null;
    return {
      serverTime: this.now(), tick: this.tickCount,
      me: me ? this.pub(me) : null,
      party: party ? this.partyInfo(party) : null,
      friends: me ? me.friends.map(id => {
        const f = this.db.accounts[id];
        return f ? { ...this.pub(f), friendCode: f.friendCode } : null;
      }).filter((f): f is FriendInfo => !!f) : [],
      worldPlayers: Object.values(this.db.accounts)
        .filter(a => a.isBot && a.accountId !== this.sessionAccountId)
        .map(a => this.pub(a)),
      characterVersion: me?.characterVersion ?? 0,
    };
  }
  /** r102: simulated bots (새벽지기 등) are fixed at home and never follow
   * the leader or wander the field. They exist only as online-panel/coop
   * simulation entries; the field renderer does not draw them at all. */
  tick(_dtSec: number): ServerSnapshot {
    this.tickCount++;
    for (const a of Object.values(this.db.accounts)) {
      if (!a.isBot) continue;
      a.x = a.homeX; a.y = a.homeY;
    }
    return this.snapshot();
  }
  private requireAuth(): AccountRec | null {
    return this.sessionAccountId ? this.db.accounts[this.sessionAccountId] ?? null : null;
  }
  handle(cmd: Command): CommandResult {
    switch (cmd.type) {
      case 'register': case 'login': case 'guest': {
        const name = cmd.name.trim();
        if (name.length < 2 || name.length > 12) return { ok: false, error: '이름은 2~12자로 입력해 주세요' };
        const existing = Object.values(this.db.accounts).find(a => a.name === name && !a.isBot);
        if (cmd.type === 'register') {
          if (existing) return { ok: false, error: '이미 있는 이름입니다. 로그인해 주세요' };
          if (cmd.password.length < 4) return { ok: false, error: '비밀번호는 4자 이상이어야 합니다' };
          const id = `acc-${++this.db.seq}-${simHash(name + this.now()).slice(0, 6)}`;
          this.db.accounts[id] = {
            accountId: id, name, passHash: simHash(`${name}:${cmd.password}`),
            friendCode: this.makeCode(id), character: null, characterVersion: 0,
            friends: [], isBot: false, sprite: 'hero-knight', x: 430, y: 1010,
            homeX: 430, homeY: 1010, phase: 0,
          };
          this.sessionAccountId = id;
        } else if (cmd.type === 'login') {
          if (!existing) return { ok: false, error: '계정이 없습니다. 먼저 가입해 주세요' };
          if (existing.passHash !== simHash(`${name}:${cmd.password}`)) return { ok: false, error: '비밀번호가 다릅니다' };
          this.sessionAccountId = existing.accountId;
        } else {
          // guest: reuse or create a passwordless account bound to this browser
          if (existing && existing.passHash) return { ok: false, error: '가입된 이름입니다. 로그인해 주세요' };
          if (existing) this.sessionAccountId = existing.accountId;
          else {
            const id = `guest-${++this.db.seq}-${simHash(name + this.now()).slice(0, 6)}`;
            this.db.accounts[id] = {
              accountId: id, name, passHash: '', friendCode: this.makeCode(id),
              character: null, characterVersion: 0, friends: [], isBot: false,
              sprite: 'hero-knight', x: 430, y: 1010, homeX: 430, homeY: 1010, phase: 0,
            };
            this.sessionAccountId = id;
          }
        }
        this.store.set('sword-rune-online-sim-session', this.sessionAccountId!);
        this.persist();
        const me = this.requireAuth()!;
        return {
          ok: true, accountId: me.accountId, name: me.name, friendCode: me.friendCode,
          token: `sim.${me.accountId}`, character: me.character, characterVersion: me.characterVersion,
          snapshot: this.snapshot(),
          message: cmd.type === 'register' ? '가입 완료! 서버 계정이 만들어졌다' : '로그인 완료!',
        };
      }
      case 'logout': {
        this.sessionAccountId = null;
        this.store.set('sword-rune-online-sim-session', '');
        return { ok: true, snapshot: this.snapshot(), message: '로그아웃했다' };
      }
      case 'saveCharacter': {
        const me = this.requireAuth(); if (!me) return { ok: false, error: '먼저 로그인해 주세요' };
        const v = validateCharacter(cmd.character);
        if (!v.ok) return { ok: false, error: `서버 검증 거부: ${v.error}` };
        me.character = v.character!;
        me.characterVersion++;
        me.x = v.character!.x; me.y = v.character!.y;
        me.sprite = { swordsman: 'hero-knight', mage: 'hero-mage', guardian: 'hero-guardian', archer: 'hero-archer' }[v.character!.classId] ?? 'hero-knight';
        this.persist();
        return { ok: true, character: me.character, characterVersion: me.characterVersion,
          snapshot: this.snapshot(), message: `서버에 저장 완료 (버전 ${me.characterVersion})` };
      }
      case 'loadCharacter': {
        const me = this.requireAuth(); if (!me) return { ok: false, error: '먼저 로그인해 주세요' };
        return { ok: true, character: me.character, characterVersion: me.characterVersion, snapshot: this.snapshot() };
      }
      case 'addFriend': {
        const me = this.requireAuth(); if (!me) return { ok: false, error: '먼저 로그인해 주세요' };
        const target = Object.values(this.db.accounts).find(a => a.friendCode === cmd.friendCode.trim().toUpperCase());
        if (!target) return { ok: false, error: '친구 코드를 찾을 수 없습니다' };
        if (target.accountId === me.accountId) return { ok: false, error: '자기 자신은 추가할 수 없습니다' };
        if (!me.friends.includes(target.accountId)) me.friends.push(target.accountId);
        if (!target.friends.includes(me.accountId)) target.friends.push(me.accountId);
        this.persist();
        return { ok: true, snapshot: this.snapshot(), message: `${target.name}님과 친구가 됐다!` };
      }
      case 'createParty': {
        const me = this.requireAuth(); if (!me) return { ok: false, error: '먼저 로그인해 주세요' };
        const existing = this.partyOf(me.accountId);
        if (existing) return { ok: true, party: this.partyInfo(existing), snapshot: this.snapshot(), message: '이미 파티에 있다' };
        const partyId = `party-${++this.db.seq}`;
        const code = this.makeCode(partyId + this.now()).replace('SR-', 'PT-');
        this.db.parties[partyId] = { partyId, code, leaderId: me.accountId, memberIds: [me.accountId], createdAt: this.now() };
        this.persist();
        return { ok: true, party: this.partyInfo(this.db.parties[partyId]), snapshot: this.snapshot(),
          message: `파티 생성! 초대 코드 ${code}` };
      }
      case 'joinParty': {
        const me = this.requireAuth(); if (!me) return { ok: false, error: '먼저 로그인해 주세요' };
        const party = Object.values(this.db.parties).find(p => p.code === cmd.code.trim().toUpperCase());
        if (!party) return { ok: false, error: '파티 코드를 찾을 수 없습니다' };
        if (party.memberIds.length >= 4) return { ok: false, error: '파티는 최대 4인입니다' };
        if (!party.memberIds.includes(me.accountId)) party.memberIds.push(me.accountId);
        this.persist();
        return { ok: true, party: this.partyInfo(party), snapshot: this.snapshot(), message: '파티에 합류했다!' };
      }
      case 'inviteToParty': {
        const me = this.requireAuth(); if (!me) return { ok: false, error: '먼저 로그인해 주세요' };
        let party = this.partyOf(me.accountId);
        if (!party) {
          const created = this.handle({ type: 'createParty' });
          if (!created.ok) return created;
          party = this.partyOf(me.accountId)!;
        }
        const target = this.db.accounts[cmd.accountId];
        if (!target) return { ok: false, error: '초대할 플레이어를 찾을 수 없습니다' };
        if (party.memberIds.length >= 4) return { ok: false, error: '파티는 최대 4인입니다' };
        if (!party.memberIds.includes(target.accountId)) party.memberIds.push(target.accountId);
        this.persist();
        return { ok: true, party: this.partyInfo(party), snapshot: this.snapshot(),
          message: target.isBot ? `${target.name}님이 초대를 수락했다! (시뮬레이션 플레이어)` : `${target.name}님을 초대했다` };
      }
      case 'leaveParty': {
        const me = this.requireAuth(); if (!me) return { ok: false, error: '먼저 로그인해 주세요' };
        const party = this.partyOf(me.accountId);
        if (party) {
          party.memberIds = party.memberIds.filter(id => id !== me.accountId);
          if (!party.memberIds.length || party.leaderId === me.accountId) delete this.db.parties[party.partyId];
          this.persist();
        }
        return { ok: true, party: null, snapshot: this.snapshot(), message: '파티에서 나갔다' };
      }
      case 'move': {
        const me = this.requireAuth(); if (!me) return { ok: false, error: '먼저 로그인해 주세요' };
        me.x = Math.min(1560, Math.max(0, cmd.x)); me.y = Math.min(16380, Math.max(0, cmd.y));
        return { ok: true, snapshot: this.snapshot() };
      }
      case 'startCoopDungeon': {
        const me = this.requireAuth(); if (!me) return { ok: false, error: '먼저 로그인해 주세요' };
        if (!me.character) return { ok: false, error: '먼저 캐릭터를 서버에 저장해 주세요' };
        const party = this.partyOf(me.accountId);
        if (!party || party.memberIds.length < 2) {
          return { ok: false, error: '협동 던전은 파티 2인 이상이 필요하다. 파티를 만들거나 합류해 주세요' };
        }
        const memberIds = party.memberIds;
        const combatants: Combatant[] = memberIds.map(id => {
          const a = this.db.accounts[id];
          return { accountId: id, name: a.name, level: a.character?.level ?? 1, classId: a.character?.classId ?? 'swordsman' };
        });
        const seed = (this.now() % 1_000_000_000) + this.db.seq;
        const resolved = resolveCoopDungeon(seed, combatants);
        // Server authority: rewards are granted to server characters here, never by the client.
        for (const id of memberIds) {
          const a = this.db.accounts[id];
          const r = resolved.rewards[id];
          if (!a.character || !r) continue;
          const lv = gainExp(a.character.level, a.character.exp, r.exp);
          a.character = { ...a.character, level: lv.level, exp: lv.exp,
            gold: a.character.gold + r.gold, essence: a.character.essence + r.essence };
          a.characterVersion++;
        }
        this.persist();
        return {
          ok: true, snapshot: this.snapshot(),
          coop: { sessionId: `coop-${++this.db.seq}`, ...resolved, character: me.character },
          message: resolved.victory ? '협동 던전 클리어! 서버 정산 완료' : '협동 던전 실패…',
        };
      }
      case 'snapshot':
        return { ok: true, snapshot: this.snapshot() };
      default:
        return { ok: false, error: '알 수 없는 명령입니다' };
    }
  }
}

export class LocalAdapter implements NetworkAdapter {
  readonly kind = 'local-sim' as const;
  constructor(readonly server: LocalAuthoritativeServer, private latencyMs = 60) {}
  async send(cmd: Command): Promise<CommandResult> {
    await new Promise(r => setTimeout(r, this.latencyMs)); // simulated network latency
    return this.server.handle(cmd);
  }
}

/** Real-server adapter: REST for account/save, WebSocket for party/world/co-op.
 *  Activated when a server URL is configured; protocol mirrors server/. */
export class WebSocketAdapter implements NetworkAdapter {
  readonly kind = 'websocket' as const;
  private ws: WebSocket | null = null;
  private seq = 0;
  private pending = new Map<number, (r: CommandResult) => void>();
  private token = '';
  constructor(private baseUrl: string) {}
  private async ensureWs(): Promise<WebSocket> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) return this.ws;
    const wsUrl = this.baseUrl.replace(/^http/, 'ws') + '/ws';
    this.ws = new WebSocket(wsUrl);
    await new Promise<void>((resolve, reject) => {
      // Render free tier spins down after ~15min idle; waking can take ~1min.
      const timer = setTimeout(() => reject(new Error('서버 연결 실패 (시간 초과)')), 75000);
      this.ws!.onopen = () => { clearTimeout(timer); resolve(); };
      this.ws!.onerror = () => { clearTimeout(timer); reject(new Error('서버 연결 실패')); };
    });
    this.ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as { id?: number; result?: CommandResult };
        if (msg.id !== undefined && msg.result) {
          this.pending.get(msg.id)?.(msg.result);
          this.pending.delete(msg.id);
        }
      } catch { /* ignore malformed frames */ }
    };
    return this.ws;
  }
  async send(cmd: Command): Promise<CommandResult> {
    try {
      if (cmd.type === 'register' || cmd.type === 'login' || cmd.type === 'guest'
        || cmd.type === 'saveCharacter' || cmd.type === 'loadCharacter') {
        const path = cmd.type === 'saveCharacter' || cmd.type === 'loadCharacter'
          ? '/api/character' : `/api/auth/${cmd.type}`;
        const res = await fetch(this.baseUrl + path, {
          method: cmd.type === 'loadCharacter' ? 'GET' : 'POST',
          headers: { 'content-type': 'application/json', ...(this.token ? { authorization: `Bearer ${this.token}` } : {}) },
          body: cmd.type === 'loadCharacter' ? undefined : JSON.stringify(cmd),
        });
        const result = await res.json() as CommandResult;
        if (result.token) this.token = result.token;
        return result;
      }
      const ws = await this.ensureWs();
      const id = ++this.seq;
      return await new Promise<CommandResult>((resolve) => {
        this.pending.set(id, resolve);
        ws.send(JSON.stringify({ id, token: this.token, command: cmd }));
        setTimeout(() => {
          if (this.pending.delete(id)) resolve({ ok: false, error: '서버 응답 시간 초과' });
        }, 8000);
      });
    } catch (e) {
      return { ok: false, error: `서버 연결 실패: ${e instanceof Error ? e.message : String(e)}` };
    }
  }
}


export const SUPABASE_URL = 'https://dmapbchobhcakdxnilod.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_8tJvLW5rqTps6Tjwxsocew_9_yyM-WG';

interface SrPlayer {
  id: string; name: string; pass_hash: string; friend_code: string;
  character: CharacterSnapshot | null; character_version: number;
  friends: string[]; party_code: string | null;
  level: number; class_id: string; x: number; y: number; updated_at: string;
}

/** Phase 5 real backend: Supabase (free project sword-rune, ap-northeast-2).
 *  PostgREST tables sr_players / sr_coop_sessions, publishable key only.
 *  Coop resolution is server-authoritative via the sr_resolve_coop RPC
 *  (SECURITY DEFINER, NET-001): party, combat, rewards and settlement are
 *  decided in Postgres; the client only sends an idempotency key. */
export class SupabaseAdapter implements NetworkAdapter {
  readonly kind = 'supabase' as const;
  private me: SrPlayer | null = null;
  private passHash = '';
  constructor(private baseUrl: string = SUPABASE_URL, private apiKey: string = SUPABASE_PUBLISHABLE_KEY) {}
  private async rest<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`${this.baseUrl}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: this.apiKey, authorization: `Bearer ${this.apiKey}`,
        'content-type': 'application/json', prefer: 'return=representation',
        ...(init.headers ?? {}),
      },
    });
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 160)}`);
    return (await res.json()) as T;
  }
  private async hash(text: string): Promise<string> {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`sword-rune:${text}`));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  private pub(r: SrPlayer): PublicPlayer {
    return {
      accountId: r.id, name: r.name, level: r.character?.level ?? r.level,
      classId: r.character?.classId ?? r.class_id, x: r.x, y: r.y,
      online: Date.now() - Date.parse(r.updated_at) < 90_000, isBot: false,
      sprite: { swordsman: 'hero-knight', mage: 'hero-mage', guardian: 'hero-guardian', archer: 'hero-archer' }[r.class_id] ?? 'hero-knight',
    };
  }
  private async players(): Promise<SrPlayer[]> {
    return this.rest<SrPlayer[]>('sr_players?select=id,name,friend_code,character,character_version,friends,party_code,level,class_id,x,y,updated_at&order=updated_at.desc&limit=50');
  }
  private async snapshot(): Promise<ServerSnapshot> {
    const rows = await this.players();
    const partyRows = this.me?.party_code ? rows.filter(r => r.party_code === this.me!.party_code) : [];
    return {
      serverTime: Date.now(), tick: 0,
      me: this.me ? this.pub(rows.find(r => r.id === this.me!.id) ?? this.me) : null,
      party: this.me?.party_code && partyRows.length ? {
        partyId: this.me.party_code, code: this.me.party_code,
        leaderId: partyRows[partyRows.length - 1].id,
        members: partyRows.map(r => this.pub(r)), createdAt: Date.now(),
      } : null,
      friends: rows.filter(r => this.me?.friends?.includes(r.id))
        .map(r => ({ ...this.pub(r), friendCode: r.friend_code })),
      worldPlayers: rows.filter(r => r.id !== this.me?.id && Date.now() - Date.parse(r.updated_at) < 90_000)
        .map(r => this.pub(r)),
      characterVersion: this.me?.character_version ?? 0,
    };
  }
  private async patch(fields: Partial<SrPlayer>): Promise<SrPlayer> {
    // NET-001: writes go through sr_player_patch (pass_hash verified in
    // Postgres); direct PATCH only as pre-migration fallback.
    try {
      const row = await this.rest<SrPlayer>('rpc/sr_player_patch', {
        method: 'POST',
        body: JSON.stringify({ p_id: this.me!.id, p_pass_hash: this.passHash, p_fields: fields }),
      });
      this.me = { ...this.me!, ...row };
    } catch {
      const rows = await this.rest<SrPlayer[]>(`sr_players?id=eq.${encodeURIComponent(this.me!.id)}`, {
        method: 'PATCH', body: JSON.stringify({ ...fields, updated_at: new Date().toISOString() }),
      });
      this.me = rows[0] ?? { ...this.me!, ...fields };
    }
    return this.me;
  }
  async send(cmd: Command): Promise<CommandResult> {
    try {
      switch (cmd.type) {
        case 'register': case 'guest': case 'login': {
          const name = cmd.name.trim();
          if (name.length < 2 || name.length > 12) return { ok: false, error: '이름은 2~12자여야 합니다' };
          const rows = await this.rest<SrPlayer[]>(`sr_players?name=eq.${encodeURIComponent(name)}&select=id,name,friend_code,character,character_version,friends,party_code,level,class_id,x,y,updated_at`);
          const passHash = cmd.type === 'guest' ? '' : await this.hash(cmd.password);
          if (cmd.type === 'login') {
            if (!rows.length) return { ok: false, error: '등록되지 않은 이름입니다' };
            try { const auth = await this.rest<SrPlayer | null>('rpc/sr_authenticate', { method: 'POST', body: JSON.stringify({ p_name: name, p_pass_hash: passHash }) }); if (!auth) return { ok: false, error: '등록되지 않은 이름입니다' }; rows[0] = auth; } catch (e) { if (String(e).includes('invalid credentials')) return { ok: false, error: '비밀번호가 다릅니다' }; }
            this.me = rows[0];
          } else if (rows.length) {
            if (cmd.type === 'register') return { ok: false, error: '이미 사용 중인 이름입니다' };
            this.me = rows[0]; // guest re-entry with same name
          } else {
            const id = `sr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
            const friendCode = `SR-${10000 + Math.floor(Math.random() * 89999)}`;
            try {
              this.me = await this.rest<SrPlayer>('rpc/sr_register_player', {
                method: 'POST',
                body: JSON.stringify({ p_id: id, p_name: name, p_pass_hash: passHash, p_friend_code: friendCode }),
              });
            } catch {
              const created = await this.rest<SrPlayer[]>('sr_players', {
                method: 'POST',
                body: JSON.stringify({ id, name, pass_hash: passHash, friend_code: friendCode }),
              });
              this.me = created[0];
            }
          }
          this.passHash = passHash;
          await this.patch({});
          return {
            ok: true, accountId: this.me.id, name: this.me.name, friendCode: this.me.friend_code,
            character: this.me.character, characterVersion: this.me.character_version,
            snapshot: await this.snapshot(),
          };
        }
        case 'logout':
          this.me = null;
          return { ok: true, snapshot: await this.snapshot() };
        case 'saveCharacter': {
          if (!this.me) return { ok: false, error: '먼저 로그인해 주세요' };
          const v = validateCharacter(cmd.character);
          if (!v.ok) return { ok: false, error: v.error };
          await this.patch({
            character: v.character, character_version: (this.me.character_version ?? 0) + 1,
            level: v.character!.level, class_id: v.character!.classId,
            x: v.character!.x, y: v.character!.y,
          });
          return { ok: true, character: this.me.character, characterVersion: this.me.character_version, snapshot: await this.snapshot() };
        }
        case 'loadCharacter':
          if (!this.me) return { ok: false, error: '먼저 로그인해 주세요' };
          return { ok: true, character: this.me.character, characterVersion: this.me.character_version, snapshot: await this.snapshot() };
        case 'addFriend': {
          if (!this.me) return { ok: false, error: '먼저 로그인해 주세요' };
          const rows = await this.rest<SrPlayer[]>(`sr_players?friend_code=eq.${encodeURIComponent(cmd.friendCode.trim())}&select=id,name,friend_code,character,character_version,friends,party_code,level,class_id,x,y,updated_at`);
          if (!rows.length) return { ok: false, error: '친구 코드를 찾을 수 없습니다' };
          const friends = [...new Set([...(this.me.friends ?? []), rows[0].id])];
          await this.patch({ friends });
          return { ok: true, snapshot: await this.snapshot(), message: `${rows[0].name} 친구 추가` };
        }
        case 'createParty': {
          if (!this.me) return { ok: false, error: '먼저 로그인해 주세요' };
          const code = `PT-${10000 + Math.floor(Math.random() * 89999)}`;
          await this.patch({ party_code: code });
          const snap = await this.snapshot();
          return { ok: true, party: snap.party, snapshot: snap };
        }
        case 'joinParty': {
          if (!this.me) return { ok: false, error: '먼저 로그인해 주세요' };
          const rows = await this.rest<SrPlayer[]>(`sr_players?party_code=eq.${encodeURIComponent(cmd.code.trim())}&select=id`);
          if (!rows.length) return { ok: false, error: '파티 코드를 찾을 수 없습니다' };
          if (rows.length >= 4) return { ok: false, error: '파티가 가득 찼습니다 (최대 4인)' };
          await this.patch({ party_code: cmd.code.trim() });
          const snap = await this.snapshot();
          return { ok: true, party: snap.party, snapshot: snap };
        }
        case 'inviteToParty': {
          if (!this.me) return { ok: false, error: '먼저 로그인해 주세요' };
          const code = this.me.party_code ?? `PT-${10000 + Math.floor(Math.random() * 89999)}`;
          if (!this.me.party_code) await this.patch({ party_code: code });
          try {
            await this.rest('rpc/sr_invite_player', {
              method: 'POST', body: JSON.stringify({ p_target_id: cmd.accountId, p_party_code: code }),
            });
          } catch {
            await this.rest(`sr_players?id=eq.${encodeURIComponent(cmd.accountId)}`, {
              method: 'PATCH', body: JSON.stringify({ party_code: code, updated_at: new Date().toISOString() }),
            });
          }
          const snap = await this.snapshot();
          return { ok: true, party: snap.party, snapshot: snap };
        }
        case 'leaveParty':
          if (!this.me) return { ok: false, error: '먼저 로그인해 주세요' };
          await this.patch({ party_code: null });
          return { ok: true, party: null, snapshot: await this.snapshot() };
        case 'move':
          if (!this.me) return { ok: false, error: '먼저 로그인해 주세요' };
          await this.patch({ x: Math.min(1560, Math.max(0, cmd.x)), y: Math.min(16380, Math.max(0, cmd.y)) });
          return { ok: true, snapshot: await this.snapshot() };
        case 'startCoopDungeon': {
          if (!this.me) return { ok: false, error: '먼저 로그인해 주세요' };
          if (!this.me.character) return { ok: false, error: '먼저 캐릭터를 서버에 저장해 주세요' };
          if (!this.me.party_code) return { ok: false, error: '협동 던전은 파티 2인 이상이 필요하다. 파티를 만들거나 합류해 주세요' };
          // Server-authoritative: Postgres decides party/combat/rewards and
          // settles characters. Idempotency key prevents double payment.
          const idempotencyKey = `coop-${this.me.party_code}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
          const resolved = await this.rest<{
            sessionId: string; victory: boolean; wavesCleared: number;
            events: CoopEvent[]; rewards: CoopResult['rewards'];
          }>('rpc/sr_resolve_coop', {
            method: 'POST',
            body: JSON.stringify({
              p_party_code: this.me.party_code,
              p_requester_id: this.me.id,
              p_idempotency_key: idempotencyKey,
            }),
          });
          const rows = await this.players();
          const mine = rows.find(r => r.id === this.me!.id);
          if (mine) this.me = mine;
          return {
            ok: true, snapshot: await this.snapshot(),
            coop: { ...resolved, character: this.me.character! },
            message: resolved.victory ? '협동 던전 클리어! 서버 정산 완료' : '협동 던전 실패…',
          };
        }
        case 'snapshot':
          return { ok: true, snapshot: await this.snapshot() };
        default:
          return { ok: false, error: '알 수 없는 명령입니다' };
      }
    } catch (e) {
      return { ok: false, error: `Supabase 연결 실패: ${e instanceof Error ? e.message : String(e)}` };
    }
  }
}

export class OnlineClient {
  snapshot: ServerSnapshot | null = null;
  account: { accountId: string; name: string; friendCode: string } | null = null;
  constructor(public adapter: NetworkAdapter) {}
  get modeLabel(): string {
    return this.adapter.kind === 'local-sim'
      ? '로컬 시뮬레이션 서버 (테스트용 · 보상 미반영)'
      : this.adapter.kind === 'supabase' ? 'Supabase 실서버 연결' : '실서버 연결';
  }
  async send(cmd: Command): Promise<CommandResult> {
    const result = await this.adapter.send(cmd);
    if (result.snapshot) this.snapshot = result.snapshot;
    if (result.ok && result.accountId && result.name) {
      this.account = { accountId: result.accountId, name: result.name, friendCode: result.friendCode ?? '' };
    }
    if (cmd.type === 'logout' && result.ok) this.account = null;
    return result;
  }
  /** Local-sim only: advance bot world simulation. Real server pushes snapshots. */
  tickLocal(dtSec: number): ServerSnapshot | null {
    if (this.adapter instanceof LocalAdapter) {
      this.snapshot = this.adapter.server.tick(dtSec);
      return this.snapshot;
    }
    return this.snapshot;
  }
}
