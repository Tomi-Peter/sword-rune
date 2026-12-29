# Sword & Rune 초반 인터랙티브 스토리 컷 — 분석·설계 (구현 전)

- 기준: main `db5e25dfbc7d9fb4fecea3a619992c3bad8cf2aa`의 `AGENTS.md`, `docs/development-plan/QA.md`, 스토리보드 v1(`STORY_EARLY_STORYBOARD_V1_20261229.md`, blob `abfac626`)
- 코드 기준: 스토리보드 근거 스냅샷 develop `9875ed58` 계열 로컬 통합 후보 소스(`phase1/src/main.ts`, `data.ts`, `domain.ts`, `phase1/index.html`)를 대조. PR #22 후보 `f3a16cd`와 동일 파일이 겹치므로 구현 착수 시 기준 SHA 재고정 필요.
- 이 문서는 분석·설계만이다. 대사 신규 작성 없음, 구현 파일 수정 없음, gh-pages 배포 없음, Production Freeze(30698300) 변경 없음.

## 0. 결산: 조건부 PASS

최소 변경으로 가능하다. 단, 아래 4개 조건이 승인·확정되어야 한다.

1. **동료 해금 레벨 변경 승인**: 현행 리아 Lv10 / 솜이 Lv20 / 카이 Lv30 → 대본안 솜이 Lv1(튜토리얼 완료) / 리아 Lv20 / 카이 Lv30. `data.ts` COMPANIONS 3건(unlockLevel·unlockHint·cost) + 파티 패널 문구 + 밸런스(초반 화력·회복 부재 구간) 영향 승인 필요.
2. **대본-데이터 불일치 5건 처리 승인**: 스토리보드 §5 표 그대로(숲 고블린→이끼 슬라임, 고블린 왕→숲의 고대 엔트, 시련의 탑 문구 삭제 등). 대사 수정은 ChatGPT/사용자 몫이며 Muse가 임의 수정하지 않는다.
3. **보상 수치 확정**: 튜토리얼 완료 보상, SC-002 첫 무기 드랍 보장 여부, SC-010 룬 조각 토스트의 실보상 유무가 대본에 수치로 없다. 보상 지급 코드(rewards)는 스키마에 자리만 만들고 수치는 승인 후 채운다.
4. **강조 대상 실제 조작의 완료 판정 규칙 승인**: 스킬 사용·장착·자동사냥 ON·몬스터 탭 전투 진입을 각각 어떤 이벤트로 완료 처리할지(아래 §3 awaitAction) 확정 필요. 특히 SC-003 장착은 가방 모달을 여는 순간 컷 오버레이와 모달이 겹치므로 순서 규칙이 필요하다.

조건이 충족되면 신규 코드는 씬 러너 1개 + 데이터 파일 1개 + 오버레이 DOM 2개로 제한되고, 기존 대화 시트·모달·전투·자동사냥 가드를 재사용한다.

## 1. 현재 코드 조사 — 재사용 vs 신규

### 1.1 재사용 가능 (이미 있음)

| 요소 | 위치 | 상태 |
|---|---|---|
| 대화 시트 | `index.html` `#dialogue/#dlgName/#dlgText/#dlgNext`, `main.ts dialogue(lines, onDone)` | 이름+본문+다음/확인. 시트 탭 진행은 없음(버튼만) |
| 대화 모드 가드 | `dialogueOpen`, `body.dialogue-on` | 이동·전투·자동사냥·상호작용 정지, 퀘스트 칩·상호작용 버튼 숨김. 컷씬 잠금으로 그대로 사용 |
| 모달 | `showModal()/closeModal()/modalOpen()` | 가방·캐릭터·동료 패널. 컷 중 열림 순서만 제어하면 됨 |
| 초상 에셋 | `comp-somi/comp-ria/comp-kai/hero-*/boss-*` webp, `main.ts` import 맵 | DOM `<img>` 재사용 가능. 단 HUD lite 팩 경유 여부와 디코딩 시점 확인 필요(로딩 후보 f3a16cd의 on-demand 팩과 충돌 주의) |
| 강조 대상 DOM | `.skillBtn#skill-<id>`, `[data-nav="bag"]`, `#autoHuntHud`, `[data-nav="hero"]` | 전부 안정적인 id/속성 존재. 스포트라이트 구멍 좌표 계산만 신규 |
| 자동사냥 토글 | `toggleAutoHunt()`, `save.autoHunt`, `syncAutoHuntHud()` | 컷 시작 시 끄고 종료 시 복원은 상태 저장 1변수 |
| 동료 해금 판정 | `domain.ts companionUnlocked(level, unlockLevel, recruited)`, `data.ts COMPANIONS` | 레벨 숫자만 바꾸면 판정 로직 무변경. 영입은 현재 파티 패널 수동 영입(cost 골드) |
| 레벨업 지점 | `gainExp()` 호출 8곳(전투 보상 6076, 퀘스트 3186, 오프라인 2134/2223, 등대 5193, 마일스톤 952, 던전 6194/6254) | 단일 훅이 없음. 레벨 트리거는 각 지점 수정이 아니라 **주기 검사(poll) 또는 persist 직후 검사**로 모으는 것이 최소 변경 |
| 전직 | `ADVANCE_LEVEL=50`, 캐릭터 패널 `classCta` | 컷은 안내만, 전직 실행은 기존 동선 유지 |
| 시련의 탑 | `towerOk = clearedBosses.plateau && level>=80` | Lv30 컷과 무관. 대본 문구 삭제만 필요 |
| 비네트·지역 배너 | `#vignette`, `#regionBanner` | CSS 연출 재사용 |
| 토스트 | `toast()` | 보상·합류 알림 재사용 |

