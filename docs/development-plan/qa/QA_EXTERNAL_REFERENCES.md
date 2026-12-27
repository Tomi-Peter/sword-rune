# QA 외부 레퍼런스 — 유사 게임(모바일 웹/PWA RPG · 방치형 · 턴제/자동전투 · 던전 · 전직 · 온라인 협동)

- 작성일: 2026-12-27 KST · 성격: **보조 참고 자료(비권위)** · 위치: `docs/development-plan/qa/QA_EXTERNAL_REFERENCES.md`
- 외부 공개 문서 10종(URL 12개)을 열람해 정리했다. 대상 게임을 직접 설치해 플레이한 것은 아니며, 인용 범위는 각 페이지에서 실제로 확인한 내용까지다.
- 이 문서는 신규 파일 1개로 추가되며, 기존 `Sword & Rune` 문서·게임 소스·`gh-pages` 산출물은 수정하지 않는다(제4절).

> **먼저 읽을 것 — 이 문서의 위치**
> 이 문서는 `Sword & Rune`의 SSOT 문서(`AGENTS.md`, `QA.md`, `BACKLOG.md`, `PROGRESS.md`, `MOBILE_UI_UX_REFERENCE.md`)의 **ID·상태·우선순위 체계를 대체하지 않는 보조 자료**다.
> - 이슈 상태·우선순위·담당의 단일 기준은 [BACKLOG.md](../BACKLOG.md), 시간순 작업/배포 이력은 [PROGRESS.md](../PROGRESS.md), 현재 이슈 인덱스는 [QA.md](../QA.md), 모바일 UI 규격은 [MOBILE_UI_UX_REFERENCE.md](../MOBILE_UI_UX_REFERENCE.md)다.
> - 이 문서는 어떤 `QA-NNN`의 상태도 판정하지 않고 새 QA ID도 발급하지 않는다. 각 표의 "대응 QA ID"는 기존 `QA-001~QA-041`·`T01~T66`에 대한 **참고 매핑**일 뿐이다.
> - 외부 문서는 방법론 참고용이다. 게임 규칙·수치·스토어/법적 요구사항의 기준이 아니며, 외부 문서의 주장은 그 문서가 밝힌 검증 범위까지만 유효하다.
> - 외부 원문의 문구는 요약했고 직접 인용은 짧게만 표기했다. 원문 저작물을 복제하지 않는다.

---

## 1. 문서 목적 및 `Sword & Rune` 적용 범위

### 1.1 목적
`Sword & Rune`과 유사한 게임 — 모바일 웹/PWA RPG, 방치형/클리커, 턴제·자동전투 JRPG/로그라이트, 던전·전직·온라인 협동 — 의 공개 QA 보고서·체크리스트·테스트 매트릭스·버그 리포트 템플릿을 모아, 기존 QA(`QA-001~QA-041`, `T01~T66`)를 확장·재검증할 때 인용할 **외부 레퍼런스 목록과 복붙용 템플릿**을 제공한다.

### 1.2 적용 범위와 적용하지 않는 것
| 구분 | 내용 |
|---|---|
| 적용 | 외부 레퍼런스의 체크 항목·기록 필드·표 구조·보고서 포맷을 기존 `QA-NNN`/`T-NN`의 재검증·확장 테스트와 상세 보고서(`qa/reports/`) 작성에 참고 |
| 적용 | 제3절의 전후 장부·밸런스 비교·증거 매트릭스·단일 버그 기록 체크리스트를 실행 시 복붙 |
| 비적용 | SSOT 대체·QA ID 신규 발급·이슈 상태/우선순위 판정 — `QA.md` 제5절과 `BACKLOG.md` 절차를 따른다 |
| 비적용 | 외부 게임 사양·수치·UI 복제. 인용한 외부 프로젝트의 테스트 결과 수치는 그 프로젝트의 것이며 `Sword & Rune` 결과로 쓸 수 없다 |
| 비적용 | 외부 문서에만 있는 상업 도구 기능(예: Bugnet SDK), 가챠·IAP·콘솔 인증 등 현재 `Sword & Rune` QA 문서 범위에 없는 영역 |

- 신규 증상이 나오면 이 문서가 아니라 `QA.md` 이슈 목록(41개 ID)과 상세 보고서를 먼저 검색하고, 동일 증상이면 **기존 `QA-NNN`을 재사용**해 해당 행/보고서를 갱신한다. 새 ID 발급은 `QA.md`에서만 한다.
- 이 문서의 표는 모두 실행 전 `NOT_TESTED` 상태로 둔다. 실행하지 않은 행에 PASS를 적지 않는다.
- `QA.md` §1(상세 QA 근거 문서 목록)에 이 문서 링크를 넣을지는 QA 담당이 별도 작업으로 판단한다. 이 파일 추가 작업에서는 `QA.md`를 수정하지 않는다.

### 1.3 URL 접속 확인 기록 (2026-12-27 KST)
확인 방법: `curl -L`(브라우저 User-Agent로 최종 HTTP 상태 확인) + GitHub 항목은 `gh api`로 파일 본문 확인. 외부 페이지는 변경될 수 있으므로 재인용 전에 다시 확인한다.

| # | 레퍼런스 | URL | 확인 결과 |
|---|---|---|---|
| 1 | Testers Hub — Mobile RPG QA Checklist | <https://testers-hub.com/mobile-rpg-qa-testing-complex-combat-and-progression-systems/> | HTTP 200 · 본문 열람 |
| 2 | Bugnet — Bug Tracking for Clicker and Tap Games | <https://bugnet.io/blog/bug-tracking-for-clicker-and-tap-games> | HTTP 200 · 본문 열람 |
| 3 | Bugnet — Bug Tracking for Idle Games (보조) | <https://bugnet.io/blog/bug-tracking-for-idle-games> | HTTP 200 · 본문 열람 |
| 4 | Marco Labate — Progression and Reward Balance Validation | <https://marcolabate.games/case-studies/progression-reward-balance/> | HTTP 200 · 본문 열람 |
| 5 | patrickdugan/JRPG — `docs/07-first-playable-qa.md` | <https://github.com/patrickdugan/JRPG/blob/main/docs/07-first-playable-qa.md> | HTTP 200 · `gh api` 본문 확인(56행, 2,599B) |
| 6 | euuuuuuan/ashglass-reliquary-public — `docs/TEST_MATRIX.md` | <https://github.com/euuuuuuan/ashglass-reliquary-public/blob/main/docs/TEST_MATRIX.md> | `curl` 429(GitHub 비인증 요청 제한) → `gh api` contents 200, 본문 확인(45행, 10,473B) |
| 7 | MengTo/Skills commit `cf09e45` | <https://github.com/MengTo/Skills/commit/cf09e45cca794a538c78c63bec122e7d2751620b> | HTTP 200 · `gh api` 커밋 200(게임 개발 스킬 14종 추가, 2026-07-24) |
| 8 | QAPractices — Game Testing Plan Template | <https://qapractices.com/templates/game-testing-plan-template/> | HTTP 200 · 본문 열람(2026-10-18 갱신) |
| 9 | kiruk — Indie Game QA: 5 Checks | <https://kiruk.itch.io/indie-game-qa-checks> | HTTP 200 · 판매 페이지만 열람(ZIP 12kB, 내부 문서 미열람) |
| 10 | pagefaultgames/pokerogue — Issues | <https://github.com/pagefaultgames/pokerogue/issues> | HTTP 200 · `gh api` 이슈 검색 200(2026-12-27 최신 #7991) |
| 11 | Jumbo Jelly — Sample QA report | <https://jumbojelly.com/sample-qa-report/> | HTTP 200 · 본문 열람 |
| 12 | Reptarus/five-parsecs-campaign-manager — `BUG_REPORT_TEMPLATE.md` | <https://github.com/Reptarus/five-parsecs-campaign-manager/blob/master/docs/testing/templates/BUG_REPORT_TEMPLATE.md> | HTTP 200 · `gh api` 본문 확인(213행, 10,183B) |

### 1.4 기존 문서와의 관계
- `MOBILE_UI_UX_REFERENCE.md`가 "참고 게임 기반 UI/UX 규격"이라면, 이 문서는 "QA 방법·체크리스트·기록 포맷 레퍼런스"로 역할이 다르다.
- 기존 QA 근거 문서(`qa/reports/QA_HISTORY_20261227.md`, `QA_MOBILE_PLAYTEST_20261227.md`, `QA_MOBILE_REGRESSION_20261227.md`, `QA_CLASS_ADVANCEMENT_20261227.md`, `QA_REPEAT_PLAYTEST_20261227.md`, `QA_GAMEPLAY_BALANCE_20261227.md`)는 그대로 유지하며, 이 문서는 그 문서들의 실행 기록을 대체하지 않는다.

---

## 2. 유사 게임 장르별 핵심 레퍼런스 10종

### 2.1 요약 표

