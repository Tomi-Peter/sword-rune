# Sword & Rune — 스토리보드 v2 충돌 최소화 및 구현 전 QA 보고서
**기준일:** 2026-12-31 KST  
**판정:** **설계 조건부 PASS / 실제 구현·독립 QA NOT_TESTED** (A6/A7 사용자 추가 해금 및 안내·출석 순서 반영)  
**동봉 원문:** `STORY_EARLY_STORYBOARD_V2_20261231.md`  
**작업:** 대본과 기술 설계를 동시에 개정. 기존 v1 유지. 코드/에셋/워크플로 수정 0건, GitHub 쓰기·병합·배포 0건. Production Freeze(30698300)는 변경하지 않았다.

## 1. 결론
v1의 정적 분석에서 확인된 대본과 현행 콘텐츠 간의 불일치를 기존 적·NPC·지역·전직·전투 이벤트로 정리했다. 단순 해금 안내형 튜토리얼을 "꺼진 등대 → 룬의 흔적 → 동료와 단서 공유 → 협곡에서 첫 장 결말"의 연속적인 서사로 개편했다.

### 핵심 설계 원칙
- 몬스터/보스/지역/퀘스트/스킬/전직/맵의 실제 구현을 대본에 억지로 맞추지 않는다. 대본을 실제 시스템에 맞춘다.
- v2와 v1의 차이는 이번 사용자 요청에 따른 기획 개정안으로 관리하며 v1 원본 자체를 수정하지 않는다.
- 스토리 라인, 선택지, 상태 전이는 사용자가 확정한 후 구현 담당자가 그대로 소비한다. 데이터 퍼블리시나 화면 합성만으로 기능 PASS라고 선언하지 않는다.
- 기존 레벨 해금 규칙의 변경은 사용자가 요청한 동료 순서(솜이 튜토리얼 종료, 리아 Lv.20, 카이 Lv.30)에 한정한다. 초기 캐릭터/기본 스킬/일반 보상/경제·전투 상수는 유지하되 아래 2개 보장 보상 및 동료 자격 변화는 명시적 변경 후보로 기록한다.