### 1.2 새로 만들 최소한의 것

| 신규 | 형태 | 비고 |
|---|---|---|
| 씬 러너 | `phase1/src/story-runner.ts` (신규 1파일) | 큐, 단계 진행, 선택지, awaitAction 대기, 건너뛰기, 완료 보상 지급 호출, 재진입 방지 |
| 대본 데이터 | `phase1/src/story-data.ts` (신규 1파일) | §2 스키마의 SC-001~050 데이터. 대사 원문 그대로 |
| 스포트라이트 오버레이 | `index.html` `#koSpot` 1개 + CSS | 전체 어둡게 + 대상 rect 구멍(box-shadow/clip-path), 대상 탭 통과 |
| 건너뛰기 버튼 | `index.html` `#koSkip` 1개 + CSS | 44×44, 상시 노출 |
| 대화 시트 확장 | `#dialogue` 안에 초상 슬롯·선택지 줄 DOM 추가, 시트 전체 탭 진행 | 기존 위치·폭·톤 유지, 디자인 변경 아님(승인 시안 필요) |
| 세이브 플래그 | `SaveState.tutorialDone?: boolean`, `storySeen?: string[]` | 신규 오픈 전이라 마이그레이션 부담 없음. `freshSave` 기본값 + `migrateSave` 기본값만 |
| 트리거 검사 호출 | `main.ts` 2~3곳(게임 진입 직후, persist/레벨 변동 후 검사 함수 1개 호출) | gainExp 8곳 개별 수정 회피 |

없는 것 확인: `tutorialDone`, 씬 러너, 스포트라이트, 선택지 UI는 현재 코드에 없다(grep 0건).

## 2. 데이터 스키마 초안

대본을 그대로 붙여넣으면 굴러가도록, 장면=데이터, 진행 규칙=러너로 분리한다. 새 장면 추가 시 코드 수정 없이 데이터 항목만 추가한다.

```ts
// story-data.ts
export type StoryTrigger =
  | { kind: 'newGame' }                                   // tutorialDone=false 진입
  | { kind: 'sceneDone'; sceneId: string }                // 앞 장면 완료 직후
  | { kind: 'level'; level: number; regionId?: string }   // 레벨 도달(+지역 진입 가능)
  | { kind: 'battleWin'; monsterId?: string; bossId?: string };

export type StoryAction =   // 유저 실제 조작 대기 (완료 판정 이벤트)
  | 'tapMonster'      // 강조 몬스터 탭 → 전투 진입
  | 'useSkill'        // .skillBtn 실제 사용 1회
  | 'equipItem'       // 가방에서 실제 장착 1회
  | 'autoHuntOn'      // #autoHuntHud 눌러 ON
  | 'openSkillPanel'; // 캐릭터 → 스킬 영역 열기

export interface StoryStep {
  speaker?: string;          // 없으면 내레이션(이름 영역 비움)
  portrait?: string;         // 기존 에셋 ID (comp-somi 등), 없으면 초상 없음
  text: string;              // 대사 원문 그대로
  effect?: 'fadeIn' | 'slideIn' | 'vignette' | 'banner' | 'runeTint';
  choice?: Array<{ label: string; goto?: string; awaitAction?: StoryAction; highlight?: string }>;
  highlight?: string;        // CSS 셀렉터: '.skillBtn', '[data-nav="bag"]', '#autoHuntHud'
  awaitAction?: StoryAction; // 있으면 이 조작 완료까지 다음 단계로 안 넘어감
}

export interface StoryScene {
  id: string;                // 'SC-001'
  trigger: StoryTrigger;
  steps: StoryStep[];
  rewards?: { gold?: number; essence?: number; itemId?: string; companionId?: string };
  setFlags?: { tutorialDone?: boolean };
  skippable: true;           // 건너뛰기 시 rewards·setFlags 동일 지급
}
export const STORY_SCENES: StoryScene[] = [ /* SC-001 ~ SC-050 데이터 */ ];
```