| # | 장르·영역 | 레퍼런스 (검증 URL) | 핵심 참고 포인트 | 대응 `Sword & Rune` QA ID (참고 매핑) |
|---|---|---|---|---|
| 1 | 모바일 RPG 종합 (전투·성장·인벤토리·클라우드 세이브) | Testers Hub — Mobile RPG QA Checklist<br><https://testers-hub.com/mobile-rpg-qa-testing-complex-combat-and-progression-systems/> | 시스템별 의존성 맵(의존 항목·경계), 제어된 플레이어 상태 목록, 액션 전후 동일 필드 기록(Before-and-After ledger), 화폐·보상 트랜잭션 원장, 멀티기기 세이브 충돌 보고 방식, 서버 시간 기준 이벤트 경계 | QA-001 · QA-004 · QA-012 · QA-030 · QA-031 · QA-033 · QA-038 |
| 2 | 방치형/클리커 RPG (오프라인 보상·시계 조작·리셋/전직) | Bugnet — Bug Tracking for Clicker and Tap Games<br><https://bugnet.io/blog/bug-tracking-for-clicker-and-tap-games><br>보조: Bug Tracking for Idle Games<br><https://bugnet.io/blog/bug-tracking-for-idle-games> | 기기 시계 불신(신뢰 시각 우선, 오프라인 최대 기간 클램프), 오프라인 계산과 활성 루프의 차이, 리셋(프레스티지) 시 보존/삭제 필드의 전후 스냅샷, 큰 수 정밀도·오버플로, 장기 시뮬레이션 불변성, 자동 수집·그룹핑·빈도 기준 우선순위 | QA-004 · QA-006 · QA-022 · QA-030 · QA-038 |
| 3 | 성장·보상 밸런스 페이싱 QA | Marco Labate — Progression and Reward Balance Validation<br><https://marcolabate.games/case-studies/progression-reward-balance/> | 동일 조건 활동 비교, 시간 대비 보상 산출(보상/분), 반복 샘플의 범위 비교, 레벨 임계치·해금 페이싱, 보상 명확성과 기대, 비교표의 Flag 열 | QA-041 (Lv.40 전직 후 한 방 처치·성장 페이싱) |
| 4 | 턴제/포지셔닝 JRPG 퍼스트 플레이어블 QA 카드 | patrickdugan/JRPG — `docs/07-first-playable-qa.md`<br><https://github.com/patrickdugan/JRPG/blob/main/docs/07-first-playable-qa.md> | 빌드 스모크 4항목, 조작 외 설명 없는 훅 이해도 테스트, 공격/원소/가드/회피·이동/인터럽트/패배/승리 검증표, 테스터 최소 피드백 기록표, 1회 테스트 기반 최소 변경 원칙 | QA-014 · QA-023 · QA-024 · QA-025 · QA-026 |
| 5 | 브라우저 RPG 테스트 매트릭스 (단위 vs 실브라우저 증거) | euuuuuuan/ashglass-reliquary-public — `docs/TEST_MATRIX.md`<br><https://github.com/euuuuuuan/ashglass-reliquary-public/blob/main/docs/TEST_MATRIX.md> | Journey × Deterministic evidence × Browser evidence 2열 구조(38개 여정), 세이브 v1→v2 마이그레이션 왕복, 사망/리스폰 누적(`FALLS 1 → 2`), 백그라운드 복귀 시 체크포인트 유지, 콘솔/런타임 오류 0, 미검증 릴리스 게이트 명시 | QA-001 · QA-022 · QA-034 · QA-035 |
| 6 | 플레이어블 웹 게임 E2E & 인벤토리 불변성 | MengTo/Skills commit `cf09e45` — `test-playable-web-games`, `build-game-inventory` 스킬<br><https://github.com/MengTo/Skills/commit/cf09e45cca794a538c78c63bec122e7d2751620b> | 여정 매트릭스 + 기기 변형(데스크톱·세로 터치·가로·모션 축소), 시드/쿼리 파라미터 픽스처로 상태 직접 진입, 행동마다 화면 가시 피드백 확인, 콘솔 오류·성능 샘플, 인벤토리/장비 원자적 트랜잭션과 소유 아이템 정체성 보존 불변성 | QA-020 · QA-021 · QA-029 · QA-033 |
| 7 | PC·모바일 게임 테스트 플랜 템플릿 (`SAV-001~008`) | QAPractices — Game Testing Plan Template<br><https://qapractices.com/templates/game-testing-plan-template/> | 수동/자동/클라우드/손상 복구/다중 슬롯/컷신 중/퀵/버전 마이그레이션 세이브 8종, 진행·스킬포인트·리셋(리스펙)·일일/주간 챌린지 테스트, 모바일 호환성 매트릭스, `Actual`/`Passed`는 실행 후에만 채우는 표 형식 | QA-001 · QA-006 · QA-022 |
| 8 | 세이브·재연결·중복 보상 5대 체크 | kiruk (itch.io) — Indie Game QA: 5 Checks for Saves, Reconnects & Rewards<br><https://kiruk.itch.io/indie-game-qa-checks> | ①확정 저장 직후 앱 종료 ②저장 중단 ③1회성 보상 연타 ④보상 수령 중 연결 끊김 ⑤수령 완료 직후 재연결 — 단계·기대·수집 증거 + 복사용 버그 리포트 템플릿(영·한) | QA-015 · QA-016 · QA-017 · QA-030 |
| 9 | 오픈소스 웹 턴제/로그라이트 RPG 실전 이슈 트래커 (`PokéRogue`) | pagefaultgames/pokerogue — Issues<br><https://github.com/pagefaultgames/pokerogue/issues> | `[Bug]` 제목 패턴, `P0~P3 Bug`·`Save Data`·`Regression`·`Triage`·`Needs Investigation` 라벨, 실전 리포트 예시(경험치 획득 후 소프트락, 멀티히트/광역 판정, 멀티기기 세이브 동기화), `fix(영역):` 수정 커밋 표기 | — (제목·라벨·분류 체계 참고. 소재상 QA-001 · QA-022 · QA-034 연계) |
| 10 | 표준 보고서 포맷 (보조) | Jumbo Jelly — Sample QA report<br><https://jumbojelly.com/sample-qa-report/><br>Reptarus/five-parsecs-campaign-manager — `BUG_REPORT_TEMPLATE.md`<br><https://github.com/Reptarus/five-parsecs-campaign-manager/blob/master/docs/testing/templates/BUG_REPORT_TEMPLATE.md> | Top 3 리스크, Severity × Priority 2축 분리, Coverage/Not covered, 재현율(예: 4/5), 경량 제보 vs 정식 트리아지 2트랙, 버그 라이프사이클(New→Triaged→In Progress→Fixed→Verified/Reopened), 1버그 1리포트·제목 규칙 | — (보고서 포맷 참고 — `QA.md` 제5절 실행 양식과 병행) |

### 2.2 레퍼런스별 확인 내용과 적용·한계

#### R1. Testers Hub — Mobile RPG QA Checklist: Combat, Gacha, Progression and LiveOps (2025-10-17)
- **성격**: 외주 QA 업체의 방법론 기사. 자사 서비스 안내와 방법론 한계 문구가 함께 있다.
- **확인한 핵심**
  - 테스트 계획을 화면별로 나누지 않고 시스템(전투·성장·인벤토리/경제·가챠·LiveOps)별 **의존성 표**로 정리하고, 각 시스템의 경계 조건(중단·재접속·패배·부활·보상 전달, 정확한 임계치·반복 수령·순서 어긋난 완료, 자금 부족·상한·중복 요청·롤백, 이벤트 시작·리셋·종료·복귀)을 적는다.
  - 재사용 가능한 **제어된 플레이어 상태**(신규, 중간 성장, 고레벨, 이벤트 적격/비적격, 게스트, 연동 계정, 멀티기기 계정 등)를 준비하고 상태마다 식별자를 붙인다.
  - 실행 전후로 **같은 필드**(빌드, 계정, 레벨, 화폐, 인벤토리, 퀘스트 진행, 이력, 이벤트 적격성, 기기, 서버 시간)를 기록한다. 기사 표현으로 이 "before-and-after ledger"가 스크린샷보다 개발자에게 더 유용한 경우가 많다고 적는다.
  - 화폐·보상·구매는 **트랜잭션 원장**으로 대조한다: 시작 잔액 → 한 번의 획득/지출 → 기대·실제 차감/지급/상한/인벤토리/이력 비교.
  - 일일/주간 리셋·종료 경계는 **서버 시간 증거**로 검증하고, 수령 도중 앱 백그라운드·네트워크 전환·로그아웃·복귀를 확인한다.
  - 클라우드 세이브 충돌 보고 시 어느 세이브가 이겨야 하는지 가정하지 말고 **두 기기 상태와 서버 결과를 함께** 적는다.
- **`Sword & Rune` 적용**: 방치 보상·HUD/가방 표시 불일치(전후 장부, 제3.B절), 직업 전환·프리셋 SP 차감(원장), 멀티탭 저장 경합(QA-001), 멀티기기·서버 저장 vs 로컬 저장, 일일 퀘스트 날짜 경계(T60).
- **한계·제외**: 가챠 배너/천장(pity) 매트릭스, IAP 영수증·환불, Android target API 일정은 현재 `Sword & Rune` QA 문서 범위에 없어 제외한다. 자사 서비스 홍보 문단은 참고하지 않는다.

