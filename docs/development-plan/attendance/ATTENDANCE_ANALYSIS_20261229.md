# Sword & Rune 매일 출석 이벤트 분석·설계 (2026-12-29)

- 결산: **조건부 PASS** (구현 아님, 분석만)
- 스펙: main `docs/development-plan/attendance/ATTENDANCE_SPEC_20261229.md`
- 기준: develop `9875ed580d5bd36c2884ce3af4ed5fd1fd560153`, main AGENTS.md·docs/development-plan/QA.md 정독
- 승인 전 gh-pages 배포·Production Freeze(30698300) 변경 금지 준수, 구현 파일 수정 없음

## 1. 스펙 §4 접점 대조

| 지점 | 실제 develop | 판정 |
|---|---|---|
| `dailyKey()` | `domain.ts:265` 로컬 시간대 자정 (`getFullYear/getMonth/getDate`). 일일 퀘스트 리셋(`migrateSave` counters·`claimedQuests daily_` 제거), 현상금 일일(`syncEndgameResets` 3669행), 퀘스트 패널 문구 "자정에 초기화된다"가 전부 이 키 사용 | **건드리지 말 것.** KST 05:00으로 바꾸면 일일 퀘스트·현상금 초기화 시각이 함께 이동하고, 기존 세이브 `dailyDate` 불일치로 1회 강제 리셋이 발생한다. 출석 전용 `attendanceDateKeyKst05(nowMs)`를 `domain.ts`에 분리 신설 (`weekKeyKst` 656행의 `+9h-5h` 시프트 방식 재사용) |
| `weekKeyKst` | 월요일 05:00 KST. 시련의 탑·보스러시·레이드·현상금 주간이 사용 | 출석 키와 같은 시프트 규칙이라 시각 기준 통일 가능. 서로 다른 키라 상호 영향 없음 |
| 세이브 | `SaveState`(main.ts:279) optional 필드 패턴 확립 (`tower?·bossRush?·bounty?·raid?`), `migrateSave` 기본값 보정, `v:5` 유지. `migrateSave`의 `{...base, ...raw}` 스프레드라 `attendance`는 명시 코드 없이도 보존되지만, 손상값 방어를 위해 clamp 보정 1블록 필요 (`day` 0~7 정수, `cycle` ≥1, `lastClaimDate` 문자열) | 스펙대로 가능 |
| `online.ts` 보존 | `characterSnapshot()`(main.ts:4719)이 세이브 전체 스프레드, `validateCharacter`(online.ts:74)가 `{...c}`로 미지 필드 보존. 골드 상한 1조·정수 상한 1억 (스펙 §2의 "골드 10M·정수 1M"은 실제와 다름 — 보상 규모 판단에는 영향 없는 방향) | 로컬 시뮬레이션 기준 보존됨. 실서버(Supabase) 경로는 NOT_TESTED. 주의: 서버 세이브에 `attendance`가 없으면 `applyServerCharacter`의 `{...this.save, ...c}` 병합으로 로컬 값이 남아, 오래된 서버본을 불러와도 출석이 롤백되지 않는다 (장점이자, 기기 간 동기화 시 최신 판정 불가) |
| 소모품 | `CONSUMABLES`(data.ts:583) `hpPotion/mpPotion/hpPotionL` 존재. 상점 해금 레벨(mp Lv5, 상급 Lv20)은 구매 제한일 뿐 `potionUsable`은 보유 수량만 검사 | 지급·사용 가능. 단, Lv1에게 상급 물약이 들어가는 밸런스 체감은 결정 항목 |
| 모달 | `showModal(title, html, kind)` panel=전체 높이 / dialog=콘텐츠 높이, `#modalBody` 스크롤. `hideModal`에 전투 결과 대기(`pendingResult`) 훅 존재 | 출석은 dialog 또는 panel 재사용 가능. 하단 고정 버튼은 스크롤 본문 안 `position:sticky;bottom:0`으로 구현해야 하며 가로 844×390에서 검증 필요 |

## 2. 자동 오픈 우선순위·수동 진입 제안

현재 부트 흐름: 타이틀 시작 클릭 → 650ms 후 `checkIdleSettlement()` (방치/오프라인 정산 모달). `checkIdleSettlement`은 `title-on` 가드로 타이틀 위 표시를 막는다. 대화는 `dialogueOpen` 플래그. 튜토리얼 전용 플래그(`tutorialDone`)는 develop에 아직 없다 (스토리 컷 미구현, `quest==='talk'` 토스트만 존재).

제안 우선순위 (스펙과 동일, 구현 지점 명시):
1. 타이틀 종료 전에는 열지 않는다 (`title-on` 가드 재사용).
2. 오프라인/방치 정산이 있으면 정산 먼저. 출석 자동 오픈은 정산 수령 핸들러 종료 시점과 타이틀 시작 타이머에서 `maybeOpenAttendance()`를 호출하는 큐 방식으로 연결한다. `hideModal` 전역 훅에 걸면 `pendingResult`와 순서 경합·재귀 위험이 있어 피한다.
3. `dialogueOpen`·`modalOpen()`·전투 중이면 그 세션 자동 오픈을 포기한다 (다음 접속 또는 수동 진입). 단, 정산 ✕ 닫기(QA-042 보관) 후에도 출석을 열지는 결정 항목.
4. "하루 1회 자동 오픈"의 기록 위치: 메모리 플래그만 쓰면 같은 날 새로고침 시 재오픈된다. 엄격히 1회/일이면 세이브에 `attendance.lastAutoOpenDate` 추가가 필요하다 (결정 항목).