설계 원칙:
- **분기**는 `choice[].goto`(단계 인덱스/라벨)와 `awaitAction` 조합으로 표현. SC-004 두 선택지는 각각 highlight+awaitAction만 다르고 완료 처리는 공통.
- **완료 보상**은 장면 단위 `rewards`로 선언하고 러너가 1회만 지급. 건너뛰기도 같은 경로를 타서 보상 동일·이중 지급 방지(`storySeen`에 기록 후 지급, 순서 고정).
- **동료 합류**는 `rewards.companionId`로 표현하되, 실제 영입 상태 변경(recruited/deployed/cost 면제)은 러너가 기존 상태 구조를 그대로 쓴다. 파티 패널 수동 영입과 이중 경로가 되지 않도록, 컷 합류 후에는 패널에서 '파티 중'으로만 표시되어야 한다.
- **트리거 검사**는 러너의 `checkTriggers(save)` 한 함수가 담당: `tutorialDone=false`면 SC-001, `level>=N && !storySeen.includes(id)`면 해당 컷을 큐에 넣는다. 레벨업 지점 8곳을 건드리지 않는다.
- **큐 규칙**: 한 번에 하나, 모달 열림·전투 중·오프라인 정산 중에는 재생 보류 후 조건 해소 시 재생. 자동사냥은 시작 시 끄고 이전 상태 복원.

## 3. 충돌·회귀 위험과 방어