#### R2. Bugnet — Bug Tracking for Clicker and Tap Games (2026-02-19) · Bug Tracking for Idle Games (2026-04-14, 보조)
- **성격**: 버그 트래킹 서비스(Bugnet) 블로그. 자사 SDK 소개 문단이 있으므로 방법론 부분만 참고한다.
- **확인한 핵심 (clicker 글)**
  - **큰 수**: 정수 오버플로로 음수 랩, 정밀도 한계로 증감이 뭉개지는 문제. 원시 값과 함께 **계산 입력**(곱셈·퍼센트·연산 순서)을 기록해야 어느 단계에서 값이 어긋났는지 찾을 수 있다.
  - **오프라인 진행과 신뢰하지 않는 시계**: 기기 시계는 플레이어가 바꿀 수 있다. 서버 타임스탬프가 있으면 우선하고, 오프라인 최대 기간을 클램프하며, 리포트에 기기 계산 delta와 신뢰 시각을 함께 남긴다. 오프라인 계산이 활성 루프와 다른 공식이면 시간대·일광절약·절전 후 시계 점프에서 오차가 생긴다.
  - **프레스티지(리셋)**: 무엇을 지우고 무엇을 남기는지가 핵심. 리셋 전후 상태, 리셋이 지운/남긴 필드 목록, 보상 계산 입력과 결과 배율을 스냅샷으로 남긴다.
  - **세이브 손상·악용**: 몇 주에 걸친 느린 드리프트(한 번의 오버플로, 세션당 초과 적용된 보너스)와 시계 조작·세이브 편집으로 생기는 불가능한 값(음수 화폐, 경과 시간상 나올 수 없는 재화).
  - **장기 시뮬레이션**: 몇 주 분량을 빨리 감는 시뮬레이션으로 불변성(재화는 음수가 되지 않음, 오프라인 보상은 클램프 상한을 넘지 않음, 리셋은 의도한 필드만 지움)을 검증한다.
- **확인한 핵심 (idle 글, 보조)**: 실패의 자동 수집(스택 트레이스·빌드·기기·브레드크럼), 동일 실패의 그룹핑과 **발생 빈도 기준** 우선순위, 빌드 연계로 회귀 조기 발견, "내 기기에선 됨"의 한계(기기 롱테일).
- **`Sword & Rune` 적용**: 오프라인 보상 클램프·시계 변경(QA-004, T05/T60), 초기화·전직·프리셋 전후 스냅샷(제3.B절), 방치 보상 중복·재접속(QA-030), 장기 자동 사냥 누적(T29).
- **한계**: `Sword & Rune`에는 프레스티지(환생) 시스템이 없다. Bugnet의 "리셋 스냅샷"은 초기화·전직·프리셋 적용·직업 전환처럼 **일부 필드만 바뀌는 상태 변경**에 적용하고, 전직은 되돌리는 리셋이 아니라 해금 전환이므로 보존/변경 필드를 먼저 계약으로 고정한 뒤 검증한다. 장기 시뮬레이션은 격리 테스트 데이터에서만 한다.

#### R3. Marco Labate — Progression and Reward Balance Validation
- **성격**: 개인 QA 컨설턴트의 방법론 케이스 스터디(© 2026). 문서 스스로 "일반 QA 실무와 정제된 가상 시나리오에 기반하며 내부 빌드·도구·독점 자료 접근을 의미하지 않는다"고 밝히고, 표의 수치는 예시용이다.
- **확인한 핵심**
  - **동일 조건 비교**: 진행 상태·난이도·수행 성능을 고정하고 각 활동을 반복해 기본 보상·보너스·예외를 기록.
  - **시간 대비 보상**: 완료 시간, 실패율, 자원 비용, 보상 산출을 반복 측정하고 **한 번의 결과가 아니라 범위**로 비교.
  - **진행 곡선 일관성**: 대표 체크포인트의 필요 노력·보상원·임계치 전환을 모델링해 급정지·건너뜀·레벨별 이상치를 찾음.
  - **해금 페이싱·보상 명확성**: 해금 시점이 너무 가깝거나 늦거나 순서가 어긋나지 않는지, 플레이어가 왜 이 보상을 받았는지 이해하는지.
  - **예시 비교표**: `Activity | Avg. time | Failure rate | Reward output | Reward / min | Flag` (Flag 예: `Under-rewards effort`, `Dominant / grind risk`).
  - **QA 차터 4종**: Activity Reward Comparison, Time-to-Reward Sampling, Progression Curve Consistency, Reward Clarity and Player Expectation.
  - 기능 실패는 Severity로, 밸런스 우려는 근거 있는 우선순위로 다룬다.
- **`Sword & Rune` 적용**: QA-041(Lv.40 전직 후 한 방 처치, 전직 과속, Lv42 전투력 27,110)의 측정 표와 Flag. `qa/reports/QA_GAMEPLAY_BALANCE_20261227.md`의 T30/T31 확장 측정축(동일 조건 고정, TTK, 한 방 처치율, XP/분·골드/분, 반복 샘플)과 같은 방향이다.
- **한계**: 수치·예시는 일러스트레이티브하다. `Sword & Rune` 밸런스 목표 수치의 근거로 쓰지 않는다.

#### R4. patrickdugan/JRPG — First-Playable QA Card (`docs/07-first-playable-qa.md`)
- **성격**: 공개 GitHub 저장소의 1쪽 QA 카드. 턴제·포지셔닝 결투(선딜/커밋·회복) JRPG의 내부 테스트 빌드용.
- **확인한 핵심**
  - **빌드 스모크 테스트(4항목)**: 안내된 실행 명령으로 오류 없이 기동 / 수동 데이터 수정 없이 첫 결정 상태 도달 / 조작키 안내가 게임 안 또는 실행 문서에 가시 / 재시작 시 초기 상태 복귀(액터·상태·입력 핸들러 중복 없음).
  - **훅 이해도 테스트**: 조작 안내 외 설명 없이 테스터가 턴/페이즈 파악, 의미 있는 위치·사거리 구분, 공격의 선딜·커밋 인지, 재공격 불가 이유 이해, 위협 행동 전 가드/회피/인터럽트/위치 대응 선택, 가드·회피·회복으로 한 실수에서 만회 가능 여부. "아니오"가 있으면 변경 제안 전에 **정확한 UI 상태와 플레이어 발언**을 기록.
  - **경기 검증표**: Basic attack(피해 1회 적용, 회복 가시, 회복 전 재사용 차단), Element match, Guard, Dodge/move, Interrupt, Defeat, Victory 각 기대 결과와 통과 체크.
  - **테스터 최소 피드백 기록표**: Build/commit, 첫 의미 있는 선택까지 걸린 분, 완주/전멸/종료, 가장 먼저 오해한 규칙, 가장 만족스러운 결정, 가장 혼란스러운 UI, 크래시/로직 버그, 권장 최소 변경 1개.
  - **변경 규율**: 반복 관찰된 문제에 한해 최소 변경. 1회 테스트 세션 관찰로 새 능력·파티원·적·맵·스토리를 추가하지 않는다.
- **`Sword & Rune` 적용**: 초반 "훅" 점검(QA-014 수동 플레이·전략적 선택), 전투 가독성/가림(QA-023), 동료·펫 역할(QA-024/025), 목적지 도착 후 입력권(QA-026), 1회 관찰로 대규모 변경 금지 원칙(`AGENTS.md` 최소 수정과 일관).
- **한계**: 장르가 턴제·포지셔닝이므로 실시간 자동전투·방치형 항목은 없다. 항목 이름만 차용한다.

#### R5. euuuuuuan/ashglass-reliquary-public — `docs/TEST_MATRIX.md`
- **성격**: 공개 Three.js 브라우저 RPG 저장소의 테스트 매트릭스(38개 여정 행). 물리 브라우저·가상 게임패드·390×844 터치·모션 축소를 포함한다.
- **확인한 핵심**
  - **2열 증거 구조**: 각 여정마다 `Deterministic evidence`(단위 테스트·결정론적 픽스처로 수치·범위 확인)와 `Browser evidence`(실브라우저에서 동일 조건 확인)를 나란히 적는다.
  - 세이브: `Save/continue — v2 pending-choice roundtrip + conservative v1 migration ↔ injected v1 gear and v2 pending offering load exactly`.
  - 사망/리스폰: 단위 테스트와 함께 실브라우저에서 `death fixture, respawn, second death, cumulative FALLS 1 → 2`로 누적 확인.
  - 백그라운드 복귀: `visibility loss opens pause panel without resetting checkpoint`.
  - 콘솔/런타임: 빌드·테스트 수와 함께 `console errors 0 / page errors 0`을 요구.
  - 마지막 줄에 **명시적 미래 릴리스 게이트**를 한 줄로 남긴다: 물리 컨트롤러, iOS/Android 부팅, Windows 부팅, Safari 부팅, 실 GPU 지속 120 FPS.