## 2. 검토 근거
- [main AGENTS.md](https://github.com/Tomi-Peter/sword-rune/blob/main/AGENTS.md), blob `2c0010072d48d5dd91aea0d2a1f5b4de8b43414f`: 필수 디자인·개발 계약, 9뷰포트, 실제 hit-test, 독립 QA와 Tomi의 범위/최종 승인 규칙.
- [main QA.md](https://github.com/Tomi-Peter/sword-rune/blob/main/docs/development-plan/QA.md), blob `4b43d7219af218cf6efc9776e04af29fc6717b41`: 기존 이슈/테스트 ID·T01~66·Phase 7 BLOCKED 유지. 이전 분석에서 연계 상세 QA를 검토했고 이번 개정에서 main 원문과 후보 소스를 재조회했다.
- [v1 스토리보드 원본](https://github.com/Tomi-Peter/sword-rune/blob/main/docs/development-plan/story/STORY_EARLY_STORYBOARD_V1_20261229.md), blob `abfac626a45e36b6cff6a44536c9ec64e4711f7c`.
- [Draft PR #36](https://github.com/Tomi-Peter/sword-rune/pull/36): 조회 당시 open/draft, 미병합, HEAD `3fd5c432775afd9189d4de73baa695ac24d501fc`, base `e12a3ee9507d6649c0f6d9eb77d4b498fd899481`. Phase B 후보일 뿐 최신 운영 승인/배포 버전으로 간주하지 않는다.
- 소스 고정: [main.ts](https://github.com/Tomi-Peter/sword-rune/blob/3fd5c432775afd9189d4de73baa695ac24d501fc/phase1/src/main.ts) blob `04b544bd8182a29131fa1e0ef78b8b0d4c7fe1ef`, [data.ts](https://github.com/Tomi-Peter/sword-rune/blob/3fd5c432775afd9189d4de73baa695ac24d501fc/phase1/src/data.ts) blob `b3cc0f975581f42ed473bc4f09c7d3f68bcebb90`, [domain.ts](https://github.com/Tomi-Peter/sword-rune/blob/3fd5c432775afd9189d4de73baa695ac24d501fc/phase1/src/domain.ts) blob `d72765974f05cf73ce359a901e81c2cce4306f8b`, [index.html](https://github.com/Tomi-Peter/sword-rune/blob/3fd5c432775afd9189d4de73baa695ac24d501fc/phase1/index.html) blob `c9b25be5ef7603e7d9af6f867c2aee17bc8bcd06`.
- 이전 통합 설계 보고서 `SWORD_RUNE_STORY_INTEGRATION_DESIGN_20261231.md`의 D01~D10 및 회귀 분석을 재사용하고 v2에 맞춰 구체화했다. Production Freeze 단축 SHA `30698300`는 이전 조회에서 422로 독립 확인되지 않았으므로 실제 운영 SHA와 동일하다고 주장하지 않는다. 기준점 재확인은 구현 담당 preflight에서 필수. 이 문서는 승인 결과나 기존 후보 상태를 변경하지 않는다.

## 3. 충돌 정리 매트릭스

**판정의 의미:** "설계 해소"는 v2 대본/이벤트 설계에서 불일치가 제거된 상태를 뜻하며, 실제 코드나 테스트가 PASS라는 의미가 아니다. 아래 항목 중 일부는 새 설계에 대한 승인이 필요하다.

| ID | v1 충돌·기존 사실 | v2 변경 및 방어 | 설계 판정 |
|---|---|---|---|
| C01 | Lv1 첫 적은 숲 고블린(Lv11)이 아니라 이끼 슬라임(Lv1). data.ts L14, L19. | `slime` 기존 POI 직접 탭·접근·실제 전투, 신규 적이나 강제 텔레포트 금지. | 설계 해소 |
| C02 | 기존 freshSave는 quest='talk'. 먼저 몬스터를 잡으면 hunt 카운터가 안 올라감. main.ts L353–379, L5470–5477, L6487–6493. | SC001에서 기존 리아 NPC 상호작용을 먼저 거치고 원래 콜백을 실행해 hunt로 진입. 스킵 시 기존 퀘스트를 미완료 상태 그대로 보존. | 설계 해소 |
| C03 | **추가 발견:** NPC 첫 대사에 초원 3마리, 실제 `HUNT_GOAL=30` (data.ts L440–445). 수치 불일치. | 첫 리아 대화 L04~06은 목표 수를 문장에 하드코딩하지 않고 기존 quest HUD를 참조한다. v2 원문 확정 후 최초 대화 텍스트만 교체. HUNT_GOAL·경험치 변경 0. | 설계 해소 |
| C04 | SC002 솜이 '합류했다' 대사가 SC004 실제 합류와 모순. 기존 솜이 Lv20/100G. | SC002는 초상과 말풍선으로 등장, SC004에서 실제 한 번 영입. 무료 보상으로 바꾸는 것과 조기 합류 타이밍은 경제·밸런스 변경 후보로 명시. | 조건부 (A1) |
| C05 | 몹 두 마리/HP 강제 감소, 약한 스킬 버튼 강조 및 클릭만 성공 처리. 실제 `dialogueOpen`이면 battle update 정지. | 인위적 HP/몬스터 변경을 없애고 다음 정상 전투의 수동 스킬 실제 발동 및 승리로 연결. 입력 대기 시 기존 ATB 흐름 복구 및 상관관계 확인. | 설계 해소/실행 필수 |
| C06 | `rollDrop` 아이템 확률 45%, 무기 보장 아님(domain.ts L105–109). | `sword1` 초원의 검 1개를 독립된 일회성 튜토리얼 안전 보상으로 지급(정상/skip 동일). 정상 드랍·XP·골드 계산 변경 없음. 실제 무기 UID 또는 기장착 확인. | 조건부 (A2) |
| C07 | 동료 스킬은 원래 역할 행동. 시작 유저 스킬도 이미 학습, '스킬 먼저 배우기'가 불필요한 SP 소비 유도. | C02 선택지를 "스킬 먼저 살펴보기"로 수정, 기존 hero→skill→실제 상세 확인. SP 소비 없음. 동료 스킬 신규 해금 없음. | 설계 해소 |
| C08 | 고블린 왕 없음. 실제 `forestBoss` 숲의 고대 엔트 Lv13. Lv10은 안개숲 입장 권장 레벨. | 고블린 왕 대사/초상 제거, 실존 보스 이름·기존 숲 보스 최초 승리와 후반 컷 연결. 입장 선행 등대+Lv10, 사막 Lv20 조건 유지. | 설계 해소 |
| C09 | 리아는 이미 초원 NPC, 기존 레벨10/비용0G. 영입 직후 NPC 표시 숨김(main.ts L2242–2243). | Lv20 해금, 기존 첫 NPC 대화의 재회로 개편. `quest='done'` 및 lighthouseLit일 때 실제 영입. 그 전에는 pending으로 기존 NPC 퀘스트와 동일. 비용0 유지. | 조건부 (A3) |
| C10 | 카이 Lv30, 현행 설원 구조 힌트, 영입비용200G. 탑 실제 개방은 Lv80+plateau 보스. | Lv30 안전 필드에 카이 단서 컷. 설원 강제 구조/이동, 탑 개방 문구 제거. 실제 카이 영입은 기존 200G 및 유저 탭 유지(해금≠영입). 참가 여부에 따라 이후 파티 대사 조건부. | 조건부 (A4) |
| C11 | SC050 룬 균열 본체 적 ID 불명, 실제 Lv50 region canyon. 사막 개방은 forestBoss+Lv20 시점. | 실제 `canyonBoss` 협곡의 룬 거신 기준 Lv54 최초 필드 승리 후 단서 반전. 황혼 폐허 포털 정상 개방, 실제 진입 Lv60 유지. 더 높은 레벨에서 완료 가능. | 설계 해소 |
| C12 | 전직 강제/보스 강제 진행이면 비용/역할/레벨 경계 우회. | 기존 안내만, 전직은 유저 선택 Lv50/300G·Lv100/1500G. 부족/취소/이미 전직인 경우 정상 진행. 스토리와 보스의 전직 선행 조건 없음. | 설계 해소 |
| C13 | 룬 조각/지역 보상 정체 불명, skip에서 가짜 클리어·중복 지급 우려. | 룬의 흔적은 대사 속 단서(서사 상태)만. 실제 XP, 골드, 정수, 드랍, 보스·등대·포털은 기존 권위 이벤트만. 튜토리얼 보상 2종만 예외 영수증. | 설계 해소 |
| C14 | 인기능 모달과 게임 입력 경쟁, 일반 메뉴 변경 범위 확대 위험. | 기존 UI의 실제 버튼, 단일 scoped overlay, 대화와 행동 단계 분리, 출석/방치/전투 결과 등 기존 모달 실제 정산 우선. 뒤로/회전/스킵·새로고침 클린업. | 설계 해소/실행 필수 |
| C15 | tutorialDone만으로 후속 컷의 일회성·보상 정산·재개 판단 불가. 레벨 점프/클리어 후 보스 부재 가능. | 신규 시작 판별 플래그는 tutorialDone 하나, 별도의 최소 scene/receipt 기록만 추가. 임계값 >=, 저장 권위, already-cleared catch-up. pending 컷이 일반 진행을 막지 않음. | 조건부 (A5) |

**검토 결산:** 15개 설계 충돌 항목 중 **10개는 설계에서 해소**, **5개(C04/C06/C09/C10/C15)는 기획·데이터 계약 확정 필요**. 해소란 기술 위험이 없다는 뜻이 아니며 전체 실제 실행 결과는 NOT_TESTED. 새로운 적/지역·전직 시스템·탑 개방 변경 요구는 제거했다.

## 4. 승인할 최소 변경 계약 (별도 구현 승인 전 결정)

| 결정 | 권장 v2안 | 근거·대안 |
|---|---|---|
| A1 — 솜이 | 튜토리얼 정상 완료 또는 전체 skip에 무료 영입·기본 배치 1회. 사실상 기존 100G 영입 장벽이 이 신규 캐릭터에 대해 제거됨. | 시작 30G로 기존 100G 강제 시 튜토리얼 고착 가능. 수치·역할은 유지, 조기 파티 합류가 성장에 미치는 영향은 QA-041로 측정. |
| A2 — 첫 무기 | 기존 `sword1`(초원의 검, atk 6, 일반) 1개를 튜토리얼 보장 보상으로 추가. SC003 또는 전체 skip, 동일 onceKey. | 랜덤 드랍에 의존하면 진행이 막힐 수 있다. 이 설계는 일반 드랍 확률이나 보상량을 변경하지 않으나 초기 보유 아이템 수의 명시적 +1 변화임. 정상·skip 모두 동일 튜토리얼 보상; 정상 전투에서 추가 획득한 일반 드랍은 실제 플레이 차이. |
| A3 — 리아 | Lv20 해금 목표, 기존 초원 등대 퀘스트 완료 후 안전 시점에 0G 실제 합류. | 기존 NPC가 영입 시 숨겨지는 경로로 퀘스트 회귀를 방지. Lv20인데 등대 미완료면 '등대 퀘스트 완료 후 합류'로 표시; 기존 퀘스트를 수정하거나 완료 강요 안 함. |
| A4 — 카이 | Lv30 영입 자격, 설원 입장/시련의 탑 조건 추가 없음. 기존 200G 수동 영입 유지. | 기존 v1 성공 시 자동 합류를 실제 비용 보존 방식으로 좁힘. 즉시 무료 합류를 원하면 별도로 결정해야 한다. 영입 전에는 컷 초상만, 후속 조건부 대사 제외. |
| A5 — 저장 | tutorialDone 신규 시작 판정 + 최소 scene progress 및 일회성 보상 영수증을 기존 save에 추가. | 별도의 저장 백엔드나 마이그레이션 시스템은 만들지 않음. 이 기록을 허용하지 않으면 일회성/새로고침 안전 보장은 불가. 저장·온라인 권위 보존 필수. |

사용자 신규 요구(동료 순서)는 유지하면서 비용과 게임 상수의 변경을 최소화한 권고안이다. 특히 A1, A2는 v2 구현에 필요한 계획된 경제 변화로, 본 보고서 자체가 무상 영입·신규 보상 적용 또는 출시 승인이라는 뜻이 아니다.

### A6 — 사용자 추가 확정: 초반 오토·배속·방치 기능 해금 (2026-12-31)

기존 C01/C02 분기와 사용자 추가 요구의 충돌을 방지하는 별도 계약이다. 기존 A1~A5 승인 상태는 변경하지 않는다. 상세 규칙은 스토리보드 v2 §1.1을 권위 원문으로 삼는다.

| 항목 | 설계·충돌 방어 |
|---|---|
| 신규 시작 | 수동 전투, `autoHunt=false`, ×1. 소스에서 `autoBattle=true`가 별도로 초기화되어 첫 전투가 자동 진행될 위험이 있으므로 초기 수동 체험에서 자동 전투 결정을 억제한다. 자동사냥과 자동 전투 설정을 서로 혼동하지 않는다. |
| SC-004 | 장면 진입 시 기존 자동사냥 조작 가능. C01 실제 ON 확인과 C02 스킬 상세 확인 모두 진행 가능. 정상 완료·전체 skip에서 조작 권한 유지, 사용자 의도 없이 ON 금지. 새 저장 필드는 기존 storyProgress/설정과 중복하지 않게 최소화. |
| Lv.3 / Lv.10 | 기존 ×1/×2/×3 순환의 해금 상한 적용. ×1(1~2), ×1/×2(3~9), ×1/×2/×3(10+). 튜토리얼 수동 체험 동안 ×1 유지. 정상 종료/skip·레벨 점프·재접속 후 경계 재평가, 사용자 선택 저장 및 복원. 잠긴 값으로 직접 핸들러/저장값 우회 금지. |
| Lv.5 | 기존 방치 상자 보상 해금. UI·자동 오픈·수령·직접 호출의 일관된 조건 적용. 해금 전 누적의 기산 정책은 권장안(최초 해금 시각부터 계산)과 기존 경제 흐름을 대조 후 확정. 미수령/보류 스냅샷을 삭제하거나 중복 지급하지 말 것. 기존 오프라인 자동사냥 정산과 혼동 금지. |
| 시간 분리 | ×2/×3은 기존 전투 처리에만 적용. 출석 KST, 방치/오프라인 실제 경과, 스토리 탭·CSS 타이밍, 저장 타임스탬프에는 확대된 전투 dt 사용 금지. |
| 일정 | Phase B 디자인 적용 및 독립 QA 완료 이후 스토리 1차 러너·기능 해금 구현에서 함께 검증. 현재 PR #36 및 이전 후보, 운영 Freeze 변경 금지. |

읽기 전용 대조 기준: PR #36 HEAD `193a08cee56d7d9308b1e37795a46878062db710`, [main.ts](https://github.com/Tomi-Peter/sword-rune/blob/193a08cee56d7d9308b1e37795a46878062db710/phase1/src/main.ts). freshSave L367(`autoHunt:false, autoBattle:true`), battleSpeed L744(1), 배속 클릭 L3347–3349(이미 1→2→3→1), 전투 dt L6988, 방치 L2274–2327. 구현 시 최신 승인 SHA에서 재확인한다. 새 배속 엔진을 만들 필요는 없으며 기존 경로에 일관된 자격 검사를 추가하는 최소 변경 설계다.

### A7 — 사용자 추가 확정: 기능별 비강제 안내 및 최초 출석 자동 오픈 순서 (2026-12-31)

스토리보드 v2 §1.2의 추가 요구를 기존 scene data/runner와 기존 UX에 연결한다. A6 실제 해금(자동사냥, ×2/×3, 방치) 및 A1~A5 상태는 변경하지 않는다.

| 충돌 위험 | 최소 변경 방어 |
|---|---|
| 초반 메뉴가 과밀하거나 안내 때문에 기존 기능이 잠김 | SC-001 기본 공격·물약, SC-002 스킬, SC-003 가방·장착, SC-004 완료 후 자동 장착, Lv5 강화, Lv10 분해를 기존 화면/행동의 비강제 안내 ID로 연결. 자동 장착·강화·분해에 새 레벨 잠금이나 비용 규칙을 만들지 않는다. SC-003 기장착 및 기존 autoEquip 성공 경로 보존. |
| 알림 중복·다중 레벨업·저장 복원 | 기존 storyProgress에 안정 ID의 안내 seen/skipped 기록을 필요 최소한으로 재사용. 권한 자격과 안내 상태를 분리; 안내만으로 스킬/장비 변경, 골드·재료 소비, 일괄 분해 금지. 실제 동작은 기존 핸들러와 명시적인 사용자 입력에 의존. 이미 본 안내/전체 skip은 강제 재생하지 않는다. |
| 첫 접속 출석 자동 오픈이 SC-001을 가림 | 신규 `tutorialDone=false` 동안 기존 maybeOpenAttendance의 자동 오픈 경로만 보류. 수동 출석 접근 및 기존 claim/KST/금액/보상 권위는 유지. 새 모달을 만들거나 기존 팝업을 열었다 강제로 닫는 방식 금지. |
| 자동 오픈 큐 소실·중복·KST 날짜 변경 | 완료/전체 skip을 정상 저장 후 안전 시점에 기존 maybeOpenAttendance를 재평가. 실제 표시 전 lastAutoOpenDate 소비 금지, 이미 표시/수령한 날짜 중복 금지. 자정이 지났으면 현재 날짜 규칙 적용. 기존 정산 보류 및 수령 영수증 보존. |
| 현재 UI 개편과 충돌 | 기존 HUD/공통 모달/가방/CSS 디자인과 운영 코드를 변경하지 않는다. 스토리 구현 이후 범위에만 포함. 기존 잠금·QA 규정은 A6 명시 변경 외 모두 유지. |

읽기 전용 대조: PR #36 `193a08cee56d7d9308b1e37795a46878062db710`, [main.ts](https://github.com/Tomi-Peter/sword-rune/blob/193a08cee56d7d9308b1e37795a46878062db710/phase1/src/main.ts): 기존 claim L2337, maybeOpenAttendance L2412–2420, 팝업 큐/hideModal L2813–2835, 퀘스트 수동 출석 버튼 L4021–4027. 최신 승인 소스에서 구현 시 재확인한다. 기존 일일 보상 정책은 변경하지 않는다.

## 5. 최신 소스 기준 재사용 목록

| 기능 | 고정 후보 소스 위치 | 계약 |
|---|---|---|
| 타이틀 진입 | main.ts L3257–3266 | sr:entered가 title-on을 제거하기 전 발생하므로 월드·저장·타이틀 실제 종료와 기존 모달 안전 시점까지 기다림 |
| 대화 | main.ts L5446–5466, index.html #dialogue | 기존 textContent, dlgName/dlgText/dlgNext, 사운드와 일반 NPC 콜백 호환. 기존 말풍선만 확장. |
| NPC 퀘스트/등대 | main.ts L5467–5485, L5554–5567 | 실제 interact()에 데이터 대사 연결, talk→hunt 및 light→done 처리/등대 XP 6,500/포털 규칙 보존 |
| 월드·접근 | main.ts L2055–2064, L6890–6928, L6989–7047 | canvas 탭이 이동 목표→근접 전투로 이어짐. 기존 이동/접근 경로 사용, 좌표 강제·합성 클릭 금지. |
| 스킬 | main.ts L3319–3335, L5937–5948, L6034 이후 | 기존 비기본 액티브, MP·쿨다운 검증/수동 큐→실제 발동 확인. user origin token으로 자동 발동과 구별. |
| 보상·장비 | main.ts L4769–4790, L4851–4858, L6439–6506; domain.ts L105–109 | 기존 makeItem과 실제 UID/equipped.weapon, autoEquip 미리보기·적용. 보상 정산 후 success event. A2 이외 보상 계산 변경 없음. |
| 오토 | main.ts L2815–2833 | save.autoHunt와 autoBattle은 별도, temporary pause는 저장 토글과 분리 |
| 파티 | data.ts L420–426; main.ts L2229–2244, L5056–5124, L6233 이후 | 일관된 실제 영입 승인·비용·배치·HP/역할 처리. unlock gate/힌트/UI/수동 영입 가드를 동일 의미로 동기화. |
| 지역·전직 | data.ts L139–142, L456–490; domain.ts L234 이후/L342–350; main.ts L4285–4297, L4015/L4084 | 기존 Lv·골드·등대·필드 보스 조건, 탑 Lv80+plateau 보스 보존. |
| 저장/서버 | main.ts SaveState/freshSave/migrateSave L305–435, loadSave L517–531, persist L1081 이후, characterSnapshot L5130–5139 | LS/IDB/기존 권위 저장을 그대로 사용, online.ts 검증/라운드트립 필드 보존 필요 여부만 검토. |
| 스포트라이트·선택지 | 현재 완성된 별도 장면 러너/koSpot/koSkip/다중 분기 기능 없음 | 최소 신규 UI·러너만 작성, 기존 버튼의 실제 대상과 기능 재사용. |

## 6. 데이터 및 이벤트 설계 (개념 스키마, 코드를 새로 작성한 것이 아님)

| 항목 | 정의 |
|---|---|
| sceneId, segmentId | SC-001…SC-050 고정 ID. SC-010/050은 pre/post 독립 segment; 재생/스킵/보상은 별도 영수증. |
| trigger | `all/any` 등록 조건의 식. new_start, tutorial_pending, story milestone, level_at_least, region_entered, owned_field_boss_clear, safe_checkpoint. |
| line | 동봉 v2 파일의 stable lineId + 화자 + 텍스트를 그대로 사용. 화자 표시 optional, allowlisted portraitKey, showIf(실제 영입 조건)만 허용. |
| steps | cue, line, choice, await_action, await_event, complete. `action`은 actual command/result, reward는 등록된 한정된 action ID. |
| chapterGroup | tutorial / level_arc 구분. tutorial은 순차; level_arc의 미충족 선행 컷 때문에 다른 정상 해금이 지연되지 않도록 queue 분리. |
| grantRefs | `starter_sword_once`(A2), `somi_recruit_once`(A1), `ria_recruit_once`(A3), `kai_story_eligible_once`(A4). 기존 일반 정산은 호출 중복 없이 실제 receipt 참조. |
| skip | tutorial whole skip / individual level segment skip. 이미 완료된 grant는 멱등. decline/skip은 전직·카이 유료 영입을 실행하지 않음. |
| resume | idempotent saved state, currently eligible conditions, active step/correlation. stale callbacks 무효화. missing target/retry/skip 경로 명시. |

### 전체 장면의 데이터 매핑 (원문 대사는 동봉 파일의 stable ID 참조)
| ID | 단계 데이터 | 권위 조건/완료 이벤트 | 보상/권한 |
|---|---|---|---|
| 001 | L01–03 → existing_ria_interact → L04–06 → field.slime | 기존 talk→hunt callback 및 지정 field battle 승리 완료 | 기존 전투 정산만 |
| 002 | L01–03 → next_meadow_battle → battle.manualSkill | 수동 사용자의 실제 non-basic skill 실행 및 해당 승리 | 기존 전투 정산만 |
| 003 | starter reward → L01–02 → nav.bag → inventory.item → equip/verify | 실제 저장된 유효 weapon UID / 기장착 확인 | starter_sword_once |
| 004 | L01 → C01/C02 → auto_hunt/hero.skillTab.detail → L02–03 | 실제 환경 설정 ON 또는 기존 스킬 상세 확인. 정상 종료 후 persist | somi_recruit_once + tutorialDone |
| 010/pre | L01–03 | 실제 forest entry, lighthouseLit, level>=10, 미클리어 | 없음. 후반과 독립 완료 |
| 010/post | L04–05 | 실제 forest 최초 field clear 또는 저장 권위 기록 | story clue 기록만; 기존 보상 재실행 없음 |
| 020 | L01–04 | level>=20, quest done/lighthouseLit, safe field | ria_recruit_once(기존 cost=0) |
| 030 | L01–05 | level>=30, safe field | kai_story_eligible_once; 실제 영입비용은 기존 user action |
| 050/pre | L01–04 | level>=50, safe field, L03/L04 영입 조건부, existing career UI 안내 | 없음; 전직 선택/결제 없음 |
| 050/post | L05–09 | 실제 canyon 최초 field clear 또는 저장 권위 기록 | chapterComplete, 기존 지역 보상 재실행 없음 |

### SC-004 선언형 예시
```yaml
sceneId: SC-004
trigger:
  all: [tutorial_pending, SC-003_completed, safe_checkpoint]
steps:
  - {id: question, type: line, ref: SC-004/L01}
  - id: preference
    type: choice
    options:
      - {ref: SC-004/C01, next: auto}
      - {ref: SC-004/C02, next: skill}
  - id: auto
    type: await_action
    target: hud.autoHunt
    success: actual_autohunt_on_or_already_on_ack
    next: farewell
  - id: skill
    type: await_action
    target: hero.skillDetail
    success: actual_user_skill_detail_visible
    route: [nav.hero, hero.skillTab, hero.skillDetail]
    next: farewell
  - id: farewell
    type: lines
    refs: [SC-004/L02, SC-004/L03]
    next: finish
  - id: finish
    type: complete
    grants: [somi_recruit_once]
    setMilestone: tutorialDone
skipPolicy: tutorial_whole_skip_once
```
예시의 target/success/condition 이름은 실제 구현에 새로 등록해야 하는 의미적 데이터 계약이며 현재 소스에 완성되어 있다고 주장하지 않는다. `lines` 그룹은 같은 순서의 line steps로 정규화 가능. 텍스트는 textContent, 문자열 eval/임의 selector/임의 save mutation 금지. 대본/선택지/분기/조건/등록된 보상·target을 검증하여 미확정 ID가 있으면 후보 빌드를 실패시키는 방식 권고.

## 7. 멱등 저장/충돌 방어 상세 계약

### 7.1 저장과 동료
- `tutorialDone`은 새 시작 판별만 사용. 이후 `storyProgress`에 데이터 버전, segment별 completed/skipped, 선택, 필요 active cursor/UID, grant receipt. `onceKey` 예: `story/starter_sword/v1`, `story/somi_recruit/v1`, `story/ria_recruit/v1`. 대사 버전이 올라도 같은 보상 중복 지급 금지.
- 지급/영입/보상 영수증/완료 상태는 기존 저장 권위의 동일 변경 단위에서 처리. 이미 지급된 보상은 다시 지급하지 않음. 실패 후 성공 표시 금지. 구세이브 호환 부담 없음에 따라 광범위한 일괄 migration 금지. 개발 fixture·다중 탭·서버 저장/복원에서 storyProgress 보존 확인.
- 솜이는 완료 이전에 수동 Recruit가 우회로가 될 수 없게 story gate 필요. 리아는 Lv20 도달 및 등대 완료까지 기존 NPC 유지. 카이는 Lv30 해금 시 스토리 컷이 UI 모달로 인해 지연되더라도 무기한 막지 않는다; 안전 시점 재평가. 기존 영입된 동료의 상태를 롤백하지 않는다.
- 파티 이미 최대 인원인 예외 fixture에서는 추가 영입이 배치 상한을 초과하지 않아야 한다. 실제 recruited/deployed는 기존 파티 규칙에 따라 처리하고, 사용자가 배치를 해제한 동료를 스토리 재생 때문에 강제로 배치하지 않는다.

### 7.2 스토리와 기존 모달/오토
- 타이틀/로그인/서비스워커 업데이트/방치 정산/출석/기존 NPC/전투 결과/아이템 상세 모달의 처리 순서를 빼앗지 않는다. dialogueOpen과 modalOpen의 배타 소유권, 실제 행동 단계만 허용.
- 스토리 대화의 자동사냥 일시 중지 자체는 세이브의 autoHunt 값을 수정하지 않음. C01은 실제 유저의 ON 의도를 영속 저장, 이미 ON이면 다시 끄지 않음. C02는 기존 환경설정 유지. 전투 autoBattle은 사용자 기존 설정 유지, 수동 스킬 튜토리얼 단일 동작에서만 자동 결정을 일시적으로 억제.
- A7은 위의 기존 모달 순서 계약에 대한 사용자 승인 신규 튜토리얼 예외이다. 출석 자동 팝업만 SC-004 완료/전체 skip 후 안전 시점으로 미루고, 수동 수령·KST 보상 규칙·실제 정산 스냅샷은 보존한다. 안내 ID는 기능 자격과 분리하여 기존 storyProgress에 최소한으로 기록한다.
- A6의 신규 첫 수동 전투 및 SC-004 해금 가드는 위의 기존 사용자 설정 보존 계약에 대한 명시적 신규 시작 규칙이다. Lv.3/5/10 검사 및 미해금 상태는 재접속·다중 레벨업·정상/skip에서 일관되어야 하며 컷씬의 일시 중지와 분리한다. 사용자 선택은 해금 범위 내에서 복원하고 미해금 값은 실제 적용하지 않는다.
- 결과 콜백은 현재 sceneId/battleId/저장 generation을 확인. 전투 중 대화로 ATB가 멈춘 상태에서 실제 skill 버튼을 눌러도 진행되지 않는 회귀 방지. click/queueSkill 수락과 실제 스킬 발동을 분리.

### 7.3 위치/레벨/보스/지역
- 실제 regionEntryAllowed 및 unlockedRegions를 기준으로 레벨/선행 보스·등대 상태 검사.
- Lv10 보스는 실제 숲의 고대 엔트 Lv13, Lv50 첫 장 결말은 실제 협곡 보스 Lv54. 이 장면을 재생하기 위해 캐릭터 레벨을 고정하거나 보스 수치를 조정하지 않는다. 필드 보스 클리어와 도전 모드의 동일 적 템플릿 구별.
- Lv20/30/50을 한 번에 도달해도 안전한 컷만 큐에 넣어 언급 가능한 동료/기존 선행 조건을 확인. 보스 이미 처치/모달 닫기/후행 장면 미표시 등은 saved 권위 상태로 복구; 동일 승리·보상 이벤트 재실행 금지.
- 새로운 재화(룬 조각 인벤토리), 전직 해금, 지역 해금, 탑 해금, 지도 마커 추가 없음.

## 8. 작업 분할 및 영향 범위 (제안, 미구현)

| 단계 | 주요 작업 | 예상 코드 영향 | QA |
|---|---|---|---|
| 1차: SC001~004 | v2 대사·씬 매니페스트, 기존 대화 시트/스포트라이트/분기/스킵, NPC 퀘스트 시작, 실제 필드·스킬·가방 이벤트, starter 보상/솜이 | 신규 story data/runner/view CSS, main.ts 이벤트·저장·기존 NPC 텍스트 연결, index.html 최소 확장, data/domain 동료 승인 gate 필요 시, 기존 오토·배속·방치 자격/설정 경로 최소 연결(A6), 안내 ID 및 출석 자동 오픈 보류/재평가 최소 연결(A7), 기존 테스트 추가 | Level 1·2, 저장·보상·동료 관련 Level 3 교차 회귀 |
| 2차: SC010~050 | 레벨·지역·최초 필드 보스 pre/post, 리아·카이, 전직 안내와 제1장 결말 | 1차 러너/스키마 재사용, 데이터 추가, 레벨/지역/전직/영입 성공 이벤트 최소 연결, data.ts unlockHint/gate 통일 | Level 1·2 및 전체 Level 3 |
| 통합 검증 | 기존 Phase B와 안정화 후보 회귀, 실기기·독립 QA, 증거 제출 | 기준/승인 검증 문서 외 임의 변경 금지 | 최종 Tomi 통합·별도 운영 승인 필요 |

예상 작업량: 1차 구현 18~28인시 + 자체/대상 QA 12~20인시, 2차 구현 12~20인시 + QA 8~14인시(초벌 추정, 실제 개발 환경·결함·승인·독립 QA 및 실기기 추가 시간 별도). 새 보스/아트/지역 제작을 제거한 안이므로 기존 엔진 교체 일정은 포함하지 않는다. 기존 Phase B 작업이나 현재 진행 중인 PR의 순서/범위를 앞지르지 않는다.

## 9. QA 체크리스트 (설계 단계에서는 모두 NOT_TESTED)
아래 Level 1~3은 이 작업의 제안 분류이며, 기존 QA.md의 T01~66, 필수 9뷰포트, 독립 QA/출시 게이트를 대체하지 않는다. 실제 결과 작성 시 원래 QA ID에 연계, 중복 이슈 생성 금지.

### Level 1 — 데이터·저장·도메인
- [ ] v2 고정 원문 모든 lineId/choiceId 중복·누락 0, 정확 문자열, 조건부 화자 필터, 분기 합류와 끝점 검증.
- [ ] 의도한 8개 SC ID 및 SC010/050 pre/post의 안정 ID; 미등록 event/target/grant 거부; 이미 클리어 상태에서 후반 한 번.
- [ ] freshSave tutorialDone false/완료 true, normal/skip/retry 각각 동일 보상 영수증 1회, 기장착 무기 선택/실제 UID 검증, 새로고침 후 중복 0.
- [ ] 1/10/20/30/50, 임계 레벨 직전·초과·다중 점프; safe_checkpoint, NPC quest talk/hunt/boss/light/done, IDB/LS/서버 상태 복원.
- [ ] 일반 전투 드랍/XP·골드·정수 수치 및 HUNT_GOAL은 비교 기준과 동일. A1/A2 승인 예외만 테스트에 분리 표시.
- [ ] field boss 권위 기록 vs 타워/도전 템플릿 구별, Lv49/50 299/300G, Lv99/100 1499/1500G, 탑 Lv79/80·plateau 선행, 지역 진입 제약 보존.
- [ ] 기존 동료 능력 및 파티 배치·HP·강화·AI 규칙 그대로, 초기 솜이/리아/카이 해금 문구 및 실제 행위 일치.

- [ ] A6: 새 캐릭터 자동사냥 OFF/수동 전투/×1, SC-004 C01 실제 ON 및 C02/전체 skip 비강제 ON; 재접속 중 SC-004 진행 복구.
- [ ] A6: 레벨 2→3, 4→5, 9→10 및 다중 레벨 점프에서 허용되는 배속/방치 보상만 액션·버튼·직접 호출로 접근. 정상/skip 후 레벨 기준 복구, 잠긴 값 우회 불가, 배속 선택 재접속 복원.
- [ ] A6: ×1/×2/×3에서 동일 실제 경과 시간·레벨·보상 fixture의 출석/방치 계산 일치, 기산 정책 승인 확인, 미수령/보류 보상 보존, 실제 수령 중복 0.

- [ ] A7: SC-001~004 및 Lv5/10 안내 순서, 기존 autoEquip/강화/분해의 실제 기존 조기 사용 가능, 안내 자체가 장착/강화/분해/아이템·재화 소비를 실행하지 않음. 이미 본 안내와 건너뛴 안내의 불필요한 재표시 0.
- [ ] A7: 신규 튜토리얼 중 출석 자동 오픈 및 lastAutoOpenDate 선소비 0. 정상 완료/전체 skip/리로드 후 안전 시점에 기존 자격대로 1회 표시. 기존 수동 수령, 일일 KST 롤오버, 이미 수령/표시, 모달 대기/정산 스냅샷 보존 및 중복 수령 0.

### Level 2 — 모바일 실제 조작/컷 흐름
- [ ] **360×674/360×730 우선 필수**, 추가 320×568, 360×740, 390×720, 390×844, 412×915, 430×932, 844×390. 동일 fixture·실제 렌더·touch hit-test. 첫 두 실제 주소창 상태는 다른 해상도로 대체하지 않음.
- [ ] 시작→리아 상호작용→실제 슬라임 전투→실제 수동 스킬 발동→초원의 검 또는 유효 무기 장착 확인→두 선택 분기 각각 정상 완료.
- [ ] 모든 튜토리얼 단계 전체 skip 및 레벨 각 segment skip, 보상 1회, 퀘스트·보스·포털·전직·유료 영입 비용 강제 적용 0.
- [ ] 사망·도주·부족 MP·스킬 cooldown·목표 화면 밖·이미 무기 장착·무기 상세 모달·autoEquip 미리보기 취소·실제 적용. 커서 고착 0.
- [ ] Lv10 등대 미완료/숲 미입장/이미 첫 보스 clear/정상 격파; Lv20 등대 미완료 및 완료/실제 리아 NPC, Lv30 Kai 골드199G/200G 및 충분/취소/미영입, Lv50 전직 미충족/취소/이미 전직 및 협곡 미진입/이미 clear.
- [ ] 출석/방치 정산/기존 NPC/결과/가방 모달 지연·연타·뒤로·화면 회전·리로드·가로/세로·주소창 접힘/펼침·200% 글꼴·5~30초 대기/복귀. 기존 실제 보상 사라짐 0.
- [ ] 44×44 CSS px 이상 실제 터치, 중심점 elementFromPoint와 실제 탭, 대상 변경 시 rect 갱신, 겹침/overflow/텍스트 잘림/콘솔 error/깨진 이미지/잔류 overlay 0. 승인 에셋 실제 currentSrc/해시 대조.
- [ ] 실제 동료 전투 참여, 솜이 support/리아 heal/카이 dps, 기존 역할/장비/스킬·버프 계산 주체 일치. 파티 수와 NPC 가시성 저장값 일치.

- [ ] A6: 동일 9뷰포트에서 초기 잠금 표시·실제 클릭 차단, SC-004 자동사냥 실제 입력, Lv.3 ×1↔×2, Lv.10 ×1→×2→×3→×1 순환과 버튼·실제 상태 일치. Lv.5 전 방치 자동 오픈/수령 제한, 해금 후 정상 정산과 보류/복원. 컷씬 동안 배속/오토가 대사·수동 체험을 방해하지 않음.

- [ ] A7: 동일 9뷰포트에서 기존 버튼·말풍선·팝업과 안내의 가시성 및 실제 터치, 닫기/스킵/회전/리로드 정상 복원. 첫 접속~튜토리얼 완료 전후 출석 팝업 시점 및 수동 수령 경로의 실제 조작 증거. 필드·전투·가방 입력을 막는 잔류 오버레이 0.

### Level 3 — 기존 전체 회귀/독립 QA/최종 승인
- [ ] 기존 117개 단위 테스트 및 guard 14개 자기 테스트/117개 기존 캡처 세트는 기존 기준 그대로(새 스토리 케이스 별도 집계). T01~66 전체 기존 계약 보존.
- [ ] QA-001(저장), QA-003/004/030/042(보상/오토), QA-011(퀘스트), QA-018(모달), QA-021/023/029(UI/전투 가림), QA-024/025(동료), QA-033(가방), QA-034/035(전투 상태/결과 경쟁), QA-036~040(직업·전직), QA-041/GP-007(성장·동료), REL-001 전수 회귀.
- [ ] 실제 기기(Android Chrome 주소창 2상태 포함), PWA 설치/오프라인/업데이트, 서버·온라인 저장 권위 및 기존 계정/데이터 보존, 라이프사이클 T59~61, 성장 페이싱 T30/31 비교.
- [ ] 후보 source/package SHA, 실제 접근 URL, 변경 파일 diff, 실제 실행 증거·전후 값, 원본 승인 디자인 비교 캡처, 테스트 JSON, 조작 영상, 브라우저 console/network 기록, 재현 절차와 FAIL/NOT_TESTED 별도 표시.
- [ ] Golden/성능 예산 미승인 상태를 독단적으로 해제하지 않음. 기존 기준 완화·실패 제외·자체 PASS를 독립 QA 승인으로 사용 금지.
- [ ] 미해결 P0/P1 0 및 필수 항목 PASS, 사용자 승인 원본 이탈 0. ChatGPT 독립 단계 판정, Tomi의 범위/최종 통합 및 별도 운영 배포 승인 전 git merge·gh-pages 배포 금지.

## 10. 최종 상태 보고

| 항목 | 현재 |
|---|---|
| 새 대본·장면별 기능 매핑 | 작성 완료 (사용자 검토안) |
| 실제 콘텐츠 불일치 분석 | 15건 정리, 설계 해소 10건/승인 계약 5건 |
| 에셋 계획 | 신규 이미지·영상·음원·맵 없음 |
| 실제 기능/빌드/에셋 렌더/실기기/Actions | NOT_TESTED |
| 기존 PR/Production Freeze/운영 배포 | 변경 없음 |
| 다음 단계 | v2 원문 및 A1~A5 확정, 추가 A6 해금 규칙·A7 안내 및 출석 순서·방치 기산 상세 확인 → Phase B 완료·승인된 구현 기준 SHA 확인 → 1차 구현 → 독립 QA → 2차/최종 회귀 |

### QA 상세 링크
[모바일 플레이 QA](https://github.com/Tomi-Peter/sword-rune/blob/main/docs/development-plan/qa/reports/QA_MOBILE_PLAYTEST_20261227.md) · [모바일 회귀 QA](https://github.com/Tomi-Peter/sword-rune/blob/main/docs/development-plan/qa/reports/QA_MOBILE_REGRESSION_20261227.md) · [전직 QA](https://github.com/Tomi-Peter/sword-rune/blob/main/docs/development-plan/qa/reports/QA_CLASS_ADVANCEMENT_20261227.md) · [밸런스 QA](https://github.com/Tomi-Peter/sword-rune/blob/main/docs/development-plan/qa/reports/QA_GAMEPLAY_BALANCE_20261227.md) · [필드·전투 QA](https://github.com/Tomi-Peter/sword-rune/blob/main/docs/development-plan/qa/reports/QA_FIELD_BATTLE_RENDERING_20261228.md) · [전체 감사](https://github.com/Tomi-Peter/sword-rune/blob/main/docs/development-plan/qa/reports/QA_FULL_AUDIT_20261227_R105.md)

본 안은 대본 재작성과 충돌 완화에 대한 사용자 요청을 완료하기 위한 별도 기획·QA 산출물이다. 승인 디자인, 정식 배포, 기존 코드와 검증 체계를 바꾸는 권한이 아니다.