| # | 위험 | 방어 |
|---|---|---|
| 1 | 동료 해금 레벨 변경: 리아 Lv10→20이면 초반 회복 부재, 솜이 Lv1 합류면 초반 화력 상승. 파티 패널 `unlockHint`·cost(솜이 100, 카이 200) 문구와 컷 합류(무료?)가 어긋남 | 수치·문구 변경을 승인 항목으로 분리. 컷 합류 시 cost 처리(면제/유지) 확정 후 데이터만 수정. 밸런스는 시뮬레이션 수치와 함께 승인 |
| 2 | 리아 NPC 중복: 초원 NPC 리아(퀘스트 talk/hunt/boss/light)와 동료 리아 합류(Lv20)가 같은 인물. 합류 후 NPC 표시 규칙(`refreshFollowers`의 npc 숨김)은 recruited 기준이라 자동 처리되나, 퀘스트 미완료 상태로 Lv20 도달 시 NPC가 사라져 퀘스트 진행 불가 가능 | 합류 컷 발동 조건에 메인 퀘스트 단계 조건 추가 또는 NPC 숨김을 퀘스트 완료 후로 제한. 어느 쪽이든 승인 후 최소 수정 |
| 3 | 자동사냥 겹침: 컷 중 자동사냥이 몬스터를 잡아 레벨업·드랍·전투 진입이 컷과 동시 발생 | `dialogueOpen` 가드가 이미 전투·자동사냥을 멈춤. 컷 시작 시 autoHunt 끄고 종료 시 복원. 오프라인 정산 모달과 겹치면 큐 보류 |
| 4 | 레벨 트리거 누락/중복: gainExp 지점 8곳, 오프라인 정산으로 한 번에 Lv10→25 점프 시 SC-010·020 동시 발동 | 지점별 훅 대신 `checkTriggers` 주기 검사 + 큐 순차 재생 + `storySeen` 기록으로 1회 보장. 점프 시 순서대로 재생할지, 지난 컷을 건너뛸지 정책 승인 필요 |
| 5 | SC-003 가방 모달 겹침: 가방 강조 → 유저가 가방을 열면 모달이 뜨고 컷 시트·스포트라이트와 겹침. 장착 완료 판정은 `equipItem()` 성공 시점 | awaitAction 대기 중에는 시트 축소/숨김 + 스포트라이트 해제, 장착 이벤트 수신 시 시트 복귀. 모달 닫기(장착 안 함) 시 강조 상태로 복귀하는 규칙 필요 |
| 6 | SC-002 스킬 버튼: 전투 중에만 `.skillBtn` 존재. 컷이 전투 결과 창 위에 뜨면 버튼이 없을 수 있음 | 강조 단계 진입 전 전투 상태 보장(다음 전투에서 강조) 또는 버튼 존재 확인 후 단계 진행. 대본 연출 순서와 코드 상태의 정합을 구현 전 확정 |
| 7 | 전직 컷(SC-050)이 전직을 대신 실행하거나, 전직 비용·조건을 우회 | 컷은 안내+강조만. `classCta` 실제 클릭은 유저. 전직 후 보스전도 기존 퀘스트 동선 |
| 8 | 시련의 탑: 대본 문구와 실제 개방 조건(Lv80+별빛 고원 보스) 불일치 | 문구 삭제 승인 후 데이터 반영. 코드 조건 무변경 |
| 9 | 세이브: `tutorialDone` 없는 기존 세이브가 새 시작으로 오인돼 컷 재생 | 신규 오픈 전이라 부담 없으나, 마이그레이션 기본값은 `level>1 || quest!=='talk'`이면 true로 두는 방어 권장. QA 세이브 키 분리 유지 |
| 10 | 로딩 후보(PR #22 f3a16cd)와 파일 충돌: main.ts·index.html 동시 수정, 초상 에셋 on-demand 팩 로딩 시점 | 구현 기준 SHA를 PR #22 승인·통합 후로 고정하거나, 같은 브랜치에서 순서 작업. 초상은 컷 시작 전 프리로드 보장 확인 |
| 11 | 하단 내비 이탈: 컷 중 내비 탭으로 패널 열림 | 컷 중 내비 입력 무시(스토리보드 규격). 단 SC-003 가방·SC-004 캐릭터는 awaitAction 대상이라 예외 허용 목록으로 관리 |
| 12 | 117조합 회귀: 대화 시트 DOM 확장·오버레이 추가로 기존 화면 캡처 차이 발생 가능 | 컷 비활성 상태에서는 DOM 숨김·레이아웃 무변경 유지. 최종 통합 후보에서 117조합 + 신규 컷 테스트, golden 차이는 승인 절차로 처리 |

## 4. 단계별 범위·작업량·QA

QA Level 정의(제안): L1=단위/데이터 검증, L2=로컬 브라우저 실조작+360×674/360×730/390×844 캡처, L3=117조합 회귀+실기기+독립 QA.

| 단계 | 범위 | 수정 파일 | 작업량(추정) | QA |
|---|---|---|---|---|
| 1차 | 씬 러너+스키마+스포트라이트+건너뛰기+선택지, SC-001~004, tutorialDone, 솜이 합류 | 신규 `story-runner.ts`, `story-data.ts`; `main.ts`(트리거 호출·awaitAction 이벤트 연결·동료 데이터), `data.ts`(해금 레벨·힌트), `index.html`(오버레이 2개+시트 슬롯+CSS) | 중 (러너가 핵심, 데이터는 대본 전사) | L1 스키마/큐/보상 1회 지급 단위 테스트, L2 새 세이브 전 과정 실조작·건너뛰기 보상 동일·재시작 후 미재생 |
| 2차 | SC-010/020/030/050, 레벨 트리거, 리아·카이 합류, 전직 안내 | `story-data.ts` 데이터 추가 위주, `main.ts` 최소(지역/보스 조건) | 소~중 (1차 러너 재사용, 신규 코드 최소) | L2 레벨 점프·큐 순서·자동사냥 복원, L3 최종 통합 후보 117조합+신규 메뉴 회귀 |

작업량은 승인 조건(§0) 확정 후 재산정한다. 중간 후보마다 117조합을 반복하지 않고 최종 통합 후보에서만 실행한다.

## 5. 승인 필요 항목 (결정 대기)

1. 동료 해금 레벨·힌트·cost 변경과 초반 밸런스 영향
2. 스토리보드 §5 불일치 5건의 대사·연출 수정안 (ChatGPT 작성, Muse 전사만)
3. 튜토리얼 보상·첫 무기 보장·룬 조각 보상 수치
4. awaitAction 완료 판정 규칙, 특히 SC-003 가방 모달 순서와 SC-002 스킬 버튼 존재 보장 방식
5. 레벨 점프 시 지난 컷 재생 정책, 리아 NPC/퀘스트 충돌 처리 방식
6. 구현 기준 SHA (PR #22 통합 전/후)