- **`Sword & Rune` 적용**: 제3.D절 2열 매트릭스의 원형. 세이브 마이그레이션(QA-001·QA-022·T03), 사망/리스폰 누적(T09·QA-022·QA-034), 백그라운드 복귀(T59), 콘솔 오류 0, 실기기 미검증을 릴리스 게이트로 남기는 표기.
- **한계**: 이 프로젝트의 수치·조건은 다른 게임의 것이라 인용해 `Sword & Rune` 결과로 쓰지 않는다.

#### R6. MengTo/Skills commit `cf09e45` — Add Three.js game development skills (2026-07-24)
- **성격**: 에이전트 스킬 모음 저장소의 커밋(게임 개발 스킬 14종 추가, 29개 파일). 이 중 `agent-skills/game-development/test-playable-web-games/SKILL.md`(24줄)와 `agent-skills/game-development/build-game-inventory/SKILL.md`(31줄)을 참고한다.
- **확인한 핵심 (`test-playable-web-games`)**
  - **테스트 매트릭스**: 플레이어 여정(launch, new game, controls, core action, enemy encounter, reward, inventory/progression, save/continue, loss/retry, pause, settings, completion) + 기기 변형(desktop keyboard/mouse, **touch portrait**, **touch landscape**, **reduced motion**).
  - **결정론적 검토 상태**: seedable fixtures, debug routes, **query parameters**로 combat phase·inventory loadout·boss phase·tutorial step·save migration·low health·error state에 직접 진입해 캠페인을 반복 클리어하지 않고 전환을 테스트한다.
  - 의미 있는 행동마다 화면 가시 피드백(조작 반응, 대상 상태, 피해/자원, UI 갱신, 내비게이션) 확인. 콘솔 경고/오류 검사, 대표 라이브 씬에서만 성능 샘플.
  - 재현 단계·기대/실제·심각도·기기/뷰포트·가장 짧은 유용한 증거를 기록하고, **신규 회귀와 기존 기준선 이슈를 분리**한다. 테스트 후 유휴 페이지·서버 정리.
  - 핵심 문장: "green build를 게임플레이 증거로 보지 않는다."
- **확인한 핵심 (`build-game-inventory`)**
  - 아이템 정의의 **단일 타입 소스**(안정 ID, 정의, 소유, 스택 한도, 장착 호환, 효과, 희귀도, 표시 데이터, 마이그레이션 버전 분리). UI는 정의를 ID로 참조하고 수치·설명을 복제하지 않는다.
  - pickup·equip·unequip·swap·drag/drop·consume·sell을 **트랜잭션**으로: ①소유·목적지 합법성 검증 ②다음 전체 상태 계산 ③한 번 커밋 또는 거부(양쪽 변경 없음) ④커밋된 상태 검증 후 저장. 합법적 목적지를 확인하기 전에 아이템을 제거하지 않는다. 스왑 시 아이템 정체성 보존, 효과 중복 등록 방지.
  - **손실 경계 테스트**: 잘못된 목적지, 가방 가득, 중복 획득, 장착 스왑, 행동 중 스왑, 저장/로드, 스키마 마이그레이션, 초기화/새 게임, 툴팁 갱신, 반복 디스패치. 명시적 소비·보상 외 **총 소유 아이템 정체성이 보존**되는지 확인.
- **`Sword & Rune` 적용**: 모바일 세로 터치·가로·모션 축소·글꼴 확대(QA-020·QA-021·QA-029), 가방/장비/강화 원자성(QA-033·T07), 중복 획득·스왑·분해 경계(QA-031·T06·T07).
- **한계**: 상태 시드/쿼리 파라미터 픽스처는 참고 제안이며, `Sword & Rune`의 현재 구현 여부는 확인하지 않았다(현재 캐시 구분용 `?r=` 쿼리 사용 기록은 QA_HISTORY RUN-002에 있음). 실행 전에 소스·권한 범위를 확인한다.

#### R7. QAPractices — Game Testing Plan Template (PC, Console, Mobile) (2026-10-18 갱신)
- **성격**: 8섹션 게임 테스트 플랜 템플릿(CSV·Markdown, 작성 샘플 포함). 콘솔 인증(TRC/TCR/Lot Check)을 전제로 한다.
- **확인한 핵심**
  - 표 형식: `Test ID | 단계 | 기대 | Actual | Passed`. `Actual`/`Passed`는 실행 전까지 비워 두고, 기대와 실제가 일치할 때만 Passed를 표시한다. 실패는 트래커에 Test ID(GM-002, NET-003…)로 연결해 추적성을 유지한다.
  - **8.1 세이브 테스트 `SAV-001~008`**: SAV-001 수동 저장 / SAV-002 자동 저장(체크포인트 후 종료·재로드) / SAV-003 클라우드 세이브(다른 기기 로드) / SAV-004 손상 복구(손상 감지 → 백업 제안 또는 새 게임) / SAV-005 다중 슬롯 / SAV-006 컷신 중 저장 / SAV-007 퀵 세이브·로드 / SAV-008 버전 마이그레이션(이전 버전 세이브 → 데이터 손실 없이 이전·새 기능 적용).
  - **8.2 진행 테스트 `PROG-001~006`**: XP·레벨링(임계치), 스킬 포인트(배분·리스펙 환급), 업적, NG+, 일일/주간 챌린지, 배틀 패스.
  - 7.2 모바일 호환성 매트릭스(기기·OS·RAM·GPU·해상도·설치 크기·30/60fps·크래시), 플랫폼 매트릭스(P1~P3 테스트 우선순위).
- **`Sword & Rune` 적용 매핑 (참고)**

  | QAPractices | `Sword & Rune` 적용 | 관련 T/QA |
  |---|---|---|
  | SAV-001 수동 저장 | 서버 저장 / 서버 불러오기 | T01 · QA-001 |
  | SAV-002 자동 저장 | 자동 저장 체크포인트 후 종료·재로드 | T01 |
  | SAV-003 클라우드 세이브 | 다른 기기·다른 브라우저에서 서버 저장 로드 | T20~T23 · QA-001 |
  | SAV-004 손상 복구 | 손상 JSON/백업 복구 | T03 |
  | SAV-005 다중 슬롯 | 문서상 슬롯 개념 미확인 — 해당 없음 여부부터 확인 | — |
  | SAV-006 컷신 중 저장 | 문서상 컷신 저장 미확인 — 대화/모달 중 저장·이탈로 대체 확인 | T12 |
  | SAV-007 퀵 세이브/로드 | 문서상 미확인 — 해당 없음 여부 확인 | — |
  | SAV-008 버전 마이그레이션 | 세이브 v1~v5 마이그레이션 | T03 · QA-001 |
  | PROG-001 XP·레벨링 | 임계치·레벨업 | T30 |
  | PROG-002 스킬 포인트·리스펙 | SP 배분·프리셋·직업 전환 | T08 · QA-012 · QA-038 |
  | PROG-005 일일 챌린지 | 일일 퀘스트 날짜 경계 | T60 |

- **한계**: 콘솔 인증·IAP(MON-001~008)·멀티플레이 네트워크 섹션은 범위 밖이다. "해당 없음"으로 표시한 항목은 문서상 확인되지 않았다는 뜻이며, 없다고 단정하지 않는다.

#### R8. kiruk (itch.io) — Indie Game QA: 5 Checks for Saves, Reconnects & Rewards
- **성격**: itch.io 무료 샘플(v0.1, 12kB ZIP). 페이지가 "AI-assisted draft이며 특정 타이틀에 대해 검증되지 않았고, 이 체크를 통과해도 릴리스 준비가 증명되지 않는다"고 명시한다. 영·한 HTML/Markdown 제공.
- **확인한 핵심 (페이지에 나열된 5개 항목)**
  1. 확정된 저장 직후 즉시 앱 종료
  2. 진행 중인 저장 중단
  3. 1회성 보상에서 Claim 연타
  4. 보상 수령 대기 중 연결 끊김
  5. 수령 완료 직후 재연결
  - 각 체크에 단계·기대 동작·수집할 증거가 있고 복사용 버그 리포트 템플릿이 포함된다고 적혀 있다.
- **`Sword & Rune` 적용**: 제3.A절 A-09~A-12, T04·T53·QA-030. 온라인 협동 보상 수령 경로(QA-015·QA-016·QA-017·T21·T22)에도 같은 순서를 적용한다.
- **한계**: ZIP 내부의 상세 단계·기대·증거 문구는 이번 조사에서 열람하지 않았다(페이지 확인만). 실행 시 ZIP을 내려받아 원문을 확인한 뒤 인용한다.

