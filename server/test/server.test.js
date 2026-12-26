import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createGameServer, MemoryStore } from '../src/index.js';

let server, base;
before(async () => {
  const created = createGameServer({ store: new MemoryStore(), secret: 'test-secret' });
  server = created.httpServer;
  await new Promise(r => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const post = async (path, body, token) => {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  return res.json();
};
const char = { level: 10, exp: 0, gold: 1000, essence: 30, classId: 'swordsman', x: 430, y: 1010, saveVersion: 5 };

test('REST account + authoritative character save/load', async () => {
  const reg = await post('/api/auth/register', { name: '토미', password: '1234' });
  assert.equal(reg.ok, true);
  assert.ok(reg.token);
  const saved = await post('/api/character', { character: char }, reg.token);
  assert.equal(saved.ok, true);
  assert.equal(saved.characterVersion, 1);
  const tampered = await post('/api/character', { character: { ...char, gold: 999_999_999 } }, reg.token);
  assert.equal(tampered.ok, false); // server authority rejects
  const loaded = await fetch(base + '/api/character', { headers: { authorization: `Bearer ${reg.token}` } }).then(r => r.json());
  assert.equal(loaded.character.gold, 1000);
  const badLogin = await post('/api/auth/login', { name: '토미', password: 'wrong' });
  assert.equal(badLogin.ok, false);
});

test('WebSocket party + co-op dungeon with server-granted rewards', async () => {
  const a = await post('/api/auth/register', { name: '플레이어A', password: '1234' });
  const b = await post('/api/auth/register', { name: '플레이어B', password: '1234' });
  await post('/api/character', { character: char }, a.token);
  await post('/api/character', { character: { ...char, classId: 'guardian', level: 9 } }, b.token);

  const wsCall = (token, command) => new Promise((resolve, reject) => {
    const ws = new WebSocket(base.replace('http', 'ws') + '/ws');
    const timer = setTimeout(() => reject(new Error('ws timeout')), 5000);
    ws.onopen = () => ws.send(JSON.stringify({ id: 1, token, command }));
    ws.onmessage = ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id === 1) { clearTimeout(timer); ws.close(); resolve(msg.result); }
    };
    ws.onerror = reject;
  });

  const party = await wsCall(a.token, { type: 'createParty' });
  assert.equal(party.ok, true);
  const joined = await wsCall(b.token, { type: 'joinParty', code: party.party.code });
  assert.equal(joined.party.members.length, 2);
  const coop = await wsCall(a.token, { type: 'startCoopDungeon' });
  assert.equal(coop.ok, true);
  assert.ok(coop.coop.events.length > 5);
  if (coop.coop.victory) assert.ok(coop.coop.character.gold > 1000);
  const snap = await wsCall(a.token, { type: 'snapshot' });
  assert.equal(snap.snapshot.party.members.length, 2);
});

test('health endpoint', async () => {
  const health = await fetch(base + '/health').then(r => r.json());
  assert.equal(health.ok, true);
});
