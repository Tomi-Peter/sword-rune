// 검과 룬 authoritative server.
// REST:  POST /api/auth/register|login|guest   GET|POST /api/character   GET /health
// WS:    /ws  { id, token, command } -> { id, result }  (+ server snapshot pushes)
// The server owns character state, party membership, co-op battle results and
// rewards. Clients send commands; they never decide outcomes.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { JsonStore, MemoryStore } from './store.js';
import { hashPassword, verifyPassword, issueToken, verifyToken } from './auth.js';
import { validateCharacter, resolveCoopDungeon, gainExp } from './game.js';
import { attachWebSocket } from './ws.js';

const SPRITES = { swordsman: 'hero-knight', mage: 'hero-mage', guardian: 'hero-guardian', archer: 'hero-archer' };
const makeCode = (prefix, seed) => {
  let h = 0; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193);
  return `${prefix}-${Math.abs(h) % 90000 + 10000}`;
};

export function createGameServer({ store, secret, corsOrigin = '*' } = {}) {
  const db = store.dbShape;
  const online = new Map(); // accountId -> Set<conn>
  let tick = 0;

  const pub = a => ({
    accountId: a.accountId, name: a.name, level: a.character?.level ?? 1,
    classId: a.character?.classId ?? 'swordsman', x: Math.round(a.x), y: Math.round(a.y),
    online: online.has(a.accountId), isBot: false, sprite: a.sprite,
  });
  const partyOf = id => Object.values(db.parties).find(p => p.memberIds.includes(id)) ?? null;
  const partyInfo = p => ({
    partyId: p.partyId, code: p.code, leaderId: p.leaderId, createdAt: p.createdAt,
    members: p.memberIds.map(id => db.accounts[id]).filter(Boolean).map(pub),
  });
  function snapshot(meId) {
    const me = meId ? db.accounts[meId] : null;
    const party = me ? partyOf(me.accountId) : null;
    return {
      serverTime: Date.now(), tick,
      me: me ? pub(me) : null,
      party: party ? partyInfo(party) : null,
      friends: me ? me.friends.map(id => db.accounts[id]).filter(Boolean)
        .map(f => ({ ...pub(f), friendCode: f.friendCode })) : [],
      worldPlayers: Object.values(db.accounts)
        .filter(a => a.accountId !== meId && online.has(a.accountId)).map(pub),
      characterVersion: me?.characterVersion ?? 0,
    };
  }
  function broadcastSnapshots() {
    tick++;
    for (const [accountId, conns] of online) {
      const msg = JSON.stringify({ type: 'snapshot', snapshot: snapshot(accountId) });
      for (const conn of conns) conn.send(msg);
    }
  }

  function handleCommand(accountId, cmd) {
    const me = accountId ? db.accounts[accountId] : null;
    const needAuth = () => (me ? null : { ok: false, error: '먼저 로그인해 주세요' });
    switch (cmd?.type) {
      case 'register': case 'login': case 'guest': {
        const name = String(cmd.name ?? '').trim();
        if (name.length < 2 || name.length > 12) return { ok: false, error: '이름은 2~12자로 입력해 주세요' };
        const existing = Object.values(db.accounts).find(a => a.name === name);
        let account;
        if (cmd.type === 'register') {
          if (existing) return { ok: false, error: '이미 있는 이름입니다. 로그인해 주세요' };
          if (String(cmd.password ?? '').length < 4) return { ok: false, error: '비밀번호는 4자 이상이어야 합니다' };
          account = newAccount(name, hashPassword(String(cmd.password)));
        } else if (cmd.type === 'login') {
          if (!existing) return { ok: false, error: '계정이 없습니다. 먼저 가입해 주세요' };
          if (!verifyPassword(String(cmd.password ?? ''), existing.passHash)) return { ok: false, error: '비밀번호가 다릅니다' };
          account = existing;
        } else {
          if (existing?.passHash) return { ok: false, error: '가입된 이름입니다. 로그인해 주세요' };
          account = existing ?? newAccount(name, '');
        }
        store.persist();
        return {
          ok: true, accountId: account.accountId, name: account.name, friendCode: account.friendCode,
          token: issueToken(secret, account.accountId),
          character: account.character, characterVersion: account.characterVersion,
          snapshot: snapshot(account.accountId),
          message: cmd.type === 'register' ? '가입 완료! 서버 계정이 만들어졌다' : '로그인 완료!',
        };
      }
      case 'logout': return { ok: true, snapshot: snapshot(null), message: '로그아웃했다' };
      case 'saveCharacter': {
        const err = needAuth(); if (err) return err;
        const v = validateCharacter(cmd.character);
        if (!v.ok) return { ok: false, error: `서버 검증 거부: ${v.error}` };
        me.character = v.character; me.characterVersion++;
        me.x = v.character.x; me.y = v.character.y;
        me.sprite = SPRITES[v.character.classId] ?? 'hero-knight';
        store.persist();
        return { ok: true, character: me.character, characterVersion: me.characterVersion,
          snapshot: snapshot(me.accountId), message: `서버에 저장 완료 (버전 ${me.characterVersion})` };
      }
      case 'loadCharacter': {
        const err = needAuth(); if (err) return err;
        return { ok: true, character: me.character, characterVersion: me.characterVersion, snapshot: snapshot(me.accountId) };
      }
      case 'addFriend': {
        const err = needAuth(); if (err) return err;
        const target = Object.values(db.accounts).find(a => a.friendCode === String(cmd.friendCode ?? '').trim().toUpperCase());
        if (!target) return { ok: false, error: '친구 코드를 찾을 수 없습니다' };
        if (target.accountId === me.accountId) return { ok: false, error: '자기 자신은 추가할 수 없습니다' };
        if (!me.friends.includes(target.accountId)) me.friends.push(target.accountId);
        if (!target.friends.includes(me.accountId)) target.friends.push(me.accountId);
        store.persist();
        return { ok: true, snapshot: snapshot(me.accountId), message: `${target.name}님과 친구가 됐다!` };
      }
      case 'createParty': {
        const err = needAuth(); if (err) return err;
        const existing = partyOf(me.accountId);
        if (existing) return { ok: true, party: partyInfo(existing), snapshot: snapshot(me.accountId), message: '이미 파티에 있다' };
        const partyId = `party-${randomUUID().slice(0, 8)}`;
        db.parties[partyId] = { partyId, code: makeCode('PT', partyId + Date.now()),
          leaderId: me.accountId, memberIds: [me.accountId], createdAt: Date.now() };
        store.persist(); broadcastSnapshots();
        return { ok: true, party: partyInfo(db.parties[partyId]), snapshot: snapshot(me.accountId),
          message: `파티 생성! 초대 코드 ${db.parties[partyId].code}` };
      }
      case 'joinParty': {
        const err = needAuth(); if (err) return err;
        const party = Object.values(db.parties).find(p => p.code === String(cmd.code ?? '').trim().toUpperCase());
        if (!party) return { ok: false, error: '파티 코드를 찾을 수 없습니다' };
        if (party.memberIds.length >= 4 && !party.memberIds.includes(me.accountId)) return { ok: false, error: '파티는 최대 4인입니다' };
        if (!party.memberIds.includes(me.accountId)) party.memberIds.push(me.accountId);
        store.persist(); broadcastSnapshots();
        return { ok: true, party: partyInfo(party), snapshot: snapshot(me.accountId), message: '파티에 합류했다!' };
      }
      case 'inviteToParty': {
        const err = needAuth(); if (err) return err;
        let party = partyOf(me.accountId);
        if (!party) { handleCommand(me.accountId, { type: 'createParty' }); party = partyOf(me.accountId); }
        const target = db.accounts[cmd.accountId];
        if (!target) return { ok: false, error: '초대할 플레이어를 찾을 수 없습니다' };
        // Real players must accept: record a pending invite; the target joins
        // by code or via acceptInvite. (Local sim auto-accepts bot invites.)
        target.pendingInvites = target.pendingInvites ?? [];
        if (!target.pendingInvites.includes(party.partyId)) target.pendingInvites.push(party.partyId);
        store.persist(); broadcastSnapshots();
        return { ok: true, party: partyInfo(party), snapshot: snapshot(me.accountId),
          message: `${target.name}님에게 파티 초대를 보냈다 (코드 ${party.code})` };
      }
      case 'leaveParty': {
        const err = needAuth(); if (err) return err;
        const party = partyOf(me.accountId);
        if (party) {
          party.memberIds = party.memberIds.filter(id => id !== me.accountId);
          if (!party.memberIds.length || party.leaderId === me.accountId) delete db.parties[party.partyId];
          store.persist(); broadcastSnapshots();
        }
        return { ok: true, party: null, snapshot: snapshot(me.accountId), message: '파티에서 나갔다' };
      }
      case 'move': {
        const err = needAuth(); if (err) return err;
        me.x = Math.min(1560, Math.max(0, Number(cmd.x) || 0));
        me.y = Math.min(7020, Math.max(0, Number(cmd.y) || 0));
        return { ok: true, snapshot: snapshot(me.accountId) };
      }
      case 'startCoopDungeon': {
        const err = needAuth(); if (err) return err;
        if (!me.character) return { ok: false, error: '먼저 캐릭터를 서버에 저장해 주세요' };
        const party = partyOf(me.accountId);
        const memberIds = party ? party.memberIds : [me.accountId];
        const combatants = memberIds.map(id => {
          const a = db.accounts[id];
          return { accountId: id, name: a.name, level: a.character?.level ?? 1, classId: a.character?.classId ?? 'swordsman' };
        });
        const resolved = resolveCoopDungeon((Date.now() % 1_000_000_000) + db.seq, combatants);
        for (const id of memberIds) {
          const a = db.accounts[id]; const r = resolved.rewards[id];
          if (!a.character || !r) continue;
          const lv = gainExp(a.character.level, a.character.exp, r.exp);
          a.character = { ...a.character, level: lv.level, exp: lv.exp,
            gold: a.character.gold + r.gold, essence: a.character.essence + r.essence };
          a.characterVersion++;
        }
        db.seq++;
        store.persist(); broadcastSnapshots();
        return { ok: true, snapshot: snapshot(me.accountId),
          coop: { sessionId: `coop-${db.seq}`, ...resolved, character: me.character },
          message: resolved.victory ? '협동 던전 클리어! 서버 정산 완료' : '협동 던전 실패…' };
      }
      case 'snapshot': return { ok: true, snapshot: snapshot(me?.accountId ?? null) };
      default: return { ok: false, error: '알 수 없는 명령입니다' };
    }
  }
  function newAccount(name, passHash) {
    const accountId = `acc-${randomUUID().slice(0, 12)}`;
    const account = {
      accountId, name, passHash, friendCode: makeCode('SR', accountId),
      character: null, characterVersion: 0, friends: [], pendingInvites: [],
      sprite: 'hero-knight', x: 430, y: 1010,
    };
    db.accounts[accountId] = account;
    return account;
  }

  const httpServer = createServer((req, res) => {
    const send = (status, obj) => {
      res.writeHead(status, {
        'content-type': 'application/json; charset=utf-8',
        'access-control-allow-origin': corsOrigin,
        'access-control-allow-headers': 'content-type, authorization',
        'access-control-allow-methods': 'GET, POST, OPTIONS',
      });
      res.end(JSON.stringify(obj));
    };
    if (req.method === 'OPTIONS') return send(204, {});
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/health') return send(200, { ok: true, tick, accounts: Object.keys(db.accounts).length });
    const authId = verifyToken(secret, (req.headers.authorization ?? '').replace(/^Bearer /, ''));
    const readBody = () => new Promise(resolve => {
      let data = ''; req.on('data', c => { data += c; if (data.length > 2_000_000) req.destroy(); });
      req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); } });
    });
    (async () => {
      if (req.method === 'POST' && url.pathname.startsWith('/api/auth/')) {
        const type = url.pathname.split('/').pop();
        const body = await readBody();
        return send(200, handleCommand(null, { ...body, type }));
      }
      if (url.pathname === '/api/character' && req.method === 'GET') {
        return send(200, handleCommand(authId, { type: 'loadCharacter' }));
      }
      if (url.pathname === '/api/character' && req.method === 'POST') {
        const body = await readBody();
        return send(200, handleCommand(authId, { type: 'saveCharacter', character: body.character ?? body }));
      }
      return send(404, { ok: false, error: 'not found' });
    })().catch(e => send(500, { ok: false, error: String(e) }));
  });

  attachWebSocket(httpServer, conn => {
    let accountId = null;
    conn.onMessage = text => {
      let msg; try { msg = JSON.parse(text); } catch { return; }
      const id = verifyToken(secret, msg.token ?? '');
      if (id) {
        accountId = id;
        if (!online.has(id)) online.set(id, new Set());
        online.get(id).add(conn);
      }
      const result = handleCommand(accountId, msg.command ?? {});
      // Auth over WS also binds presence.
      if (result.ok && result.accountId) {
        accountId = result.accountId;
        if (!online.has(accountId)) online.set(accountId, new Set());
        online.get(accountId).add(conn);
      }
      conn.send(JSON.stringify({ id: msg.id, result }));
      broadcastSnapshots();
    };
    conn.onClose = () => {
      if (accountId && online.has(accountId)) {
        online.get(accountId).delete(conn);
        if (!online.get(accountId).size) online.delete(accountId);
        broadcastSnapshots();
      }
    };
  });

  // Session sync heartbeat: authoritative snapshot push every 2s.
  const heartbeat = setInterval(broadcastSnapshots, 2000);
  heartbeat.unref?.();
  return { httpServer, handleCommand, snapshot, broadcastSnapshots };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT ?? 8787);
  const secret = process.env.SERVER_SECRET;
  if (!secret) {
    console.error('SERVER_SECRET 환경변수가 필요합니다 (긴 무작위 문자열).');
    process.exit(1);
  }
  const store = process.env.DATA_FILE
    ? new JsonStore(process.env.DATA_FILE)
    : new JsonStore(new URL('../data/db.json', import.meta.url).pathname);
  const { httpServer } = createGameServer({
    store, secret, corsOrigin: process.env.CORS_ORIGIN ?? '*',
  });
  httpServer.listen(port, () => console.log(`sword-rune server listening on :${port}`));
}
export { MemoryStore };