#### R9. PokéRogue (pagefaultgames/pokerogue) — 공개 이슈 트래커
- **성격**: 대형 오픈소스 웹 턴제/로그라이트 RPG의 이슈 트래커(2026-12-27 기준 최신 #7991).
- **확인한 핵심**
  - 제목 패턴은 `[Bug] <현상>` 형식이 주로 쓰이고, 최근 수정 이슈는 `fix(item): …`, `fix(move): …`, `fix(beta): fix regressions from …` 같은 커밋/PR 컨벤션을 따른다.
  - 라벨: `P0 Bug`·`P1 Bug`·`P2 Bug`·`P3 Bug`(2026-12-27 검색 기준 열린 `P2 Bug` 118건), `Save Data`, `Regression`, `Triage`, `Needs Investigation`, `Duplicate`, `Blocker`, `UI/UX`, `Balance Team` 등.
  - 실전 리포트 예시(확인한 이슈): `#7962 [Bug] Game softlocks after gaining EXP at Lv.1000`(열림, Triage) · `#7157 [Bug] Save data is not properly synchronizing across multiple devices`(P2 Bug, Save Data) · `#7889 [Bug] Multi Lens' second hit of a spread move can damage Pokémon that avoided the first hit`(Item, P2 Bug, Battle) · `#6484 [Bug] Completing the game sometimes clears the wrong session slot`(P0 Bug, Save Data) · `#7988 fix(item): skip subsequent Multi Lens strikes on a missed target`(P2 Bug) · `#7984 fix(beta): fix regressions from AttemptCapturePhase refactor`(P1 Bug, Beta).
- **`Sword & Rune` 적용**: 제목·라벨로 증상 분류하기(소프트락, 중복 히트 판정, 세이브 동기화, 회귀). 제3.E절 제목/연계 ID 규칙 참고.
- **한계**: 개별 이슈의 기술 내용은 다른 게임(Pokémon 팬게임)의 것이므로 형식·분류만 참고한다.

#### R10. 표준 보고서 포맷 (보조) — Jumbo Jelly · Reptarus/five-parsecs-campaign-manager
- **Jumbo Jelly — Sample QA report**: 가상의 "Example Game"으로 보여주는 유료 QA 리포트 예시(모든 버그·수치·빌드는 예시라고 명시).
  - 요약: 전체 평가 + Severity별 건수(Critical/Major/Minor/Cosmetic, 예시 총 25건) + **Top 3 리스크** + **Coverage / Not covered** 명시.
  - Severity 4단계(Critical: 크래시·진행 차단·세이브 손실 등 / Major: 워크어라운드 있는 심각한 문제·큰 성능 저하 / Minor: 의도와 다르지만 진행 가능 / Cosmetic)와 Priority 4단계(P1 Fix before release / P2 Fix soon / P3 Fix when possible / P4 Backlog·decide)를 **별개 축**으로 분리.
  - 버그 필드: ID, Title(무엇이 어디서 언제), Severity/Priority, Build/Branch, Area, Hardware/OS·해상도·입력기기, Reproducibility(예: 4/5), Preconditions, Steps(번호, 한 단계 한 행동), Expected, Actual, Attachments(영상 타임스탬프·스크린샷·로그·세이브), Notes(워크어라운드·관련 버그·이미 배제한 것·원인 추정은 "hunch"로 표시).
  - 예시 엔트리: EG-014 자동 저장 중 종료 시 세이브 손상, EG-021 리로드 후 레버 무반응(진행 차단), EG-030 저사양 PC FPS 저하, EG-047 컨트롤러로 상점 탭 이동 불가, EG-063 프랑스어 툴팁 넘침.
- **Reptarus/five-parsecs-campaign-manager — `BUG_REPORT_TEMPLATE.md`**: Godot 기반 테이블탑 RPG 캠페인 매니저 프로젝트의 정식 버그 리포트 템플릿(게임 장르 레퍼런스가 아니라 **포맷만** 참고).
  - **2트랙 모델**: 테스터 경량 제보(Discord 고정 메시지, 전문용어 없음) → 트리아지 시 이 정식 템플릿으로 승격.
  - 헤더 필수 메타데이터(Bug ID, Title, Reported By, Date, Build, Platform, Game Mode, Severity, Priority, Component, Status, Assigned To, Found in Test Case, Related Scenario, Duplicate Of, 날짜들), Description, Steps to Reproduce, Expected, Actual, Reproducibility Rate(Always/Sometimes/Once/Cannot Reproduce, 시도 횟수, 필요 조건), Impact(사용자 가시 영향·워크어라운드·영향 범위·코호트 빈도), Attachments(스크린샷/영상·세이브·크래시 로그·콘솔·세션 ID), Triage Notes(원인 추정·의심 파일·규모·수정 위험·필요 테스트), Resolution, Verification, Related Bugs, Communication Log.
  - **라이프사이클**: `New → Triaged → In Progress → Fixed → Verified`(+ `Reopened`, `Won't Fix`, `Duplicate`).
  - Severity P0~P3(정의·예시·응답 SLA)와 Priority Immediate / This Build / Next Build / Backlog를 분리.
  - 작성 규칙: 제목은 "주어 + 동사 + 위치", 한 리포트 한 버그, 번호는 원자적, 알려진 시작 상태("fresh user://" 등) 명시, P0는 숨기지 않는다.
- **`Sword & Rune` 적용**: 제3.E절 단일 버그 기록 체크리스트.
- **한계·주의**: `Sword & Rune`은 현재 `QA.md` 표에서 P0/P1/P2를 우선순위 축으로 사용한다(예: `QA-022, P0`). Jumbo Jelly식 Severity × Priority 2축 도입 여부는 QA 담당의 결정 사항이며, 이 문서는 제안만 남긴다. 도입 전까지는 기존 표기를 유지한다.

---

## 3. `Sword & Rune`에 바로 쓰는 검증 체크리스트·장부 템플릿 (복붙용)

> **공통 사용 규칙**
> - 결과 셀은 실행 전까지 `NOT_TESTED`. 실행하지 않은 행에 PASS를 적지 않는다. 판정은 `PASS` / `FAIL` / `BLOCKED` / `NOT_TESTED`.
> - 실험은 **격리한 테스트 세이브·테스트 계정**에서만 한다. 개인 본세이브 초기화, 실사용 기기 시계 변경으로 본세이브에 영향을 주지 않는다.
> - 매 실행 첫 줄에 빌드(브랜치·커밋 SHA·배포 URL·캐시 구분 쿼리), 기기·OS·브라우저, 뷰포트(CSS px)·DPR, 글꼴 크기, 세이브 초기 조건(세이브 버전·레벨·직업 등)을 적는다.
> - 실행 결과의 상태 갱신과 보고는 `QA.md` 제5절(`BACKLOG.md`가 상태의 단일 기준, `PROGRESS.md`는 이력 누적, 상세 근거는 `qa/reports/`)을 따른다. 아래 표는 그 문서들에 넣을 **입력 초안**일 뿐이다.
> - 구현자 자체 테스트(PASS)와 독립 실제 플레이/실기기 검증은 구분한다. 독립 검증 없이 `VERIFIED`로 쓰지 않는다.

### 3.A 방치형/오프라인 보상·시계 조작·중복 수령 테스트 표

참고: Bugnet(오프라인·시계·리셋), Testers Hub(시간 경계·전후 장부), kiruk(재연결·중복 수령), 기존 `T04`/`T05`/`T53`/`T59`/`T60`·`QA-004`·`QA-030` 확장.

| 케이스 | 시나리오 | 조작(단계) | 기대 결과 | 기록할 증거 | 결과 | 연결 |
|---|---|---|---|---|---|---|
| A-01 | 오프라인 0초(즉시 복귀) | 방치 보상 수령 직후 즉시 재진입 반복 | 경과 0이면 보상 0 또는 정책상 하한만. 같은 보상 재지급 없음 | 모달 표시 경과 시간·보상, 전후 재화 | NOT_TESTED | T05 · QA-004 |
| A-02 | 짧은 오프라인(1분 미만) | 앱 종료 후 1분 미만에 복귀 | 정책 하한·미만 처리 규칙대로 | 표시 경과 시간, 지급액 | NOT_TESTED | T05 |
| A-03 | 정상 오프라인(예: 10분, 1시간) | 실제로 그 시간만큼 종료 후 복귀 → 수령 1회 | 표시 경과 시간, 보상 산정 기준(레벨·보너스), 실제 지급, 저장 값이 모두 일치 | 기기 시계, 마지막 저장 시각, 표시 경과, 지급 전후 HUD·가방·저장소 3곳 값 | NOT_TESTED | T05 · QA-004 |
| A-04 | 장시간/상한 초과(예: 8h, 24h, 72h) | 오프라인 상한 초과 상태로 복귀 | 정책 상한에서 클램프되고 초과분 미지급 | 적용 시간, 상한값, 지급액 | NOT_TESTED | T05 · QA-004 |
| A-05 | 기기 시계 앞으로(+1시간/+1일/+1년) | 격리 기기의 시계를 변경한 뒤 복귀 | 기기 시계를 신뢰하지 않고 서버/저장 기준 시간으로 클램프 | 변경 전후 기기 시계, 서버 기준 시각(있으면), 적용 경과 시간, 지급액 | NOT_TESTED | T60 · QA-004 |
| A-06 | 기기 시계 뒤로(음수 delta) | 시계를 과거로 되돌린 뒤 복귀 | 음수 보상 없음(0 또는 정책대로). 무한 재계산·루프 없음 | 기기 시계, delta, 지급액 | NOT_TESTED | T60 |
| A-07 | KST 날짜 경계 23:59→00:00 | 일일 퀘스트·일일 보상과 오프라인 경과가 날짜를 넘기는 시점에 복귀 | 일일 리셋과 방치 경과가 각각 정책대로. 보상 중복 없음 | 날짜 키, 표시 경과, 일일 보상·방치 보상 값 | NOT_TESTED | T60 |
| A-08 | 백그라운드·화면 잠금·탭 전환·전화 알림 후 복귀(5초/1분/10분) | 탐험·전투·강화 중 각각 홈/잠금/탭 전환 후 복귀 | 게임 시간·ATB 정책 일관, 저장 재화·좌표·퀘스트·파티 유지, 무단 롤백·중복 정산 0 | 전후 상태 스냅샷(3.B 표), 콘솔 로그 | NOT_TESTED | T59 · QA-001 |
| A-09 | 방치 보상 버튼 연타 | 수령 버튼을 빠르게 2~5회 연속 터치 | 응답 1회, 보상 정확히 1회 지급, 버튼 잠금·상태 명확 | 탭 시각, 지급 전후 재화, 버튼 상태 | NOT_TESTED | T04 · T53 · QA-030 |
| A-10 | 수령 요청 중 연결 끊김 | 네트워크 차단·오프라인 상태에서 수령 → 재연결 | 지급은 한 번만. 화면·저장·서버가 같은 결론으로 수렴 | 차단 시각, 재연결 후 값 3곳 대조 | NOT_TESTED | QA-030 · T53 |
| A-11 | 수령 완료 직후 재연결·새로고침 | 수령 직후 즉시 새로고침·재연결·재진입 | 같은 보상 재청구 불가, 중복 지급 없음 | 수령 전후 저장소 원문 | NOT_TESTED | QA-030 · T04 |
| A-12 | 수령 중 새로고침·앱 종료 | 수령 누른 직후 새로고침 또는 앱 종료 후 재실행 | 보상 소실·중복 없음. 저장 상태와 화면 일치 | 저장소 원문, 재실행 화면 | NOT_TESTED | T04 · QA-030 |
| A-13 | 멀티탭 경합 | 탭 A·B가 각각 다른 시점의 방치 보상을 계산 → A 수령 → B에서 수령 시도 | 중복 지급 없음. B는 최신 상태로 재계산하거나 이유를 안내 | 각 탭 revision·표시 경과·지급액 | NOT_TESTED | T02 · QA-004 · QA-030 |
| A-14 | 오프라인 계산 vs 활성 루프 | 같은 상태에서 n분 활성 사냥 획득량과 n분 오프라인 보상 비교(등대·부스트 보너스 ON/OFF 각각) | 오프라인 공식이 활성 루프·정책과 일치하거나 차이가 정책에 명시 | 분당 EXP·골드·정수, 활성 조건(부스트·등대 배율) | NOT_TESTED | QA-004 · T05 |
| A-15 | 큰 수 누적·오버플로 | 격리 세이브에서 재화·EXP를 반복 획득해 큰 값으로(경계는 별도 정함) | 음수 전환, 정밀도로 인한 증감 정지·구간 점프 없음 | 저장소 원시 값, 표시 값, 계산 입력 | NOT_TESTED | T29 |
| A-16 | 보상원 합산 중복 | 전투·퀘스트·방치·일일 보상을 같은 시각에 겹쳐 수령 | 각 보상은 정책대로 1회. 중복 정산 없음 | 보상별 전후 재화·EXP, 퀘스트 상태 | NOT_TESTED | T11 · QA-004 · QA-030 |

**방치 보상 기록 필드(실행마다 채움)**

| 필드 | 값 |
|---|---|
| 빌드·배포 URL(쿼리 포함) / 기기·브라우저 / 뷰포트·DPR | |
| 실행 시각(기기 로컬·UTC·KST) | |
| 기기 시계 값 / 마지막 저장 타임스탬프 / 서버 기준 시각(있으면) | |
| 기기 계산 경과 시간 / 클램프 후 적용 시간 / 정책 상한 | |
| 모달 표시 보상(골드·EXP·정수·표시 레벨·표시 경과) | |
| 실제 지급 전후 값 — HUD / 가방 / 저장소 원문 3곳 | |
| 활성 세션·탭 수, 방치 보상 외 겹친 보상원 | |
| 판정(PASS/FAIL/BLOCKED/NOT_TESTED)과 근거 | |

### 3.B 전직·초기화·프리셋 전후 상태 스냅샷 (Before-and-After Ledger)

참고: Testers Hub before-and-after ledger, Bugnet 프레스티지 전후 스냅샷, `QA-006`·`QA-012`·`QA-022`·`QA-038`·`QA-039`·`QA-040`·`QA-001`.

**원칙**
1. 상태를 바꾸는 액션마다 **같은 필드**를 "액션 전 / 액션 직후(UI) / 새로고침·재로드 후 / 다른 기기·클라우드(있으면)" 4칸에 기록한다.
2. 액션 전에 "바뀌어야 할 것(변경 대상)"과 "그대로여야 할 것(보존 대상)"을 계약으로 적어 둔다. 계약이 문서로 확정되지 않은 항목은 "기대"를 단정하지 말고 "확인 필요"로 표시한다.
3. 전직은 되돌리는 리셋이 아니라 해금 전환이므로, Bugnet의 리셋 스냅샷 방식은 **보존/변경 필드를 먼저 고정하는 틀**로만 차용한다.

**스냅샷 표 (액션 1회당 1장)**

| 대조 필드 | 액션 전 | 액션 직후(UI) | 새로고침·재로드 후 | 다른 기기·클라우드 | 기대(변경/보존) | 판정 |
|---|---|---|---|---|---|---|
| 빌드·배포 SHA·URL / 기기·브라우저 / 뷰포트·DPR / 세이브 버전 | | | | | 기준 기록 | |
| 캐릭터 이름 / 직업 / 전직 단계(0·1·2차) / 전직 이름 표시 | | | | | 액션에 따름(`QA-039`: 2차 전직 이름 표시 소스) | |
| 레벨 / 누적 EXP / 다음 레벨까지 EXP | | | | | | |
| 골드 / 룬 정수 | | | | | 차감액·지급액이 비용표와 정확히 일치 | |
| 스탯: 공격·방어·최대HP·최대MP·속도·치명률 | | | | | | |
| HUD 전투력 | | | | | 스탯과 일치 | |
| 스킬 포인트(SP): 보유 / 사용 / 투자 합 | | | | | 보유+사용+투자 합 보존, 음수 없음(`QA-038`) | |
| 스킬 레벨(액티브·패시브) | | | | | | |
| 패시브 목록·레벨 | | | | | 직업 전환 후 정합성(`QA-038`) | |
| 프리셋(빌드) ID·저장 포인트·적용 상태 | | | | | 적용 전 미리보기·소모량 일치, 원래 빌드 ID 보존(`QA-012`·`QA-040`) | |
| 특화 / 세트 효과 | | | | | | |
| 장비 6슬롯(장착 UID·강화 단계) / 가방 장비 수 | | | | | 장비 UID 유지, 중복·재적용 없음 | |
| 가방·장비 자원(정수 등) | | | | | | |
| 동료·펫: 영입 여부 / 배치 / 레벨 | | | | | | |
| 퀘스트: 수락·진행·완료 / 일일 퀘스트 날짜 키 | | | | | | |
| 지역·던전: 현재 지역 / 심연 층·진행 / 해금 지역 / 등대 재점화 | | | | | 초기화 시 던전 잔류 없음(`QA-022`), 그 외 보존 | |
| 클라우드: 서버 저장 버전·updated_at(타임스탬프) / 로컬 revision·마지막 저장 시각 | | | | | 최신 정상 저장 보존, 경합 시 최신 유지(`QA-001`) | |
| 설정(사운드·흔들림·언어 등) | | | | | 초기화 시 복원 대상인지 계약 확인 | |
| 3곳 대조: HUD / 저장소 원문 / 서버 값 | | | | | 모두 동일 | |

**액션별 변경·보존 계약 (확인 필요 항목 포함)**

| 액션 | 변경 대상(예상) | 보존 대상(필수 확인) | 관련 |
|---|---|---|---|
| 전직(1차/2차) | 직업·전직 단계, 전직 배율, 해금 스킬, 비용 차감 | 레벨·누적 EXP, 잔여 골드, 장비 UID·강화, 가방, 퀘스트·던전 진행, 동료·펫 | QA-038 · QA-039 · QA-040 · T08 |
| 직업 전환 | 직업, 스킬 적합성 | SP 합계, 패시브 정합성, 장비·가방 | QA-038 · T08 |
| 프리셋 적용 | SP 배분, 패시브 | 미리보기·소모량, 미사용 포인트 처리, 원래 빌드 ID | QA-012 · QA-040 · T08 |
| 초기화 | 정책에 따른 세이브 전체 | (초기화 전) 명시 확인·취소, 기존 저장 보호. 초기화 후 던전 잔류 없음, 새 세이브 정상 유지 | QA-006 · QA-022 · T38 |
| 서버 불러오기·클라우드 덮어쓰기 | 로컬 상태 | 최신 정상 저장 보존, 기기 간 타임스탬프 비교 | QA-001 · T20~T23 |

**기록 순서**
1. 액션 전: UI 스냅샷 + 저장소 원문(필요 필드)을 캡처한다.
2. 액션을 1회 실행한다 → 액션 직후 UI 스냅샷.
3. 새로고침·재실행 후 같은 필드를 다시 캡처한다.
4. 다른 탭·다른 기기(있으면)에서 서버 기준 값으로 대조한다.
5. 차이를 표에 적고, "기대" 열과 비교한 뒤에만 판정한다.

### 3.C 성장·난이도 밸런스 비교 표 (`QA-041` 참고)

참고: Marco Labate의 노력-보상 비교표 형식 + `qa/reports/QA_GAMEPLAY_BALANCE_20261227.md`의 T30/T31 확장 측정축.
- 동일 조건 고정: 직업·전직 단계, 레벨, 장비·세트·강화 단계(장비 UID), 스킬·패시브·특화, 동료 조합, 수동/자동·배속, 지역·적·난이도.
- 반복 샘플은 각 조건 **3회 이상**, 평균과 함께 최소~최대 범위를 기록한다. 단일 실행값으로 결론 내리지 않는다. 격리 세이브 사용.
- "한 방 처치" 자체를 모두 FAIL로 보지 않는다. 낮은 레벨의 기존 지역에서 고레벨 캐릭터가 쉽게 이기는 것은 성장 체감이다. 다만 **권장 레벨 콘텐츠·정예·보스까지 싸움이 무의미하게 끝나거나 모든 클래스가 같은 빌드로 압도하면 FAIL**이다(`QA_GAMEPLAY_BALANCE` 수용 기준). 목표 수치는 측정 후 제안·승인 대상이다.

**표 C-1. 구간별 전투·성장 페이싱 (비어 있는 셀은 실행 후 기입)**

| 케이스 | 구간(권장 Lv) / 적 유형 | Lv·전투력 | 평균 전투 시간 TTK(초, 배속 1 기준) | 플레이어 행동 수 : 적 행동 수 | 한 방 처치율(%) | 사망/시도 | EXP/분 | 골드/분 | 정수/분 | Flag | 판정 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C-01 | 초원(권장 Lv1) — 일반 / 정예 / 보스 | | | | | | | | | | NOT_TESTED |
| C-02 | 안개숲(권장 Lv5) — 일반 / 정예 / 보스 | | | | | | | | | | NOT_TESTED |
| C-03 | 태양 유적 사막(권장 Lv8) — 일반 / 정예 / 보스 | | | | | | | | | | NOT_TESTED |
| C-04 | 서리 설원(권장 Lv11) — 일반 / 정예 / 보스 | | | | | | | | | | NOT_TESTED |
| C-05 | 룬 심연 던전(권장 Lv14) — 층 / 보스 | | | | | | | | | | NOT_TESTED |
| C-06 | 전직 후 Lv40 — 기존 지역 | | | | | | | | | | NOT_TESTED |
| C-07 | Lv42·전투력 27,110 사례 — 기존 지역 | | | | | | | | | | NOT_TESTED |
| C-08 | Lv40+ 도전 콘텐츠(정예·보스·던전 티어) — 콘텐츠 존재 여부부터 기록 | | | | | | | | | | NOT_TESTED |

- 지역·권장 Lv(1/5/8/11/14)는 `QA_GAMEPLAY_BALANCE_20261227.md`가 소스 확인으로 기재한 현행 값이다. `Flag` 예: `dominant / grind risk`, `under-rewards effort`, `정상`.

**표 C-2. 성장 페이싱 타임라인 (신규 Lv1 시작, 격리 세이브)**

| 마일스톤 | 도달까지 실제 활동 시간 | 레벨 | 전투력 | 수행 퀘스트·지역 | 누적 골드 / 정수 | 비고 | 판정 |
|---|---|---|---|---|---|---|---|
| M-01 리아 튜토리얼 완료 | | | | | | | NOT_TESTED |
| M-02 첫 등대 수호자 격파·안개숲 해금 | | | | | | | NOT_TESTED |
| M-03 현행 1차 전직 경계(Lv5+300G) | | | | | | 현행 조건 — Phase 7 회귀 유지 | NOT_TESTED |
| M-04 현행 2차 전직 경계(Lv10+1500G) | | | | | | 현행 조건 — Phase 7 회귀 유지 | NOT_TESTED |
| M-05 마지막 현행 지역 클리어(권장 Lv14) | | | | | | | NOT_TESTED |
| M-06 룬 심연 던전 5층 클리어 | | | | | | | NOT_TESTED |
| M-07 Lv40 도달(QA-041 보고 시점) | | | | | | | NOT_TESTED |
| M-08 Lv42·전투력 27,110 사례 | | | | | | 사용자 화면 증거 기준값 | NOT_TESTED |
| M-09 신규 전직 기준 Lv50 / Lv100 도달 | | | | | | 사용자 지정 기준(Phase 8, 미구현·승인 대상) | NOT_TESTED |

**표 C-3. 활동별 시간 대비 보상 비교 (Marco Labate 형식 그대로)**

| 활동 | 평균 시간 | 실패율·사망 | 보상 산출(골드/EXP/정수) | 보상/분 | Flag | 판정 |
|---|---|---|---|---|---|---|
| 일반 사냥 | | | | | | NOT_TESTED |
| 정예·보스 | | | | | | NOT_TESTED |
| 심연 던전 | | | | | | NOT_TESTED |
| 일일 퀘스트 | | | | | | NOT_TESTED |
| 방치 보상 복귀 | | | | | | NOT_TESTED |
| 협동 던전(로컬 시뮬레이션 / 실온라인 구분해 기록) | | | | | | NOT_TESTED |

- 기록 항목: 진행 상태, 난이도·수정자, 완료 시간, 수행 품질, 보상 구성(기본+보너스), 변동 범위. 조사 이유(가설)와 원인을 구분해 적는다.

### 3.D 단위 테스트 vs 실브라우저/실기기 증거 2열 매트릭스 템플릿 (`TEST_MATRIX.md` 방식)

참고: `ashglass-reliquary-public/docs/TEST_MATRIX.md`의 `Journey | Deterministic evidence | Browser evidence` 구조.

- **결정론적 증거**: 단위·도메인 테스트, 고정 픽스처·시드·쿼리 파라미터로 들어가는 격리 상태에서의 확인(수치·범위 포함).
- **실브라우저/실기기 증거**: 실제 브라우저(Playwright 등)·실Android 폰·PWA에서 같은 조건으로 관찰한 것. 기기·뷰포트·DPR·빌드 SHA를 적는다.
- 두 열 중 하나라도 비어 있으면 그 여정은 `NOT_TESTED`다. 결정론적 통과는 브라우저·실기기 증거를 대신하지 않는다. 구현자 자체 브라우저 검증과 독립 실기기 검증(`Tomi` 실폰, ChatGPT 독립 QA)은 구분해 적는다.

| 여정(Journey) | 결정론적 증거(단위·픽스처) | 실브라우저/실기기 증거 | 연결 T · QA | 판정 |
|---|---|---|---|---|
| 앱 시작·로딩·PWA 캐시 | | | T25 · T61 | NOT_TESTED |
| 새 게임 시작(초기 상태) | | | T01 | NOT_TESTED |
| 이동·목적지 도착 후 대기(5~30초) | | | T15 · T47 · T48 · QA-026 | NOT_TESTED |
| 수동 전투: 기본 공격·스킬·회복·차단 | | | T09~T12 · QA-014 | NOT_TESTED |
| 자동 사냥·배속 전환 | | | T10 · T29 | NOT_TESTED |
| 승리/패배/도주/리스폰(누적 횟수 포함) | | | T09 · T11 · QA-034 | NOT_TESTED |
| 보상 지급(전투·퀘스트·던전) 정확히 1회 | | | T04 · T11 | NOT_TESTED |
| 방치 보상·오프라인·날짜 경계 | | | T05 · T53 · T59 · T60 · QA-004 · QA-030 | NOT_TESTED |
| 성장·레벨업·장비 강화 | | | T06 · T07 · T30 · T31 | NOT_TESTED |
| 가방·장비·세트·자동 장착(아이템 정체성 보존) | | | T07 · T35 · QA-033 | NOT_TESTED |
| 직업 전환·전직·프리셋·특화 | | | T08 · T63~T66 · QA-012 · QA-038~QA-040 | NOT_TESTED |
| 던전 입장 → 층 → 보스 → 클리어 → 복귀 | | | T16 · T17 · QA-013 | NOT_TESTED |
| 초기화·서버 불러오기 | | | T38 · QA-006 · QA-022 | NOT_TESTED |
| 세이브/계속하기·버전 마이그레이션·손상 복구 | | | T01~T03 · QA-001 · QA-022 | NOT_TESTED |
| 일시정지·설정·접근성(Escape·포커스·대비·터치 크기) | | | T28 · T33 · T34 · QA-018 · QA-021 | NOT_TESTED |
| 반응형: 세로/가로/글꼴 200%/모션 축소 | | | T36 · T50 · QA-020 · QA-029 | NOT_TESTED |
| 백그라운드 복귀·라이프사이클 | | | T59 | NOT_TESTED |
| 온라인 파티·협동(실온라인 / Auth·RLS 포함) | | | T20~T24 · QA-015~QA-017 | NOT_TESTED |
| 콘솔/런타임 오류 0·성능 | | | T29 · T37 | NOT_TESTED |
| 완주(신규 Lv1 → 심연 던전 5층) | | | T51 (독립 전체 완주 미확인 기록 있음) | NOT_TESTED |

**명시적 미검증 릴리스 게이트 (매트릭스 마지막 줄에 유지)**
- 실제 휴대폰(Android 실폰) 실기기 검증, 200% 글꼴, 생명주기(T59)·날짜(T60)·PWA(T61), 2클라이언트 실온라인/Auth RLS, 최신 세이브·전투·장비 회귀, 독립 전체 완주(현재 0회 기록).
- Phase 7 출시 판정은 기존대로 BLOCKED이며, 구현자 자체 테스트만으로 게이트를 열지 않는다(`QA.md` 기준).
- 참고: ashglass 매트릭스는 물리 컨트롤러, iOS/Android/Windows/Safari 부팅, 실 GPU 지속 120 FPS를 별도 미래 게이트로 남겼다. `Sword & Rune`도 같은 형식으로 남은 실기기·환경 게이트를 마지막에 한 줄로 적는다.

### 3.E `Sword & Rune`용 단일 버그 기록 체크 항목

참고: Jumbo Jelly(필드·Coverage·Severity/Priority 분리), Reptarus(2트랙·라이프사이클), PokéRogue(`[Bug]` 제목·P0~P3 라벨), `QA.md` 제5절 실행 양식.

**ID·상태 원칙 (필수)**
- **기존 `QA-NNN` ID 재사용**: 새 기록 전에 `QA.md` 이슈 목록(현재 `QA-001~QA-041`)과 상세 보고서(`qa/reports/`)를 검색한다. 동일 증상이면 기존 ID의 해당 행·상세 보고서를 갱신하고 새 ID나 같은 요구사항을 중복 추가하지 않는다. 새 증상만 `QA.md`에서 다음 번호를 부여받는다.
- 테스트 실행은 기존 `T01~T66`에 연결한다. 새 테스트 시나리오가 필요하면 해당 상세 보고서에서 QA 담당이 번호를 부여한다(`T59~T61`처럼).
- **상태 구분**: `TODO` / `IN_PROGRESS` / `IMPLEMENTED` / `VERIFIED`를 구분하고, 상태의 단일 기준은 `BACKLOG.md`다. `VERIFIED`는 독립 검증 근거가 있을 때만, 구현 없이 완료·실제 검증 없이 VERIFIED 금지. 구현자 자체 테스트는 `IMPLEMENTED` 근거일 뿐이다.
- 관찰 표기(`USER_REPORTED`, `OBSERVED`, `SOURCE_REVIEWED`, `NOT_TESTED`, `PASS`/`FAIL`/`PARTIAL PASS`, `REOPENED`)는 기존 QA 보고서 관례를 따른다.
- `PROGRESS.md`에는 시간순 이력만 누적한다. 같은 내용을 여러 파일에 복제하지 않는다.

**단일 버그 기록 체크리스트**

- [ ] **ID**: 기존 `QA-NNN` 검색·대조 완료. 동일 증상은 재사용, 새 증상은 `QA.md`에서 부여.
- [ ] **연결 테스트**: 기존 `T-NN`에 연결(예: T04, T53, T59, T60).
- [ ] **제목**: "무엇이 어디서(어떤 조건에서)" — 80자 내외, 필요 시 `[Bug]` 또는 `[영역]` 접두(예: `[Bug] 방치 보상 수령 직후 새로고침 시 보상 소실`).
- [ ] **상태**: `TODO` / `IN_PROGRESS` / `IMPLEMENTED` / `VERIFIED` 중 하나. `BACKLOG.md` 기준으로 갱신.
- [ ] **담당·역할**: 구현 담당과 독립 QA(및 실기기 보고)를 구분. 구현자 자체 검증과 독립 검증을 분리 표기.
- [ ] **빌드**: 브랜치, 커밋 SHA, 배포 URL(캐시 구분 쿼리 포함), 배포 버전.
- [ ] **환경**: 기기·OS·브라우저, 뷰포트(CSS px)·DPR, 글꼴 크기(200% 여부), 입력 방식(터치/키보드/게임패드).
- [ ] **세이브 초기 조건**: 세이브 버전, 레벨·직업·전직 단계·장비 요약, 픽스처·시드·쿼리 파라미터(있으면). 토큰·개인정보·실계정 자격 증명 금지.
- [ ] **사전 조건**: 지역, 파티, 온라인 여부, 진행도, 필요한 문 열림 상태.
- [ ] **재현 단계**: 번호, 한 단계 한 행동, 알려진 시작 상태부터. **재현율**(예: `5/5`, `3/5`, `1회 관찰`)과 시도 횟수.
- [ ] **기대 결과**: 근거 문서·수식·수용 기준 인용(`QA.md` 해당 행, 상세 보고서, `MOBILE_UI_UX_REFERENCE.md` 절).
- [ ] **실제 결과**: 관찰된 그대로(수치·시간·표시 문구).
- [ ] **증거**: 스크린샷·영상 파일명과 캡처 시각, 콘솔/page error 로그, 저장소 원문 전후값, 3.B 스냅샷 표, 콘솔 오류 건수.
- [ ] **심각도·우선순위**: 기존 프로젝트 표기(`P0`/`P1`/`P2`…) 유지. Severity × Priority 2축 분리는 도입 전까지 기존 표기만 쓴다(제2.2 R10 참고).
- [ ] **영향 범위·워크어라운드**: 특정 직업·기기·모드·진행도 한정 여부, 재현 빈도(가능하면).
- [ ] **연계 ID**: 관련·중복·회귀된 기존 `QA-NNN`.
- [ ] **검증**: 검증자(독립 여부), 빌드, 날짜, 결과(PASS/FAIL/PARTIAL). 확인 못 한 항목은 `NOT_TESTED`로 남긴다.
- [ ] **사후 갱신**: `BACKLOG.md` 상태, `QA.md` 해당 행, 상세 보고서(`qa/reports/`), `PROGRESS.md` 이력 — 각 문서의 역할에 맞는 위치만 갱신.

**라이프사이클 대응(참고 — Reptarus 템플릿 → 기존 `Sword & Rune` 표기)**

| Reptarus 상태 | `Sword & Rune` 대응 표기(제안) |
|---|---|
| New | `TODO` (접수 시 `USER_REPORTED`·`OBSERVED`·`SOURCE_REVIEWED` 등 관찰 표기) |
| Triaged | `QA.md` 등록·우선순위/담당 확정(`BACKLOG.md` 반영) |
| In Progress | `IN_PROGRESS` |
| Fixed | `IMPLEMENTED` (구현자 테스트 근거) |
| Verified | `VERIFIED` (독립 검증 근거) |
| Reopened | `FAIL` / `REOPENED` (기존 관례 예: `P1 REOPENED`) |
| Won't Fix / Duplicate | 기존 이슈로 통합·종결 표기(중복이면 기존 ID에 연결) |

**정식 트리아지 2트랙(참고)**: 실사용 중 발견한 사용자·실기기 보고는 빠른 메모(캡처·발견 경로·기기)로 접수 → QA 담당이 `QA.md` 행과 상세 보고서(정식 필드)로 승격한다. 두 트랙 모두 같은 `QA-NNN`을 공유한다.

**출처 포맷 참고(도입 전까지 기존 표기 유지)**: Severity 4단계(Critical/Major/Minor/Cosmetic 또는 P0~P3)와 Priority 4단계(P1 Fix before release / P2 Fix soon / P3 Fix when possible / P4 Backlog)를 나누는 방식은 Jumbo Jelly·Reptarus가 쓴다. `Sword & Rune` 도입 여부는 QA 담당이 결정한다.

---

## 4. 기존 문서 무변경 원칙

- 이 작업은 `docs/development-plan/qa/QA_EXTERNAL_REFERENCES.md` **신규 파일 1개 추가**만 한다. `AGENTS.md`, `QA.md`, `BACKLOG.md`, `PROGRESS.md`, `README.md`, `ROADMAP.md`, `MASTER_PROMPT.md`, `MOBILE_UI_UX_REFERENCE.md`, `qa/reports/*`, 게임 소스, `gh-pages` 배포 산출물은 어느 것도 수정·덮어쓰지 않는다.
- `QA.md` 제1절 문서 표에 이 문서 링크를 추가하는 일은 QA 담당의 별도 작업으로 남긴다.
- 이 문서를 갱신할 때도 이 파일 1개만 수정하고, 기존 `origin/main` 변경분을 확인한 뒤 충돌 없이 반영한다(`AGENTS.md` 규칙: 강제 푸시 금지, 작업 전·푸시 전 `origin/main` 확인).
- 이 문서는 상태를 판정하지 않는다. 실행 결과는 `QA.md` 제5절 양식에 따라 `BACKLOG.md`·`QA.md`·상세 보고서·`PROGRESS.md`에 기록한다.
