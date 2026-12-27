// Authoritative game rules (server side). Mirrors phase1/src/online.ts so the
// local simulation and the real server resolve identically. The server — never
// the client — validates characters and grants co-op rewards.

export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function heroStats(level) {
  const l = Math.max(1, level);
  return {
    level: l, maxHp: 120 + (l - 1) * 22, maxMp: 40 + (l - 1) * 6,
    atk: 18 + (l - 1) * 4, def: 6 + (l - 1) * 2, spd: 62 + (l - 1) * 2,
    critRate: 0.15, critDmg: 1.8,
  };
}
export function expForLevel(level) { return Math.round(60 * Math.pow(level, 1.45)); }
// GP-007/QA-041: same level-gap EXP penalty as the client domain.
export function expRateForLevelGap(heroLevel, contentLevel) {
  const gap = Math.floor(heroLevel) - Math.floor(contentLevel);
  if (gap <= 3) return 1;
  if (gap <= 7) return 0.8;
  if (gap <= 12) return 0.5;
  if (gap <= 19) return 0.2;
  if (gap <= 29) return 0.05;
  return 0.01;
}
export function adjustedExp(baseExp, heroLevel, contentLevel) {
  return baseExp <= 0 ? 0 : Math.max(1, Math.round(baseExp * expRateForLevelGap(heroLevel, contentLevel)));
}
export function gainExp(level, exp, amount) {
  let lv = level, e = exp + amount, gained = 0;
  while (e >= expForLevel(lv)) { e -= expForLevel(lv); lv++; gained++; }
  return { level: lv, exp: e, levelsGained: gained };
}
function calcDamage(atk, def, mult, critRate, critDmg, rng) {
  const variance = 0.9 + rng() * 0.2;
  let dmg = Math.max(1, (atk * mult - def * 0.6) * variance);
  const crit = rng() < critRate;
  if (crit) dmg *= critDmg;
  rng(); // block roll parity with client domain
  return { damage: Math.round(dmg), crit };
}
const atbAdvance = (gauge, spd, dt) => Math.min(100, gauge + spd * 0.55 * dt);

const CLASSES = ['swordsman', 'mage', 'guardian', 'archer'];
export function validateCharacter(raw) {
  if (!raw || typeof raw !== 'object') return { ok: false, error: '캐릭터 데이터가 없습니다' };
  const num = k => (typeof raw[k] === 'number' && Number.isFinite(raw[k]) ? raw[k] : NaN);
  const level = num('level'), exp = num('exp'), gold = num('gold'), essence = num('essence');
  if (!Number.isInteger(level) || level < 1 || level > 99) return { ok: false, error: '레벨 값이 올바르지 않습니다' };
  if (!(exp >= 0 && exp < 10_000_000)) return { ok: false, error: '경험치 값이 올바르지 않습니다' };
  if (!(gold >= 0 && gold <= 10_000_000)) return { ok: false, error: '골드 값이 올바르지 않습니다' };
  if (!(essence >= 0 && essence <= 1_000_000)) return { ok: false, error: '정수 값이 올바르지 않습니다' };
  if (!CLASSES.includes(String(raw.classId))) return { ok: false, error: '직업 값이 올바르지 않습니다' };
  const x = Math.min(1560, Math.max(0, num('x') || 430));
  const y = Math.min(7020, Math.max(0, num('y') || 1010));
  return {
    ok: true,
    character: { ...raw, level, exp, gold: Math.floor(gold), essence: Math.floor(essence),
      classId: String(raw.classId), x, y, saveVersion: Number(raw.saveVersion ?? raw.v ?? 5) },
  };
}

const COOP_WAVES = [
  { name: '심연 해골기사 무리', hp: 340, atk: 28, def: 10, spd: 58, gold: 90, exp: 70, essence: 4, level: 14 },
  { name: '정예 룬 고블린', hp: 500, atk: 36, def: 14, spd: 66, gold: 140, exp: 110, essence: 6, level: 15 },
  { name: '심연의 룬 군주', hp: 900, atk: 46, def: 18, spd: 62, gold: 320, exp: 260, essence: 14, level: 18 },
];
export function resolveCoopDungeon(seed, party) {
  const rng = makeRng(seed);
  const events = [];
  const members = party.map(p => {
    const s = heroStats(p.level);
    const mult = p.classId === 'guardian' ? 1.35 : p.classId === 'mage' ? 0.85 : 1;
    return { ...p, hp: Math.round(s.maxHp * mult), maxHp: Math.round(s.maxHp * mult),
      atk: s.atk, def: s.def, spd: s.spd, gauge: 0, critRate: s.critRate, critDmg: s.critDmg };
  });
  const rewards = {};
  for (const m of members) rewards[m.accountId] = { gold: 0, exp: 0, essence: 0 };
  let t = 0, wavesCleared = 0;
  for (let w = 0; w < COOP_WAVES.length; w++) {
    const wave = COOP_WAVES[w];
    const scale = 1 + Math.max(0, members.length - 1) * 0.55;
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
      if (m.hp <= 0) m.hp = Math.round(m.maxHp * 0.4);
      else m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * 0.35));
      rewards[m.accountId].gold += wave.gold;
      rewards[m.accountId].exp += adjustedExp(wave.exp, m.level, wave.level);
      rewards[m.accountId].essence += wave.essence;
    }
  }
  events.push({ t, text: '협동 던전 클리어! 보상은 서버에서 정산됐다.' });
  return { victory: true, wavesCleared, events, rewards };
}