수동 진입 위치 비교:
- **퀘스트 패널 상단 버튼 (추천, 최소 변경·저위험):** `showQuestPanel`의 objectiveCard 아래·탭 위에 작은 배지 버튼 1행 추가. HUD 레이아웃 무변경, 하단 6메뉴 무변경, 320px 넘침 위험 낮음. 단점은 발견성이 낮음 (미수령 빨간 점을 버튼 안에 표시).
- 상단 HUD(`#topRight`): goldPill·미니맵·지역라벨·자동사냥 버튼 세로 스택에 1행 추가되어 필드 가림이 늘고, 승인된 HUD 레이아웃 변경에 해당해 Design Freeze 관점에서 별도 승인 필요. 비추천.

## 3. 구현 단계

| 단계 | 파일 | 작업량 | QA |
|---|---|---|---|
| 1A 로직·세이브·테스트 | `domain.ts`(일자 키 헬퍼·수령 판정 순수 함수·`ATTENDANCE_REWARDS` 상수), `main.ts`(SaveState·migrate 보정·수령 처리), 단위 테스트 | 반나절 | Level 2 (일자 경계 04:59/05:00 KST, 결석 누적, Day7→cycle, 중복 수령, 구세이브) |
| 1B UI·타이머·진입 | `main.ts`(패널 렌더·카운트다운·자동 오픈 큐·퀘스트 패널 버튼), `index.html`(최소 CSS, B안 토큰) | 반나절~하루 | Level 2 (360×674·360×730 필수, 320px·844×390 넘침, 버튼 ≥44px, 모달 겹침) |

최종 통합 후보에서만 117조합 회귀 (중간 후보 반복 금지 원칙).

## 4. 회귀·충돌 위험과 방어

- **시간대 변경:** 출석 키를 KST 고정 시프트로 계산하면 기기 시간대 변경에 무영향. `dailyKey`와 분리하므로 일일 퀘스트 기존 동작 불변.
- **기기 시계 조작:** 날짜를 앞당기면 조기 수령 가능 (기존 일일 퀘스트·현상금과 동일 수준의 위험). 단, `todayKey > lastClaimDate` 문자열 비교 가드를 넣으면 시계를 되돌리는 방식의 반복 수령은 차단된다. 서버 시간 검증은 범위 밖으로 명시 권장.
- **중복 클릭/다중 탭:** 수령 핸들러 진입 시 버튼 즉시 비활성 + 핸들러 안에서 `lastClaimDate` 재검사 (기존 `idleClaim` 토큰 패턴과 동일), 지급·날짜 기록·`persist()`를 한 번의 세이브 변경으로 처리. 다중 탭은 기존 revision/storage 채택 구조가 방어.
- **기존 세이브:** optional 필드 + migrate clamp로 무손실. `v:5` 유지.
- **모달 겹침:** 자동 오픈 큐 + `modalOpen/dialogueOpen/title-on` 가드. 카운트다운 `setInterval`은 모달 닫힘 시 반드시 해제 (타이머 누수·닫힌 DOM 갱신 방지).
- **320px/가로:** 3열 격자는 320px에서 칸 약 93px로 가능. 가로 844×390은 모달 본문 스크롤 + sticky 하단 버튼으로 대응, 실측 검증 필요.
- **Day 7 경계:** `day=7`이고 다음 날이면 열 때 Day 1·cycle+1로 정규화하거나 수령 시점에 전환. 어느 쪽이든 표시(진행 막대 0/7 vs 7/7)와 수령 대상이 어긋나지 않게 단일 함수로 판정.
- **보상 규모:** 주 17,000G·정수 550은 무한심연 마일스톤(40,000G+) 대비 소액으로 후반 밸런스 영향 미미. 초반 체감은 큼.

## 5. 결산과 결정 항목

**조건부 PASS.** 스펙 접점은 실제 코드와 대체로 일치하고, `dailyKey` 분리만 지키면 기존 시스템 무변경으로 구현 가능하다.

Tomi 확정 필요:
1. 보상 수치 §2 표 확정 여부 (특히 상급 물약 조기 지급 수용 여부)
2. 수동 진입 위치: 퀘스트 패널 버튼(추천) vs 상단 HUD (HUD는 디자인 승인 필요)
3. 자동 오픈 1회/일 기록을 세이브에 남길지 (`lastAutoOpenDate`), 세션 단위로 충분한지
4. 정산 ✕ 닫기 직후 출석 자동 오픈 여부, 전투·대화 중 세션 자동 오픈 포기 수용 여부
5. 구현 기준 SHA (PR #22 통합 전/후)
