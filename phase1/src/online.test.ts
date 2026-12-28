import { describe, it, expect } from 'vitest';
import {
  LocalAuthoritativeServer, LocalAdapter, OnlineClient,
  validateCharacter, resolveCoopDungeon, memoryStore,
} from './online';

const char = (over: Record<string, unknown> = {}) => ({
  level: 6, exp: 10, gold: 1000, essence: 30, classId: 'swordsman',
  x: 430, y: 1010, saveVersion: 5, ...over,
});

describe('Phase 5 online core', () => {
  it('register/login/save/load round-trip with server versioning', async () => {
    const client = new OnlineClient(new LocalAdapter(new LocalAuthoritativeServer(memoryStore()), 0));
    const reg = await client.send({ type: 'register', name: '토미', password: '1234' });
    expect(reg.ok).toBe(true);
    expect(reg.friendCode).toMatch(/^SR-\d+$/);
    const saved = await client.send({ type: 'saveCharacter', character: char() });
    expect(saved.ok).toBe(true);
    expect(saved.characterVersion).toBe(1);
    await client.send({ type: 'logout' });
    const bad = await client.send({ type: 'login', name: '토미', password: 'wrong' });
    expect(bad.ok).toBe(false);
    const login = await client.send({ type: 'login', name: '토미', password: '1234' });
    expect(login.ok).toBe(true);
    expect(login.character?.level).toBe(6);
    const loaded = await client.send({ type: 'loadCharacter' });
    expect(loaded.character?.gold).toBe(1000);
  });

  it('server rejects tampered character values', () => {
    expect(validateCharacter(char({ gold: 999_999_999 })).ok).toBe(true); // Lv.200 economy
    expect(validateCharacter(char({ gold: 2_000_000_000_000 })).ok).toBe(false);
    expect(validateCharacter(char({ level: 200, gold: 21_150_933, essence: 500000 })).ok).toBe(true);
    expect(validateCharacter(char({ level: 500 })).ok).toBe(false);
    expect(validateCharacter(char({ classId: 'hacker' })).ok).toBe(false);
    expect(validateCharacter(char()).ok).toBe(true);
  });

  it('friend by code, party invite, coop dungeon grants server rewards', async () => {
    const server = new LocalAuthoritativeServer(memoryStore());
    const client = new OnlineClient(new LocalAdapter(server, 0));
    await client.send({ type: 'guest', name: '토미' });
    await client.send({ type: 'saveCharacter', character: char({ level: 10 }) });
    const snap = (await client.send({ type: 'snapshot' })).snapshot!;
    expect(snap.worldPlayers.length).toBe(3); // simulated online players
    const bot = snap.worldPlayers[0];
    // friend code lookup via bot list is internal; use invite directly + party flow
    const party = await client.send({ type: 'createParty' });
    expect(party.ok).toBe(true);
    expect(party.party?.code).toMatch(/^PT-\d+$/);
    const invited = await client.send({ type: 'inviteToParty', accountId: bot.accountId });
    expect(invited.party?.members.length).toBe(2);
    const coop = await client.send({ type: 'startCoopDungeon' });
    expect(coop.ok).toBe(true);
    expect(coop.coop!.events.length).toBeGreaterThan(5);
    if (coop.coop!.victory) {
      expect(coop.coop!.character.gold).toBeGreaterThan(1000); // granted by server
      expect(coop.coop!.rewards[client.account!.accountId].gold).toBe(550);
    }
    const left = await client.send({ type: 'leaveParty' });
    expect(left.ok).toBe(true);
    expect(left.snapshot?.party).toBeNull();
  });

  it('coop resolution is deterministic for a seed and scales with party', () => {
    const party = [
      { accountId: 'a', name: '토미', level: 10, classId: 'swordsman' },
      { accountId: 'b', name: '새벽지기', level: 8, classId: 'guardian' },
    ];
    const r1 = resolveCoopDungeon(42, party);
    const r2 = resolveCoopDungeon(42, party);
    expect(r1.victory).toBe(r2.victory);
    expect(r1.events).toEqual(r2.events);
    expect(r1.victory).toBe(true);
    const soloWeak = resolveCoopDungeon(42, [{ accountId: 'a', name: '토미', level: 1, classId: 'mage' }]);
    expect(soloWeak.victory).toBe(false); // growth/party required
  });

  it('r102: simulated bots stay fixed at home and never follow the leader', async () => {
    const server = new LocalAuthoritativeServer(memoryStore());
    const client = new OnlineClient(new LocalAdapter(server, 0));
    await client.send({ type: 'guest', name: '토미' });
    await client.send({ type: 'saveCharacter', character: char() });
    const before = client.tickLocal(0.1)!.worldPlayers.map(p => `${p.x},${p.y}`);
    const botId = client.snapshot!.worldPlayers[0].accountId;
    await client.send({ type: 'inviteToParty', accountId: botId });
    await client.send({ type: 'move', x: 900, y: 900 });
    for (let i = 0; i < 30; i++) client.tickLocal(0.2);
    const after = client.snapshot!.worldPlayers.map(p => `${p.x},${p.y}`);
    expect(after).toEqual(before); // fixed at home, no wandering/following
    const member = client.snapshot!.party!.members.find(m => m.accountId === botId)!;
    expect(Math.hypot(member.x - 900, member.y - 900)).toBeGreaterThan(220);
  });

  it('session persists across server instances (reconnect)', async () => {
    const store = memoryStore();
    const c1 = new OnlineClient(new LocalAdapter(new LocalAuthoritativeServer(store), 0));
    await c1.send({ type: 'register', name: '토미', password: '1234' });
    await c1.send({ type: 'saveCharacter', character: char({ gold: 777 }) });
    const c2 = new OnlineClient(new LocalAdapter(new LocalAuthoritativeServer(store), 0));
    const snap = (await c2.send({ type: 'snapshot' })).snapshot!;
    expect(snap.me?.name).toBe('토미'); // session restored
    const loaded = await c2.send({ type: 'loadCharacter' });
    expect(loaded.character?.gold).toBe(777);
  });
});
