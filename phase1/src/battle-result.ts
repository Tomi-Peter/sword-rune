// Stage 21 3차 [21-4] — 전투 결과 전용 배너 연출.
// showModal 공통 다이얼로그 대신 승리/패배 전용 헤더 배너, 보상 카드,
// 실측 전투 요약(소요 시간·처치 수·최대 데미지)을 만든다.
// 임의의 가짜 수치는 만들지 않는다 — 호출부가 실제로 추적한 값만 넘긴다.

export type BattleResultTone = 'victory' | 'defeat';

export interface BattleSummary {
  /** 실제 경과 시간(ms). 추적 전(0)이면 표시하지 않는다. */
  elapsedMs?: number;
  /** 이번 전투에서 처치한 마릿수. 0이면 표시하지 않는다. */
  kills?: number;
  /** 이번 전투에서 적에게 넣은 최대 데미지. 0이면 표시하지 않는다. */
  maxHit?: number;
}

export interface BattleRewards {
  exp?: number;
  gold?: number;
  essence?: number;
}

export interface BattleResultModel {
  tone: BattleResultTone;
  /** 배너 아래 강조 타이틀: '전투 승리!' · '보스 격파!' · '쓰러졌다…' */
  title: string;
  /** 대상/지역 설명(선택): 보스·몬스터 이름, 귀환 지역 등 */
  subtitle?: string;
  /** 승리 보상. 패배에는 없다. */
  rewards?: BattleRewards | null;
  /** 기존 보상 보조 문구(장비 획득·레벨 업 등)의 내부 HTML */
  notesHtml?: string;
  summary?: BattleSummary;
  confirmId?: string;
}

export const BATTLE_RESULT_BANNERS: Record<BattleResultTone, { banner: string; kicker: string; icon: string }> = {
  victory: {
    banner: '승리!',
    kicker: 'VICTORY',
    icon: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8l4 3 5-6 5 6 4-3-2 11H5L3 8z"/><path d="M5 19h14"/></svg>',
  },
  defeat: {
    banner: '패배...',
    kicker: 'DEFEAT',
    icon: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 9l6 6M15 9l-6 6"/></svg>',
  },
};

const REWARD_ICONS = {
  exp: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.8-5.3 4.8L18.2 22 12 18.3 5.8 22l1.5-7.8L2 9.4l7.1-.8z"/></svg>',
  gold: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/></svg>',
  essence: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l7 7-7 13-7-13z"/><path d="M5 9h14"/></svg>',
};

/** 1234567 → '1,234,567' (로케일 환경에 의존하지 않는 고정 구분자). */
export function fmtBattleNum(n: number): string {
  const v = Math.max(0, Math.round(Number.isFinite(n) ? n : 0));
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 실측 경과 시간 표기: 60초 미만 '12.3초', 이상 '1분 05초'. */
export function formatBattleElapsed(ms: number): string {
  const v = Math.max(0, Number.isFinite(ms) ? ms : 0);
  if (v < 59500) return `${(v / 1000).toFixed(1)}초`;
  const totalSec = Math.round(v / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}분 ${String(s).padStart(2, '0')}초`;
}

export function battleSummaryItems(s: BattleSummary = {}): Array<{ key: string; label: string; value: string }> {
  const items: Array<{ key: string; label: string; value: string }> = [];
  if (typeof s.elapsedMs === 'number' && Number.isFinite(s.elapsedMs) && s.elapsedMs > 0) {
    items.push({ key: 'time', label: '소요 시간', value: formatBattleElapsed(s.elapsedMs) });
  }
  if (typeof s.kills === 'number' && Number.isFinite(s.kills) && s.kills > 0) {
    items.push({ key: 'kills', label: '처치 수', value: `${fmtBattleNum(s.kills)}마리` });
  }
  if (typeof s.maxHit === 'number' && Number.isFinite(s.maxHit) && s.maxHit > 0) {
    items.push({ key: 'maxHit', label: '최대 데미지', value: fmtBattleNum(s.maxHit) });
  }
  return items;
}

export function battleResultHtml(m: BattleResultModel): string {
  const b = BATTLE_RESULT_BANNERS[m.tone];
  let rewards = '';
  if (m.tone === 'victory' && m.rewards) {
    const r = m.rewards;
    rewards = `<div class="br-rewards" aria-label="획득 보상">`
      + `<div class="br-reward exp" data-reward="exp"><span class="br-rew-ic" aria-hidden="true">${REWARD_ICONS.exp}</span><span class="br-rew-label">경험치</span><b>+${fmtBattleNum(r.exp ?? 0)}</b></div>`
      + `<div class="br-reward gold" data-reward="gold"><span class="br-rew-ic" aria-hidden="true">${REWARD_ICONS.gold}</span><span class="br-rew-label">골드</span><b>+${fmtBattleNum(r.gold ?? 0)}</b></div>`
      + `<div class="br-reward essence" data-reward="essence"><span class="br-rew-ic" aria-hidden="true">${REWARD_ICONS.essence}</span><span class="br-rew-label">룬 정수</span><b>+${fmtBattleNum(r.essence ?? 0)}</b></div>`
      + `</div>`;
  }
  const notes = m.notesHtml ? `<p class="br-notes rewardNotes">${m.notesHtml}</p>` : '';
  const items = battleSummaryItems(m.summary);
  const summary = items.length
    ? `<ul class="br-summary" aria-label="전투 요약">${items.map(it =>
        `<li data-summary="${it.key}"><span>${it.label}</span><b>${it.value}</b></li>`).join('')}</ul>`
    : '';
  const confirmId = m.confirmId ?? (m.tone === 'victory' ? 'victoryOk' : 'defeatOk');
  const subtitle = m.subtitle ? `<p class="br-target">${m.subtitle}</p>` : '';
  return `<div class="br-card br-${m.tone}" data-battle-result="${m.tone}" role="document" aria-label="${b.banner} ${m.title}">`
    + `<header class="br-banner">`
    + `<span class="br-banner-icon" aria-hidden="true">${b.icon}</span>`
    + `<div class="br-banner-text"><span class="br-kicker">${b.kicker}</span><strong class="br-banner-title">${b.banner}</strong><span class="br-banner-sub">${m.title}</span></div>`
    + `</header>`
    + `<div class="br-body">${subtitle}${rewards}${notes}${summary}</div>`
    + `<div class="br-actions"><button type="button" class="bigBtn br-confirm" id="${confirmId}">확인</button></div>`
    + `</div>`;
}
