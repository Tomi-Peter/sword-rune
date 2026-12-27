# PROGRESS — 에이전트 인계 및 변경 이력
기준일: 2026-12-26 (KST).
현재 개발 담당: Muse. QA/수정 요구사항 담당: ChatGPT. 최종 결정: Tomi.

## 현재 상태
- Phase 0~4: 사용자 보고 기준 완료. 후반 콘텐츠/전직/전체 회귀는 아직 ChatGPT가 직접 검증하지 않음.
- Phase 4.5: 공개 README에는 revision/timestamp/writerId, IndexedDB 트랜잭션, Single Writer, v5 마이그레이션 구현이 기재되어 있음. 실제 최신 빌드 검증이 필요함.
- Phase 5: 진행 중(Muse). 실제 두 기기 온라인 연결은 미검증. README는 로컬 시뮬레이션 기본, 서버 URL 입력 시 WebSocket 전환 및 연결 실패 폴백을 설명한다.
- Phase 6/6.9/7: 예정. BACKLOG.md에 필수 수정 항목 및 QA를 배정했다.
- 실제 게임 배포: https://tomi-peter.github.io/sword-rune/
- 공개 배포 트리: gh-pages/README.md, icon.svg, index.html, manifest.webmanifest, sw.js. README에서 phase1/src/domain.ts, data.ts, main.ts, server/, render.yaml, docs/Phase45Architecture.md를 언급하지만 배포 파일 트리에 원본은 없었음.
- main: 개발 관리 문서의 기준. Muse는 실제 소스 경로/작업 브랜치/최신 커밋을 아래에 기록해야 한다. 아직 확인되지 않은 원본 위치를 단정하지 않는다.

## Muse가 다음 작업 전 기입할 사항
- 개발 원본 위치 및 작업 브랜치:
- 최신 작업 커밋 SHA:
- 현재 진행 중인 이슈 ID 및 세부 작업:
- Phase 5 구현 완료/미완료 목록:
- 실행/빌드/배포 명령 및 실제 테스트 결과:
- 보류·충돌·필요 사용자 승인:
- 다음 작업:

## 인계 이력
| 날짜 | 담당 | 내용 | 결과/다음 단계 |
|---|---|---|---|
| 2026-12-26 | ChatGPT | 초반 플레이 QA: Lv1~4, 첫 보스, 등대 재점화, 안개숲 해금. 전투 카메라/승리 모달/메뉴/스킬 프리셋 문제 기록 | QA.md 및 BACKLOG.md |
| 2026-12-26 | Tomi | 심연 몬스터 처치→재입장 반복 현상 보고, 명확한 던전 완료 구조 요청 | GP-006, 6.9 |
| 2026-12-26 | Tomi/ChatGPT | 중앙 GitHub 문서 관리, Muse 개발/ChatGPT QA·수정 MD 작성 역할 분리 | main 문서 기준; 게임 코드는 변경하지 않음 |

## 후속 기록 양식
### YYYY-MM-DD — 담당 / 이슈 ID
- 시작 기준(브랜치·SHA·버전):
- 작업 요약/수정 파일:
- 커밋 및 배포 링크:
- 테스트 결과(PASS/FAIL/BLOCKED/NOT_TESTED):
- 남은 이슈/부작용/충돌:
- BACKLOG 상태:
- 다음 담당과 다음 작업:

작업 내용이 없는데 완료 상태를 변경하지 않는다. 날짜와 실제 확인 근거를 남긴다.

### 2026-12-26 — ChatGPT / RUN-002 (QA-001, QA-004, QA-015~017)
- 시작 기준: gh-pages b134333081bc0432608adb6720b117a54457d7f9 / 공개 배포 URL에 최신 온라인 메뉴 표시.
- 실제 QA: 최신 탭 간 Lv2/재화/리아 퀘스트 상태 동기화, 협동 정산 이후 신규 탭 Lv5/1,229골드/71정수 로드 PASS(부분). 이전 테스트 Lv4 탭과 신규 최초 Lv1 차이는 기존 저장 이력 때문에 원인 미확정. 로컬 게스트/저장/불러오기/파티 4인/3웨이브 클리어 확인.
- 실패/리스크: 탭 동기화 뒤 방치 팝업의 이전 Lv4·등대 보너스와 현재 Lv5·초원 0/3 불일치; 파티 없이 협동 입장; 저레벨 로컬 시뮬레이션 보상이 일반 캐릭터로 반영되어 2회 만에 Lv2→Lv5. 실시간 전투 대신 결과 로그만 표시됨.
- 실제 2기기 네트워크·원격 서버/경합 저장·중복 요청 검증은 NOT_TESTED. 현재 버전은 로컬 시뮬레이션. 구현 상태를 VERIFIED로 변경하지 않음.
- 문서 갱신: QA.md RUN-002 및 QA-015~017, BACKLOG.md FIX-001/002·NET-001~003·UI-002·GP-006/007 업데이트. QA 확인만 수행, 소스/배포 코드 변경 없음.
- 다음: Muse는 현재 Phase 5 범위에서 입장 정책(NET-002), 시뮬레이션 보상 격리/권위 검증(NET-003) 및 저장 팝업 불일치(FIX-002) 영향 분석·재현·수정 후 테스트 기록. UI/던전 연출·밸런스는 후속 단계에 유지. ChatGPT는 수정 배포 후 재검증.

### 2026-12-26 — ChatGPT / RUN-003 UI (QA-010/018~021 등)
- 기준 빌드: gh-pages b134333081bc0432608adb6720b117a54457d7f9. 원격 Chrome 주 뷰포트 1363×936 CSS px.
- 6개 메뉴의 실제 클릭 전환 확인(PASS). 모달 전체/가시 높이: 캐릭터 1814/724, 퀘스트 2051/724, 온라인 1130/724; 초기 닫기 버튼 비가시, 설정 388/388, 빈 가방 327/327, 동료 449/449. 잠금과 활성 버튼 CSS 동일, 설정 닫기 후 강조 잔류, Escape 닫기 미작동, 이름표 겹침 및 잔상 관찰. 세로 형태 500×860 전환 순간 중앙 맵 약 40% 표시(안정된 세로/실기기 추가 검증 필요).
- QA.md RUN-003 및 QA-018~021, T33~38 추가. BACKLOG UI-001~004/ART-001/FIX-002/REL-001 갱신. 기존 QA-010 등 중복 생성하지 않음.
- 현재 Phase 5 게임 코드는 변경하지 않음. Phase 6 필수 UI/UX 및 비주얼 개선으로 배정. 초기화 위험 표시/데이터 검증은 4.5 범위. 실제 모바일, 장비가 있는 가방, 전투 중 프레이밍/자동 사냥은 후속 재검증.

### 2026-12-26 — Muse / Phase 6 + RUN-002·003 적용 + Supabase + develop 브랜치
- 시작 기준: main 관리 문서 전체(AGENTS.md, README/MASTER_PROMPT/ROADMAP/PROGRESS/BACKLOG/QA) 및 RUN-002·RUN-003 확인. gh-pages b134333.
- 실제 개발 원본: Muse 워크스페이스 `~/workspace/sword-rune/` (phase1/ 클라이언트, server/ Node 서버, assets/ 바이너리 에셋, docs/). GitHub 작업 브랜치 **develop** 신규 생성(main에서 분기), 소스 스냅샷 커밋 `6f6c77cb2440184c5b658929f35f740bc2ff41a2` (53개 텍스트 파일: phase1/src, 빌드 설정, QA 스크립트, server/, docs/, supabase/migrations). 바이너리 에셋 45개는 커넥터 UTF-8 제한으로 제외, ASSETS_MANIFEST.txt에 목록 기록. 비밀키/.env/node_modules 제외.
- Supabase: 무료 프로젝트 **sword-rune**, Seoul **ap-northeast-2**, Project URL https://dmapbchobhcakdxnilod.supabase.co, ref dmapbchobhcakdxnilod, publishable key는 클라이언트 코드(phase1/src/online.ts SUPABASE_PUBLISHABLE_KEY)에만 기록. 비밀키/DB 비밀번호 기록 없음. GitHub Tomi-Peter/sword-rune 연결, production branch main. 스키마 마이그레이션 `supabase/migrations/20261226234000_sword_rune_online.sql` (sr_players/sr_coop_sessions + RLS) main에 반영해 GitHub 연동으로 적용되게 함. 적용 전 REST 확인 결과: 테이블 없음(PGRST205) — 마이그레이션 적용 후 재확인 필요.
- Phase 6 구현 (IMPLEMENTED, ChatGPT VERIFIED 대기): 타이틀 화면, 지역/보스 배너, 황동·양피지·청록 UI, SVG 아이콘(내비/스킬/아이템/재화), 메뉴 고정 헤더·닫기+내부 스크롤, 캐릭터 탭(능력치 전신/직업·전직/스킬 트리 노드), 가방 그리드+필터+등급 테두리+비교, 동료 초상 카드, 퀘스트 종류 탭+진행바+지역 이동 탭, 가로 좌우 분할, 동료 솜이 비숑 프리제 에셋, 접촉 그림자, 베이크 프레임 선명도 0.5→0.75, Escape 닫기/aria, 닫기 후 모험 강조 복귀, disabled 스타일 구분.
- RUN-002 수정: QA-015 협동 던전 파티 2인 이상 필수(UI 비활성+권위 로직 동일 검증), QA-016 로컬 시뮬레이션 보상 실제 세이브 미반영(테스트 모드 명시), QA-004 방치 모달 revision 변경 시 재계산. QA-017 실시간 협동 플레이/Edge Function 권위 판정은 미해결(NET-001).
- Supabase 어댑터 구현: 온라인 화면 'Supabase 실서버로 연결' 버튼, 게스트/가입/로그인, 서버 저장/불러오기, 친구 코드, 파티 생성/합류/초대, 공유 월드 위치, 협동 정산 기록. 협동 판정은 아직 클라이언트 resolveCoopDungeon + 세션 기록이며 Edge Function 이전이 잔여.
- 테스트: 단위 29/29 PASS. Playwright 390×844 Phase 1·2·3·4·5·6 및 QA fixes 전부 PASS, 콘솔 에러 0(Phase 5 폴백 검증용 의도적 WebSocket 에러 1건 제외), 가로 844×390 오버플로 0. Phase 5 시뮬레이션 협동 골드 변화 0 확인(QA-016). 헤드리스 FPS 탐험 20/전투 16(소프트웨어 렌더링, 실기기 60FPS 미확인).
- 배포: gh-pages 커밋 `47bc76cece420e1cb660ff3c3c6a5c20a9db7783`, https://tomi-peter.github.io/sword-rune/?r=6 HTTP 200, 라이브/로컬 index.html SHA-256 `43f9b894…` 일치.
- 미해결: Supabase 마이그레이션 적용 확인 및 실제 2클라이언트 실온라인 검증(T20~24), Edge Function 권위 판정, 손그림 프레임 시트, 실기기 성능/사운드/PWA 설치, GP-002/004~007/012(Phase 6.9).
- 다음: ChatGPT RUN-003 재검증(UI-001~004/ART-001) 및 Supabase 실온라인 QA. Muse는 Phase 6.9 착수 전 사용자 승인 대기.

### 2026-12-26 — Muse / develop 브랜치 완료 + Supabase 마이그레이션 검증
- develop 브랜치: main에서 생성, 소스 스냅샷 `6f6c77cb2440184c5b658929f35f740bc2ff41a2` + grants 마이그레이션 `a5d5107c03150bf80e50d1045c1546eac1b9515b`. 원본 경로/구조는 위 Phase 6 기록 및 develop README 참조.
- Supabase 마이그레이션 GitHub 연동 적용 확인: sr_players 테이블 생성됨, 초기 GRANT 누락(42501) → `20261226235500_sword_rune_grants.sql` main `95f32e864941fd2aca62c8096c90ebb53dad0151` 반영 후 REST select 200, 게스트 행 insert 201 확인(QA검증 테스트 행 1개 잔존).
- 남은 실검증: 실제 2클라이언트 파티/공유 월드/협동(T20~24), Edge Function 권위 판정.

## Phase 6.9 (2026-12-26, Muse IMPLEMENTED, ChatGPT VERIFIED 대기)
- GP-002 수동 집중 대상(적 클릭, 피해 +15%), GP-003 자동사냥 누적 표시·체력 30% 미만 안전 중지, GP-005 퀘스트 칩 자동이동 취소, GP-006 프리셋 적용 전 확인/포인트 미리보기, GP-007 동료 AI 모드(균형/공격/지원), GP-010 TTK 표시·도메인 밸런스 함수.
- GP-012/GP-006(백로그) 심연 던전 5층 재설계: 층별 진행/층 보상/최종보스 종료/최고 층·클리어 기록/상위 난이도 4단계 해금/무한 심연 분리/나가기 선택.
- 배포 https://tomi-peter.github.io/sword-rune/?r=69 HTTP 200, 라이브 해시 5918b479… 로컬 일치, gh-pages d9c569e8de0c44c42c65a0cf5e3e5d06982c9113, develop 6ae62e338ada0c1a3a2821022378d4a8a67bcf9c.
- 테스트: 단위 31/31 PASS, Playwright qa_phase69 (던전 패널/1층/프리셋 확인/AI 모드/가로 오버플로 0, 콘솔 에러 0), Phase 6 회귀 PASS.
- 미해결/미확인: 실제 2클라이언트 온라인, 실기기 60FPS/사운드, 손그림 프레임, 탐험 신규 콘텐츠 확장(GP-004 잔여), 장기 밸런스 실플레이.
- 다음: Phase 7 독립 QA (ChatGPT).

### 2026-12-27 — ChatGPT / Tomi — 모바일 우선 실플레이 QA
- [QA_MOBILE_PLAYTEST_20261227.md](./qa/reports/QA_MOBILE_PLAYTEST_20261227.md)에 사용자 보고와 소스 검토 및 제한된 직접 플레이 결과를 독립 보존. QA-022~031, T39~54. 기존 Muse Phase 6.9 기록 유지. 과거 동시 갱신으로 빠진 긴급 QA를 복원.
- 다음 작업: Muse FIX-003 P0 먼저 수정·격리 테스트, GP-008 이동/조작, UI-005/ART-003/GP-009 전투·펫, UI-006 지역 이동·전체 모바일 UI, FIX-002/GP-007 방치·경제 재검증. 실제 폰에서 직접 터치·5~30초 기다리기·목표 유지·가림 없는 조작 기준 테스트, 구현 커밋/기기/스크린샷/결과 기록. 코드 직접 변경 없음. ChatGPT 독립 실행 모바일/실기기 미검증. 두 에이전트는 최신 SHA 읽기 후 기록 병합, 독립 보고서 덮어쓰기 금지.

### 2026-12-27 — Muse / Phase 7 QA + 모바일 실플레이 QA-022~031 적용 (IMPLEMENTED, ChatGPT VERIFIED 대기)
- 기준: main 182c461 (QA_MOBILE_PLAYTEST_20261227.md, BACKLOG FIX-003/UI-005/ART-003/GP-008/GP-009/UI-006), develop 6ae62e3, gh-pages d9c569e.
- FIX-003/QA-022 P0: reset epoch 세대 도입(구세대 revision이 새 세이브를 덮지 못함), resetting 플래그로 pagehide/주기 저장 차단, 초기화 시 히어로 마을 좌표(430,1010) 이동, IDB 쓰기 직렬화, debug reset 동일 경로. 던전→초기화→새로고침 Lv1/30골드/마을/quest talk/epoch 1 검증 PASS.
- QA-026/027: 퀘스트 이동 상태(questMove/interactWait) — 도착 시 정지·상호작용 대기, 자동사냥 재개 금지, 이동 퀘스트 중 강제 전투 방지(처치/보스 퀘스트 제외).
- QA-023: 전투 중 필드 POI 전체 숨김, 적 거리/카메라 조정, 이름표·HP바 분리, 데미지 숫자 분산·축소. QA-024: 펫/동료 실제 이동 방향+히스테리시스. QA-025: 솜이 설명 비숑 프리제 정정, 미영입 펫 전투 중 서포터로 표시.
- QA-028: 미니맵 클릭/포털 → '지도 · 지역 이동' 분리(퀘스트 탭 없음), 퀘스트 메뉴는 퀘스트만. QA-029: 터치 타겟 44px(장비/닫기/탭/배속). QA-030: 방치 보상 revision 가드 제거(주기 저장이 revision을 올려 버튼이 무한 재계산되던 원인), 수령 시점 재계산·단일 지급 검증(+90골드). 온라인 폴링 완화(snapshot 2s/move 1.5s, 무료 티어).
- Phase 7 검증: 단위 32/32 PASS. Playwright 390×844 전 메뉴/전 지역(5)/전 직업(4)/심연 5층 클리어(기록·난이도 해금)/저장 재로드/다중 탭 동기화/가로 오버플로 0/PWA manifest·SW PASS, 콘솔 에러 0. Phase 1·2·4·6·6.9·QA fixes 회귀 PASS. Phase 3 스크립트는 구 3웨이브 전제+배속 클릭 타이밍으로 FAIL(스크립트 노후, 던전 5층은 Phase 7 스크립트로 검증).
- 온라인: Supabase REST 2계정 생성/파티 합류(2인)/협동 세션 기록 201 검증. 브라우저 2클라이언트 실플레이는 실행 환경 프록시 터널 실패로 NOT_TESTED. NET-001 권위(Edge Function/Auth RLS) 잔여로 릴리스 판정은 BLOCKED.
- 배포: gh-pages b14494ee4898f34b2b7b6946e667f1438fd74b02, https://tomi-peter.github.io/sword-rune/?r=7 HTTP 200, 라이브/로컬 SHA-256 28432b1e… 일치. develop 752fbd7f361e348873c9f9d76fd8965835670697.
- 미확인/잔여: 실기기 모바일 터치·60FPS·사운드·PWA 설치, 브라우저 2클라이언트 실온라인, NET-001 권위 모델, 손그림 프레임, 전투 이름표 겹침 최종 판정(ChatGPT 재검증).

### 2026-12-27 — Muse / NET-001 권위 판정 + Phase 6 디자인 겹침·축소 전수 적용 (IMPLEMENTED, ChatGPT VERIFIED 대기)
- 기준: main 88d03d8 (QA-022~031 적용 완료 상태) 이후 신규 QA 없음 확인. 남은 P0 NET-001, 사용자 스크린샷 겹침 보고, 브라우저 QA 15항목, 디자인 확정 리스트를 Phase 6에 통합.
- NET-001: Supabase RPC `sr_resolve_coop` (SECURITY DEFINER, 마이그레이션 20261227010000, main 256f388) — 파티 멤버십/전투/보상/캐릭터 정산을 서버가 결정, 멱등 키로 중복 지급 방지, sr_coop_sessions 직접 insert 권한 회수(위조 차단). 클라이언트는 RPC 호출만. 실서버 검증: 2인 파티 승리·보상 550G/440EXP/24정수 정산·재호출 idempotent·위조 insert 401·파티 1인 거부 PASS.
- Phase 6 디자인 규격 (겹침 0 기준): HUD 축소(초상 48/바 96/미니맵 68/지역라벨 분리), FPS 구석 배치(탐험 우하단·전투 좌측), 재화 분리, 행동 게이지 좌측 상단(지역 라벨과 간격), 캐릭터 70/동료 62/솜이 40/몬스터 64·정예 76·보스 118, 전경 오브젝트 0.85배+전투 중 반경 360 투명(0.16), 이름표 13~15px·HP바 발밑 분리·토미 HP바 추가, 적 간격 각도 확대, 스킬 버튼 52/좌측 버튼 축소(터치 44 유지), 메뉴 패널 축소·탭 고정·스크롤 힌트, 텍스트 잘림 금지(keep-all/줄바꿈), 배너 중복 금지(보스 배너+토스트 동시 금지, 토스트 중복 억제·고정 위치), 지역 배너 축소, 타이틀 겹침 금지, 승리창 확인 버튼, 동료 일러스트 통일(object-fit/position), 지도 난이도 버튼 그리드, 가방 그리드 유지, 퀘스트 칩/카드 진행 수치 통일(currentObjectiveHtml), 자동사냥↔전투 오토 연동·설정 유지(save.autoBattle), SafeArea, 가로 HUD·캔버스 리사이즈 갱신, 레이어(그림자<캐릭터<이름표/HP<데미지), 데미지 숫자 분산, 하단 메뉴 축소(50px), 온라인/설정 패널 유지.
- 전체 지도: 미니맵 클릭 시 전체 지도 모달 — 지역명/권장 레벨/잠금, 포털 ◆, NPC ●, 보스 ●, 퀘스트 목표 ★, 현재 위치+목표 방향 화살표, 닫기/지역 이동 버튼.
- 검증: 단위 32/32 PASS(플레이키 봇 테스트 안정화 포함), Playwright 390×844 전투(사막 정예)/메뉴(캐릭터·동료·퀘스트·지도·전체지도)/가로 844×390 스크린샷 눈 검수, DOM 겹침 자동 검사 [] (profile/gold/minimap/region/atb/battleBtns/battleLeft/fps/nav pairwise), 콘솔 에러 0.
- 배포: gh-pages 026df989053c27dd464ac18476010d7ce589fb41, https://tomi-peter.github.io/sword-rune/?r=8 HTTP 200, 라이브/로컬 SHA-256 e3884a6915c9… 일치. develop 1d7de42086559746a5d51f9ab4c59bd9363aa9d3.
- 미확인/잔여: 실기기 터치/60FPS/사운드/PWA, 브라우저 2클라이언트 실플레이(REST/RPC 2계정은 PASS), Auth RLS 강화(게스트 모델 유지), 손그림 프레임 시트, ChatGPT 독립 재검증.

### 2026-12-27 — Muse / 스크린샷 수정 + 공격 순서 + 스크롤 보존 + 가방 아이콘 + 반복 QA (IMPLEMENTED, ChatGPT VERIFIED 대기)
- 규칙 확정(사용자): 항상 수정은 GitHub에 추가 기록한다.
- 사용자 스크린샷 수정: 전투 토스트 한 줄 말줄임 배너로 축소(몬스터 가림 제거), 몬스터 이름표/HP바 세로 스태거로 겹침 제거, 아군 피격 이펙트 빨간 실루엣(setTintFill) → 연한 틴트(setTint 0xffc4b8, 80ms), 젬/룬 정수 소수점(235.5) 버그 수정(방치 정수 floor, 세이브 마이그레이션 gold/essence/exp floor, HUD floor 표시).
- 행동 게이지 → '공격 순서'로 개명: 게이지 충전 ETA 순으로 순위 번호 배지(1~N), 다음 차례 ▼ 화살표+금색 강조+확대, '다음 차례: 이름' 표시, 순위 슬롯 균등 배치.
- 메뉴 스크롤 튕김 수정: showModal이 같은 패널 재렌더 시 scrollTop 보존(동료 강화 연속 클릭 등 전 메뉴 공통). Playwright 검증 scrollTop 305→305 유지.
- 가방 아이템 그림: 슬롯별 채색 SVG 아이콘(검/지팡이/활 구분, 투구/갑옷/신발/반지/목걸이), 등급별 아이콘 타일 배경+테두리, 강화 +N 배지, 장착 슬롯 아이콘, 3열 그리드, 정렬(전투력/등급/강화/이름)+슬롯 필터로 스크롤 축소. 옵션 누락 시 NaN 방어(opt ?? 0).
- 반복 QA(qa_sweep.py 신규): 390×844/360×740/844×390 3라운드, 전 메뉴(캐릭터/가방/동료/퀘스트/온라인/설정)+전 탭·필터·정렬 클릭+스크롤 하단+전체지도+전 지역 이동, NaN/undefined 텍스트·DOM 겹침·버튼 화면 밖 검사. 발견: 동료 plus 누락 시 체력 NaN, 없는 지역 travelTo 크래시(unlockText) → 둘 다 방어 수정 후 재실행 이슈 0. 기존 qa_overlap(DOM 겹침 []), qa_phase6(PASS, 1회 타이밍 플레이키 후 재실행 PASS), qa_fixes(PASS), qa_phase69(PASS), 단위 32/32 PASS, 콘솔 에러 0.
- 배포: gh-pages 8ccbfef(공격순서/스크롤) → 229b7d8(가방 아이콘) → 621148c(QA 가드), https://tomi-peter.github.io/sword-rune/?r=10, 라이브/로컬 SHA-256 e3277612… (배포 후 확인). develop 637626b → 912f257(qa_sweep 포함).
- 미확인/잔여: 실기기 터치/60FPS/사운드/PWA, 브라우저 2클라이언트 실플레이, Auth RLS, 손그림 프레임, ChatGPT 독립 재검증. 릴리스 판정 BLOCKED 유지.

### 2026-12-27 — Tomi/ChatGPT / RUN-006 + Phase 7.1 모바일 UI/UX 전면 정비 등록
- [QA_MOBILE_REGRESSION_20261227.md](./qa/reports/QA_MOBILE_REGRESSION_20261227.md): QA-032~035, T55~61 및 QA-020 추가 근거. 사용자 실기기 캡처(전투 결과/가방 22개)·제한된 독립 실제 플레이·최신 소스 후보를 구분. 가방 한 화면 중심 사용자 결정 반영. 정확한 실행 SHA/최신 동일 빌드 실기기 재검증 남음.
- [MOBILE_UI_UX_REFERENCE.md](./MOBILE_UI_UX_REFERENCE.md): Knighthood, Diablo Immortal, Torchlight: Infinite, AFK Journey, Sword x Staff 등 공개 UI 사례 기반의 독자적 설계 요구사항. 모든 화면(타이틀/모험/캐릭터/가방/동료/퀘스트/지도·던전/전투·결과/온라인/설정/대화·방치 등) 포함. 레퍼런스 직접 설치 플레이는 하지 않음.
- ROADMAP Phase 7.1은 Phase 7 출시 전 서브페이즈, BACKLOG 기존 ID에 추가 작업/테스트 연결. Muse: 최신 원본/문서/레퍼런스 확인→공통 디자인/가방 우선→모든 메뉴→실제 모바일 회귀→구현 커밋/배포/문서 갱신. ChatGPT/Tomi 독립 QA 후 승인. 기존 6/6.9 및 저장·온라인 기능 보존, P0 우선. 소스/배포/세이브 직접 수정 없음.

### 2026-12-27 — ChatGPT / Muse 실행 프롬프트 중앙화 및 페이즈 경계 확정
- [PHASE_7_1_MOBILE_UI_UX_PROMPT.md (당시 원본)](https://github.com/Tomi-Peter/sword-rune/blob/60d1e668eb5e5f0f0e690d3a6aae99afb26c1b9c/docs/development-plan/PHASE_7_1_MOBILE_UI_UX_PROMPT.md)을 main에 등록, AGENTS.md 및 MASTER_PROMPT/ROADMAP/BACKLOG/레퍼런스에 연결. 모바일 뷰포트/타이포/터치/가방/모달/전투 표시 기준 및 모든 화면 QA를 한 실행 지침에서 읽는다.
- Phase 7 QA → 7.1 UI 교정 → 7 통합 회귀/출시 게이트. 기존 4.5 저장, 5 네트워크, 6.9 게임 로직은 기존 ID에서 한 번만 수정하며 7.1과 중복 개발 금지. 최신 배포/원본에 이미 적용된 변경은 보존하고 미충족 UI만 보완·검증한다. 문서만 등록, 실제 코드 수정·실기기 테스트는 미수행.

### 2026-12-27 — Muse / Phase 7.1 모바일 UI/UX + QA-032~035·QA-020 적용 (IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- 기준: main 1882c06 (AGENTS/PHASE_7_1_MOBILE_UI_UX_PROMPT/MOBILE_UI_UX_REFERENCE/QA_MOBILE_REGRESSION), develop 912f257, gh-pages 621148c (r=10). 기존 구현 대조 후 미충족만 수정, 저장/온라인/경제/기능·아이템 UID 삭제 없음.
- QA-032 (GP-001/UI-006): 모달을 panel(전체 높이 관리 메뉴)/dialog(내용 높이 auto 짧은 팝업)로 분리. 승리/보스/던전 층·최종/사망/방치/보물상자/탐험/등대/프리셋·자동장착 확인/초기화 확인/협동 결과가 짧은 다이얼로그(보상 3열 칩). 실측 390×844 승리 228px, 방치 229px (기존 약 88% 높이 → 약 27%).
- QA-033 (UI-002/UI-006): 가방 전면 재구성 — 재화 1줄, 장착 6슬롯 소형 요약(탭=부위 필터+상세), 세트 1줄+자세히 펼치기, 필터/정렬/자동장착 컴팩트 1행(select+버튼), 5열 아이콘 그리드(등급/강화/장착✓/비교 점수 ↑↓점), 선택 시 바텀시트 상세(공·방·체 차이/세트/강화·분해 비용/장착, 장착 중 분해 금지), 자동장착 교체 미리보기 확인. 전 메뉴 밀도 축소(본문 13.5px, 카드 패딩 7px, 캐릭터 스테이지 204→138px, 동료 카드·직업 카드 축소, 퀘스트/온라인/설정 그룹화, 진행바 표시 수정), 터치 44px 유지.
- QA-034 (GP-005/GP-009/UI-005): 전투 중 파티 배치·영입·강화·AI모드/장비 장착·강화·분해·자동장착/직업·전직·특화·프리셋·스킬/퀘스트 보상/방치 수령/서버 불러오기·전환/협동/초기화/자동사냥 설정을 차단하고 메뉴에 '전투 중 — 종료 후 적용' 배너+버튼 비활성 표시(읽기 허용). 전투 중 필드 스프라이트 재생성 시 숨김, 종료 시 저장 파티 기준 1회 재구성으로 중복 0.
- QA-035 (GP-001/GP-006): 전투 결과 지연 콜백 토큰화(scheduleResult) — 새 전투/이동/초기화가 오래된 콜백 무효화, 메뉴 열림·전투 중이면 결과를 덮지 않고 대기 후 메뉴 닫을 때 표시, win/lose 멱등 가드로 보상 1회 정산, 던전 자동 다음 층 토큰 가드.
- QA-020 (UI-001): visualViewport 기준 크기 계산, resize/orientationchange/visualViewport resize마다 2px 임계로 setGameSize+refresh — stale FIT 스타일 스트레치 제거. 390×844/500×860/360×740/320×640/844×390 전환에서 내부/표시 종횡비 일치, 화면 채움 100% 실측.
- 검증: 단위 32/32 PASS. Playwright(qa_phase71.py 신규, 결과 phase1/qa/phase71-results.json·phase71-sizes.json) 390×844 가방 22/22 첫 화면·스크롤 0px·셀 69×69, 390×720 22/22, 360×640 22/22, 320×568 16/22(목표 12+), 412×915·412×780 22/22, 가로 844×390·740×360 첫 행 10개+내부 스크롤. 전 메뉴(캐릭터 능력치/직업/스킬·동료·퀘스트·온라인·설정) 첫 화면 핵심 기능·스크롤 0·닫기 가시·DOM 겹침 검사 0건, 스크린샷 눈 검수(phase71-*.png, 전후 비교는 기존 phase7-menu-*.png). 전투 중 동료 메뉴 잠금/필드 스프라이트 숨김/결과 대기→닫은 뒤 승리 다이얼로그/이중 winBattle 보상 중복 0 실측. qa_sweep 3라운드(390/360/가로 전 메뉴·탭) 이슈 0, 콘솔 에러 0.
- 배포: gh-pages 096c002f → 0a2af07d(짧은 뷰포트 밀도), https://tomi-peter.github.io/sword-rune/?r=71 HTTP 200, 라이브/로컬 SHA-256 일치 확인. develop e431d8d9 → 36b914ce (phase1/src/main.ts, phase1/index.html, qa_phase71.py, qa 결과 JSON).
- 미확인/잔여: 실기기 터치·큰 글꼴 200%·주소창 실변동·백그라운드 복귀(T59), 일일 날짜 경계(T60), PWA 캐시 교체(T61), 브라우저 2클라이언트 실온라인, Auth RLS, 손그림 프레임, ChatGPT 독립 QA·Tomi 실기기 승인. 릴리스 판정 BLOCKED 유지 (Phase 7 최종 게이트 전).

### 2026-12-27 — ChatGPT / RUN-007 직업·전직 화면 QA 및 개선안
- [QA_CLASS_ADVANCEMENT_20261227.md](./qa/reports/QA_CLASS_ADVANCEMENT_20261227.md): 공개 r71 웹 직접 캐릭터→직업전직→잠긴 2차, 프리셋 확인/취소, 잠긴 특화→스킬 탭 조작. 원격 1363×936에서 Lv.6/1252G/13SP 상태, 294px 내부 스크롤·잠금 표현 미흡·프리셋 예상 소비 없음 관찰; 사전 가드·취소 확인. 성공 전직/직업 전환/실제 투자 및 실폰 미실행. 소스 검토로 직업 전환/패시브/단계 표시 후보 확인. 
- 개선: 4개 콤팩트 후보→단계 계보→다음 행동/부족 조건, 프리셋과 특화 선택 상세 분리, 골드/SP/스킬·스탯 변화 확인. QA-036~040/T62~66, 기존 UI-002/004/006·GP-004/REL-001 연결. Muse는 현재 r71 구현과 격차만 수정, 7.1 UI 소유권 및 기존 GP-004 로직 범위 유지, 새 페이즈 없음. 소스 변경 없음. 독립 VERIFIED 대기.

### 2026-12-27 — Antigravity / RUN-008 독립 브라우저 플레이 QA (gh-pages 096c002f)
- **작성자(QA 진행자)**: Antigravity / **개발 담당**: Muse (`AGENTS.md`·`MASTER_PROMPT.md`·`ROADMAP.md` 기준) / **프로젝트 관리·최종 승인**: Tomi (기존 독립 QA: ChatGPT)
- 시작 기준: `gh-pages` `096c002f83bda852dd720db3f1686db52f51d356` (라이브 SHA-256 `51bf9f43…` 일치). 검증 직후 `gh-pages` `0a2af07d`(develop `36b914ce`, 짧은 뷰포트 가방 밀도 CSS만 변경)가 추가 배포됨.
- 작업 요약: 실제 브라우저(`390×844`/`360×640`/`320×568`/`844×390`) 플레이 및 QA. 게임 코드/배포 브랜치 변경 없음. 상세 결과는 [QA.md](./QA.md) RUN-008에 기록.
- 테스트 결과:
  - PASS: 타이틀, QA-032 승리/패배 컴팩트 다이얼로그(승리 전체 약 243px, 28.8%), QA-020 4개 뷰포트 캔버스 종횡비 일치/오버플로 0, 콘솔 에러 0, `NaN`/`undefined` 0.
  - PARTIAL PASS / FAIL: QA-033 빈 가방 안내 1열 갇힘(P1), QA-018 `Escape` 핸들러 누락(P1), 전투 토스트↔`공격 순서` 겹침(P1), 전투 주인공 스프라이트↔적 이름표/HP바 겹침(P1), QA-034 캐릭터 탭 버튼 `disabled` 미적용(P2), 스킬 아이콘 `.invCard .itemIc svg` 검정 채움(P2), 지도 NPC 점/라벨 겹침·범례 색상 누락(P2), 설정 위험 버튼 강조/구분 부족(P2), 세부 토큰/`0a2af07` 추가 축소/`sw.js` `v4` 미갱신(P2).
  - NOT_TESTED: 22개 실데이터 가방, 실기기/200% 글꼴, T59~61, 브라우저 2클라이언트 실온라인, 개별 네트워크 상태 코드.
- BACKLOG 상태: 기존 `IMPLEMENTED` 기록 보존, 관련 항목에 RUN-008 잔여 결함 병기(`VERIFIED` 변경 없음).
- 다음 담당과 다음 작업: Muse는 P1 4건(빈 가방 `grid-column: 1 / -1`, `Escape` 핸들러 복구, 토스트/`#atbWrap` 위치 분리, 전투 이름표/Y간격) 및 P2(`캐릭터` 탭 `disabled`, 스킬 아이콘 SVG `fill:none;stroke`, 지도 범례/라벨, 위험 버튼, `0a2af07` 터치/폰트 토큰) 수정 후 `0a2af07d` 이후 동일 빌드로 재검증. 릴리스 `BLOCKED` 유지.

### 2026-12-27 — ChatGPT / QA 문서 구조 정리
- 4개 기존 QA 상세 보고서를 qa/reports/에 이동하고 이전 QA.md 전체를 QA_HISTORY_20261227.md로 보존. QA.md는 QA-001~040의 현재 인덱스 + T01~66 원문 링크로 유지. 기존 QA 번호·원본 기록·BACKLOG 상태/소유권 보존. 상대 링크 및 필수 문서 읽기 규칙 갱신. 문서 경로 변경만, 게임 소스/배포/QA 판정 변경 없음.

### 2026-12-27 — Muse / Phase 7.1 직업·전직 화면 개선 QA-036~040 (IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- Muse의 main 93924426 기록을 병합. 원래 구현 검증의 전체 항목·실측·테스트·미확인 범위는 [QA_CLASS_ADVANCEMENT_20261227.md](./qa/reports/QA_CLASS_ADVANCEMENT_20261227.md) 마지막 실행 기록에 원문 보존.
- 배포: gh-pages 905d0e92104cbd7198770a2aa629e5b0ee005c11, [r72](https://tomi-peter.github.io/sword-rune/?r=72), develop 9c060b498764b104fc8d14d940a4722ecd9af0fb. Muse 단위 32/32·Playwright 구현 검증 및 qa_phase71 회귀 PASS 기록, 390×720 직업 화면 내부 스크롤 581→0px. UI-002/004/006 및 GP-004의 추가 작업 IMPLEMENTED; 독립 VERIFIED 아님.
- 잔여/다음: QA-036~040/T62~66 독립·실폰 재검증, RUN-008 잔여 P1/P2, 200% 글꼴, 실온라인 2클라이언트/Auth RLS 등 기존 게이트. 릴리스 BLOCKED 유지.

### 2026-12-27 — ChatGPT / Phase 7.1 실행 프롬프트 통합 (Tomi 승인)
- 별도 Phase 7.1 실행 파일을 제거하고 기존 MASTER_PROMPT(공통 원칙), ROADMAP(단계·실행 순서·소유권 표), MOBILE_UI_UX_REFERENCE(수치·화면 규격), BACKLOG(기존 작업 ID), QA(실제 모바일·T01~66 완료 게이트 및 직업 A~G 계약)로 통합. 동시 갱신된 Muse r72 기록을 보존하고 최신 구현 상태를 반영했으며, 구형 문서 복사로 되돌아간 QA 인덱스/상대 경로를 복원했다. 모든 현행 참조를 새 기준으로 변경하고 당시 프롬프트는 [기존 Git 커밋](https://github.com/Tomi-Peter/sword-rune/blob/60d1e668eb5e5f0f0e690d3a6aae99afb26c1b9c/docs/development-plan/PHASE_7_1_MOBILE_UI_UX_PROMPT.md)에서 확인 가능.
- AGENTS/README의 Muse 시작 절차에 반영. 앞으로 Phase마다 별도 프롬프트를 생성하지 않는다. 전직 세부 보고서/기존 QA ID·테스트·개발 상태·담당·우선순위 보존; 게임 코드, develop, gh-pages 변경 없음. 릴리스 BLOCKED·독립 QA/실기기 승인 대기 유지. 다음 작업은 Muse가 최신 main 기준을 읽고 기존 잔여 이슈를 이어서 처리.

### 2026-12-27 — Tomi / ChatGPT: 고레벨 성장 곡선 QA와 Phase 8 계획 등록
- 사용자 보고: 전직 후 Lv40 적 한 방 처치, 던전 이후 지역 추가 및 계속 높아지는 도전 난이도 요구. develop `9c060b49` 코드에서 권장 레벨 1/5/8/11/14 및 기존 심연 난이도 보정 확인. [QA-041 상세](./qa/reports/QA_GAMEPLAY_BALANCE_20261227.md)에 사용자 보고/소스 후보/T30·T31 확장·실측 및 수용 기준 기록. 실제 Lv40 동일 환경 플레이 및 원인 확정은 미실행, GP-007 기존 구현 완료 기록 유지 + 추가 검증 TODO.
- ROADMAP Phase 8(END-001) 계획으로 신규 지역·던전·보스·장비 성장·난이도 확장 방향 등록. 세부 지역명/레벨대/배율은 제안이며 사용자 승인 후, Phase 7 기존 작업과 충돌 없이 착수. 이전 Phase·r72 기록·세이브/소스/배포 변경 없음.

### 2026-12-27 — Muse / RUN-008 잔여 수정 r73 (IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- 최신 main(통합 문서) 기준 기존 ID만 갱신, 삭제 파일/이전 구조 복원 없음. QA-033 빈 가방 안내 grid-column 1/-1 전체 폭, QA-018 Escape로 아이템 시트/모달 닫기, QA-023 전투 토스트를 공격 순서 아래로 분리, QA-034 전투 중 캐릭터 탭 투자/장착/프리셋/특화 버튼 disabled, 스킬 아이콘 SVG fill:none·stroke, QA-006 설정 초기화 위험 버튼 빨간 구분, sw.js 캐시 v5.
- 검증: 단위 32/32 PASS, Playwright 390×844 빈 가방 348/348px 전체 폭·Escape 후 모달 닫힘·위험 버튼 클래스 확인·콘솔 에러 0, 스크린샷 phase1/qa/run008-*.png(로컬).
- 배포: gh-pages cdb3490d205f89108ef45e589d2d9f5cc0119dfd, https://tomi-peter.github.io/sword-rune/?r=73 HTTP 200 라이브/로컬 SHA-256 99b423be… 일치, develop 1029645943be45085e262a8be41622541231c81b.
- 미확인/잔여: 지도 범례/라벨 P2, 전투 이름표 겹침 독립 재검증, 실기기/200% 글꼴/T59~61, 2클라이언트 실온라인/Auth RLS, QA-041/Phase 8은 승인 후 착수. 릴리스 BLOCKED 유지.

### 2026-12-27 — ChatGPT / Muse 실제 작업 큐 및 착수 게이트 명확화
- develop `1029645943be45085e262a8be41622541231c81b`, gh-pages `cdb3490d205f89108ef45e589d2d9f5cc0119dfd`에서 r73 RUN-008 잔여 수정·배포 커밋 확인. Muse의 새 main r73 구현자 단위 32/32·일부 Playwright PASS 기록과 잔여 검증을 보존. ChatGPT 독립 실제 플레이는 미수행, PASS/VERIFIED 변경 없음.
- ROADMAP 현재 실행 큐: 동기화 → P0 저장/NET 권위 잔여 → r73 P1 UI 재검증 → 핵심 게임 진행 → QA-041 성장/밸런스 → P2 및 통합 회귀 → Phase 7 독립 QA/Tomi 승인 → Phase 8 단계별 설계 승인/지역별 완결 개발/검증. 외부 차단 작업은 기록 후 가능한 독립 기존 작업 지속; Phase 8 신규 구현은 승인 전 금지. 기존 QA/Backlog ID·구현 상태·릴리스 게이트 보존, 문서만 변경.

### 2026-12-27 — Tomi / ChatGPT: 전투 중 토미 2명 표시 (P1 사용자 모바일 재현)
- 심연 3층 정예 전투의 본체 Lv41와 화면 하단 동일 외형 Lv1 동시 표시 캡처 확인. [QA-034 상세 추가](./qa/reports/QA_MOBILE_REGRESSION_20261227.md) 및 QA-019/023, 기존 GP-005/GP-009/UI-005/T57에 연결. develop 10296459의 remoteSprites/전투 visibility 경계 후보 검토, 정확한 빌드/계정/세션 미확인. 실제 권위·계정 중복이면 NET-001 소유권 별도 적용.
- r73 기존 구현 기록 보존, 새 P1 재검증 TODO. ROADMAP의 기존 작업 큐 단계 2~3에서 재현·수정·회귀(Phase 8 신규 콘텐츠 변경 없음). 실제 독립 실행/코드·배포 변경 없음.

### 2026-12-27 — Tomi / ChatGPT: QA-041 장비 강화 후 전투력 성장 추가 증거
- 모바일 캡처: 심연 권장 Lv14, 룬 블레이드마스터 Lv41/17,765 → Lv42/27,110 (+9,345/+52.6%). 강화만의 기여도·실제 대미지/TTK는 미검증. [QA-041 상세 제3절](./qa/reports/QA_GAMEPLAY_BALANCE_20261227.md)에 소스 계산식·동일 조건 강화/장착 검증·Phase 8 권장 전투력/실제 스탯/난이도 설계 요구 연결. 기존 GP-007/END-001 그대로 사용, 새 이슈·Phase 없음. 실제 코드/배포/검증 판정 변경 없음.

### 2026-12-27 — Muse / ROADMAP 작업 큐 진행 r74 (IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- 큐 순서 0~5 기준: P0 NET-001(Auth RLS·2브라우저 실플레이)은 외부 환경 BLOCKED 유지, Phase 8은 Phase 7 승인 전 착수 금지 유지.
- UI-006 지도 범례 P2 수정: 전체 지도 범례에 실제 마커 색상(현재 위치 흰색/포털 하늘/목표 노랑/보스 빨강/NPC 금색) 적용.
- QA-041/GP-007 실측(도메인 계산): Lv40 기본 공격력 174(+장비·전직 시 약 290 추정), 심연 일반몹 HP 885~1050·방어 30~36이라 기본 공격 약 4회, 스킬 배율·치명 시 한 방 가능. 중복 버프 결함 증거 없음 — 원인은 권장 Lv14 콘텐츠 상한과 Lv40 성장 격차로 분류. Phase 8 설계 기준값으로 기록, 기존 수치 임의 변경 없음.
- 검증: 단위 32/32 PASS, 빌드 성공. 배포 gh-pages e8b619ab, https://tomi-peter.github.io/sword-rune/?r=74 HTTP 200 라이브/로컬 해시 375e90ea… 일치, develop 98a8bc62.
- 미확인/잔여: 실기기/200% 글꼴/T59~61, 2클라이언트 실온라인/Auth RLS, ChatGPT 독립 QA·Tomi 승인. 릴리스 BLOCKED 유지.

### 2026-12-27 — Tomi / ChatGPT: 가방 55개 UI/UX 실폰 회귀 (QA-033 P1 REOPENED)
- 사용자 모바일 Chrome 캡처: 55개·장착 6부위 +10, 심연 룬 세트 6개. 오른쪽 열 잘림과 좌우 스크롤 보고, 장비 외형 구별 안 됨·과도한 반복 카드·점수. 이전 22개 테스트로 전체 가방 PASS 불가. develop 10296459의 repeat(N,1fr)/intrinsic 폭, slot별 공용 itemIconSvg 소스 후보 확인(overflow 실제 DOM 미계측). 사용자 빌드 미확인; gh-pages e8b619ab(r74 map legend) 확인.
- 기존 [QA-033/T56](./qa/reports/QA_MOBILE_REGRESSION_20261227.md), UI-002/UI-006/UI-004의 7.1-B P1 추가 수정. Knighthood 공개 가방 화면·Diablo Immortal 비교 사례·원신 상태 필터를 비교한 [디자인 규격 제3.1/8.3절](./MOBILE_UI_UX_REFERENCE.md) 적용. Muse는 최신 main 및 원본 동기화→대표 가방/상세 시안→가로 overflow 원인 실측·고유 아이템 아트/정보 계층 개선→55개 포함 T56 전체 검증→커밋·배포·캡처 제출. ROADMAP 현재 큐 2에서 수행(P0 우선, Phase 8 대기). 새 파일/이슈/Phase 없이 기존 문서 갱신. 최신 독립 실제 플레이 NOT_TESTED, 게임 소스/배포/세이브 변경 없음.

### 2026-12-27 — Tomi / ChatGPT: 전체 지도 실폰 비주얼·탐색 회귀 (QA-028 P1 REOPENED)
- 사용자 캡처 1000074742.png: 색띠 5개와 반복 장식 원, 실제 지형 표현 부재·점/라벨 겹침·최초 화면 하단 이동 CTA 미노출. develop 98a8bc62의 showFullMap/drawMinimap 코드 검토(단색/임의 원/고정 곡선), r74(e8b619ab) 범례 수정 기록 보존. 사용 빌드/스크롤 실측·독립 최신 실제 플레이 NOT_TESTED.
- [QA-028/T49~50 상세 증거](./qa/reports/QA_MOBILE_PLAYTEST_20261227.md), 기존 UI-006/002 Phase 7.1-C, [지도 전용 디자인 규격 제4.1절](./MOBILE_UI_UX_REFERENCE.md) 갱신. Knighthood/AFK Journey 공개 지도와 이동 사례 참고, 독자적 월드/지역 지도/미니맵 아트·위치/POI 정합 및 명시 이동/잠금/첫 화면 CTA. 기존 지도·퀘스트 분리 보존, 새 Phase/지역 ID/저장/권위 변경 없음. Muse: 현재 ROADMAP 큐 2에서 가방 QA-033 이후 지도 시안→구현→실기기/회귀 증거 제출, P0 우선·Phase 8 승인 대기. 코드/배포/사용자 세이브 직접 변경 없음.

### 2026-12-27 — Tomi / ChatGPT: 전직 과속과 숫자 중심 성장 (QA-041/GP-007 재오픈)
- 사용자: 전직이 너무 빠르고 레벨/전투력만 상승. develop 98a8bc62 소스 확인: 1차 Lv5+300G, 2차 Lv10+1500G/1차 선행, 별도 콘텐츠 조건 없음. Lv1→5 누적 967XP, Lv1→10 6075XP(공식 계산값), 누적 전직 스탯 배율 1.357. 2차 전용 신규 스킬 정의 없음. 마지막 지역 권장 Lv14, 사용자 Lv42 전투력 27,110. 실제 소요 시간/플레이/보상 기여도 미측정.
- [QA-041 제4절](./qa/reports/QA_GAMEPLAY_BALANCE_20261227.md) T30/T31 신규 성장 경로 및 기존 T07/08/T63~66 검증 확장, GP-007 기존 r74 계산 유지+추가 TODO. ROADMAP 큐 4에서 실제 시간·지역·전직·XP/재화/장비 기여도 실측 후 Phase 8 8-A 설계와 연결. 1차 Lv10 전후/2차 Lv20~25 전후와 지역·보스·전직 도전 조건은 제안, 진행 교착/기존 세이브 보호 및 승인 후 변경. GP-004 기존 전직 도메인과 UI 잠금 기준 일치 회귀. 새 Phase/QA ID·코드/배포/세이브 변경 없음, 기존 P0/P1 및 Phase 8 승인 게이트 유지.

### 2026-12-27 — Tomi / ChatGPT: 전직 레벨 방향 확정 및 레퍼런스 조사
- 사용자 지정: 1차 전직 Lv50 이상, 2차 전직 Lv100 이상(기존 Lv10/20~25 제안 대체). [QA-041 제4절](./qa/reports/QA_GAMEPLAY_BALANCE_20261227.md) DFO 각성 Lv50/75/100·메이플 전직 트리·라그나로크 전직 시험 공개 공식 가이드 참고 및 고유 성장 계약 제안 기록. XP 기존 공식 기준 Lv50 누적 347,327 / Lv100 1,921,515(계산값), 실제 성장 시간 미측정.
- ROADMAP Phase 8 8-A/B/D/E 및 END-001: 1~49/50~99/100+ 콘텐츠/스킬/전직 도전/지역·보상/난이도 설계, 전직 조건 상세·시간·보상 정책 승인 후 신규 전직 가드와 UI 동시 전환. 이미 전직한 기존 플레이어의 단계·스킬·재화·UID 박탈 금지, 호환 정책 검증. 기존 Lv5/10 Phase 7 QA 유지 및 큐 4 실측 우선, Phase 8 착수 게이트 불변. 새 문서/Phase/QA ID·코드/배포 변경 없음.

### 2026-12-27 — Muse / QA-033 가방 재수정 + QA-028 지도 개선 r75 (IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- QA-033 (7.1-B): 가로 잘림 원인 실측(grid repeat(5,1fr) 최소폭=긴 이름 min-content, 55개 390×844 modalBody +4px/grid +14px overflow) 후 minmax(0,1fr)+min-width:0으로 전 화면 가로 overflow 0. 장비 32종 defId별 고유 SVG 일러스트(실루엣/재질/모티프 차별), 어두운 중립 슬롯·얇은 등급 테두리, 반복 비교점수 텍스트 제거(향상 후보 ↑/장착 ✓ 배지만, 상세는 '비교 점수'), 보유/표시 개수 분리. 검증(qa_bag033.py): 22개 390×844·390×720·412×915 22/22, 360×640 20/22, 320×568 12/22; 55/100/300개 첫 화면 25개+목록만 세로 스크롤·마지막 아이템 도달; 필터/정렬4/상세/강화(골드 차감·스크롤 유지)/장착/분해/세트/자동장착 미리보기 PASS, 콘솔 오류 0.
- QA-028 (7.1-C): 단색 띠/장식 원/고정 곡선 제거. 월드맵 1080×1440(3:4) 독자 판타지 섬 지형(초원 마을·등대/안개숲/사막 유적/설원 봉우리/심연 수정·포털 랜드마크, 진행 점선), 지역지도 실제 월드 비율(초원 2:3, 그 외 4:3)·실좌표 데코/POI 마커(NPC/보스/포털/던전/등대/상자 등)·플레이어 방향 화살표, 미니맵 68×68 동일 좌표 변환·방향 화살표·핵심 마커만. 현재 지역/월드맵 탭, 지역 선택만으로 이동 없음→하단 상세+명시 이동 버튼, 잠금 지역 해금 조건 표시·이동 비활성, 던전 메뉴 기존 정책 유지. 검증(qa_map028.py): 390×844/390×720/320/360/412/가로 844×390 이동·닫기 첫 화면, 가로 overflow 0, 터치 44px+, 보스 마커 좌표 변환 일치(68.91%/34.83%), 선택 시 위치 불변·이동 버튼 후 심연 입구(780,6280) 도착, 콘솔 오류 0. 회귀 qa_sweep 3라운드 이슈 0, 단위 32/32.
- 배포: gh-pages 65297c19, https://tomi-peter.github.io/sword-rune/?r=75 HTTP 200 라이브/로컬 SHA-256 bbad2e11… 일치, develop 4ca3fc5d(소스+QA 스크립트/결과 JSON). 저장/전투/퀘스트/해금/경제 로직 변경 없음.
- 미확인/잔여: ChatGPT 독립 QA·Tomi 실기기 확인, 실기기 60FPS/사운드/PWA, NET-001 2클라이언트 실온라인/Auth RLS. 릴리스 BLOCKED·Phase 8 승인 게이트 유지.

### 2026-12-27 — Muse / GP-007·QA-041 경험치 밸런스 r76 (IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- 사용자 스크린샷 지시 적용: 전직 조건만 Lv50/100으로 높여 해결하지 않고 경험치 획득 구조 변경. 기존 전직 조건(Lv5/10) 유지, Phase 8 게이트 불변, ROADMAP 큐 4(GP-007) 범위, P0 NET-001/FIX-003과 파일·상태 충돌 없음.
- 레벨차 경험치 보정(domain expRateForLevelGap/adjustedExp): 자신보다 낮은 콘텐츠 0~3레벨 100%, 4~7 80%, 8~12 50%, 13~19 20%, 20~29 5%, 30+ 1%(스크린샷 잘림 구간, 0이 되지 않는 최소값으로 결정·기록). 몬스터별 콘텐츠 레벨(data.ts level: 초원 1~5/숲 5~8/사막 8~11/설원 11~14/심연 14~18) 기준 처치 경험치에 적용, 전투 결과에 지급률 표시. 골드·장비 드롭은 감소 없음(저레벨 장비 파밍 허용).
- 던전: 층/난이도별 권장 레벨(dungeonRecommendedLevel=13+층+난이도×5, 일반 5층 Lv18·심연 난이도 5층 Lv33, 무한 층은 계속 상승) 기준 층·최종 보상 경험치 보정. 첫 클리어(900G/1100XP/45정수)와 반복 클리어(600G/700XP/30정수) 분리, 누적 클리어 횟수에 따른 무제한 경험치·골드 증가 제거(기존 dungeonReward의 clears 비례 증가 삭제). 최종 보상 화면에 첫/반복 클리어 표기.
- 방치: 경험치·골드 단가를 영웅 레벨이 아닌 해금된 최고 지역 권장 레벨 기준으로 변경 + 레벨차 보정 적용(고레벨 방치 파밍 차단). 자동사냥은 필드 처치와 동일 경로로 보정 적용.
- 협동: 로컬 시뮬레이션(online.ts)·Node 서버(server/src/game.js)·Supabase RPC 마이그레이션(20261227090500_sword_rune_exp_balance.sql, 웨이브 콘텐츠 Lv14/15/18) 모두 동일 보정. 마이그레이션은 main 반영 시 GitHub 연동 적용 대상이며 실서버 적용 여부는 미확인.
- 검증: 단위 테스트 35/35 PASS(신규 GP-007 3건: 보정표·Lv50 vs Lv27 5% 시뮬레이션 일치·던전 첫/반복 고정·방치 콘텐츠 기준), 서버 테스트 3/3 PASS, 빌드 성공, qa_sweep 3라운드(390×844/360×740/가로) 이슈 0.
- 배포: gh-pages 42b186f4, https://tomi-peter.github.io/sword-rune/?r=76 HTTP 200 라이브/로컬 SHA-256 2b747df9… 일치, develop c7b31e32.
- 미확인/잔여: ChatGPT 독립 QA·Tomi 실기기 확인, Supabase 마이그레이션 실서버 적용, 실제 신규 Lv1→전직 도달 시간·성장 페이싱 실측(QA-041 TODO 유지), NET-001 2클라이언트 실온라인/Auth RLS. 릴리스 BLOCKED·Phase 8 승인 게이트 유지.

### 2026-12-27 — Muse / Phase 8 착수·첫 지역 룬 협곡 r77 (END-001 IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- Tomi 승인으로 ROADMAP 큐 7 Phase 8 착수. P0 NET-001(Auth RLS·2브라우저 실플레이)은 외부 환경 BLOCKED 유지, 충돌 없는 END-001 첫 지역부터 순차 구현.
- 룬 협곡(권장 Lv.20, y7020~8190): 심연의 룬 군주 처치 시 해금(기존 고레벨 세이브 clearedBosses.dungeon으로 자동 접근), NPC 협곡 탐사자 렌, 일반 3종(Lv19~22)·정예·보스 협곡의 룬 거신(Lv24, 패턴 협곡 붕괴), 보물상자/탐험 이벤트/채집/여신상/포털, 메인 퀘스트 붉은 협곡의 거신, 신화 등급 붉은 협곡 세트 6종(2세트 공격+36%/4세트 체력+50%·방어+36%)·고유 아이콘, 월드맵 6노드·지역지도·미니맵 연동. 수치 근거: 심연 일반 HP885~1050/보스6500에서 외삽, 일반 HP1650~2050·보스11200.
- 전직 레퍼런스 검토(QA-041): 메이플스토리 전직 10/30/60/100(초기 마일스톤으로 직업 정체성 조기 부여), 던전앤파이터 직업 선택 조기+각성 50/75/100, 라그나로크 잡레벨+전직 시험 퀘스트. 결론: 기존 1차 Lv5/2차 Lv10 전직은 유지(지금 Lv50/100으로 올리면 신규 유저 직업 정체성·전직 스킬이 Lv50까지 막히고 기존 전직자와 형평 문제), 사용자 지정 Lv50/100은 별도 각성 티어(1차 각성 Lv50/진 각성 Lv100)로 분리해 해당 레벨대 지역·각성 시험(지역 보스)과 함께 8-D에서 개방. r77 적용: AWAKEN_LEVEL/TRUE_AWAKEN_LEVEL 상수, 직업 화면 각성 예고 표시. 참고: https://namu.wiki/w/메이플스토리/전직 , https://namu.wiki/w/던전앤파이터/각성 , https://ko.wikipedia.org/wiki/라그나로크_온라인
- 검증: 단위 38/38 PASS(신규 END-001 3건: 해금 조건·지역 데이터·세트/신화 분해), Playwright qa_phase8.py 390×844 — 잠금 시 이동 차단, 해금 후 협곡 진입·POI 11종·목표 표시, 월드맵 6노드 가로 overflow 0, 협곡 전투 승리·장비 드롭, 저장/새로고침 후 협곡 위치·해금 유지, 콘솔 에러 0. qa_sweep 3라운드 이슈 0. 스크린샷 phase1/qa/phase8-*.png(로컬), 결과 JSON develop 포함.
- 배포: gh-pages 1d068f6d, https://tomi-peter.github.io/sword-rune/?r=77 HTTP 200 라이브/로컬 SHA-256 6250ae7e… 일치, develop e7fa9fb5.
- 미확인/잔여: ChatGPT 독립 QA·Tomi 실기기 확인, 협곡 보스 실전 TTK·Lv20 적정 파티 밸런스 실측, 각성 시스템 본구현(8-D, Lv50대 지역과 함께), 다음 지역(황혼 폐허 Lv30대 제안)은 협곡 검증 후 착수, NET-001 2클라이언트/Auth RLS. 릴리스 BLOCKED 유지.

### 2026-12-27 — Muse / Phase 8 두 번째 지역 황혼 폐허 + 레벨 허들 상향 r78 (END-001/QA-041 IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- 황혼 폐허(권장 Lv.60, y8190~9360): 협곡의 룬 거신 처치 시 해금(기존 세이브 clearedBosses.canyon 자동 접근, 마이그레이션 불필요), NPC 폐허 기록자 세인, 일반 3종(Lv59~62)·정예·보스 황혼의 폐허 군주(Lv64, 패턴 황혼 붕괴), 보물상자/탐험 이벤트/채집/여신상/포털, 메인 퀘스트 황혼 폐허의 군주, 신화 황혼 폐허 세트 6종(2세트 공격+44%/4세트 체력+60%·방어+44%)·고유 아이콘, 월드맵 7노드(라벨 잘림 수정 노드 재배치)·지역지도·미니맵 연동.
- 레벨 허들 상향(사용자 지정): 지역 권장 레벨 안개숲10/사막20/설원30/심연40/협곡50/폐허60(기존 5/8/11/14/20/30). 몬스터 레벨·HP/공격/방어/경험치/골드, 지역 장비, 메인 퀘스트 보상을 영웅 성장 곡선 비율로 스케일링. 던전 권장 레벨 공식 39+층+난이도×8(일반 5층 Lv44·심연 난이도 Lv68). 전직 페이싱 정합: 1차 Lv5(초원 보스 구간)/2차 Lv10(안개숲 진입)/각성 Lv50(협곡 진입, 시험=협곡 보스 Lv54)/진 각성 Lv100(향후 지역). 기존 세이브 호환: 해금은 보스 처치 기반이라 잠금 회귀 없음, 보유 장비는 정의 스케일링으로 함께 강화.
- 검증: 단위 40/40 PASS(신규 END-001 폐허 2건), Playwright qa_phase8b.py 390×844 — 잠금 시 이동 차단, 해금 후 폐허 진입·POI 11종·목표 표시, 월드맵 7노드 가로 overflow 0, 폐허 전투 승리, 저장/새로고침 유지, 콘솔 에러 0. qa_sweep 3라운드 이슈 0. 스크린샷 phase1/qa/phase8-ruins-*.png(로컬), 결과 JSON develop 포함.
- 미확인/잔여: ChatGPT 독립 QA·Tomi 실기기 확인, 신규 Lv1→Lv60 성장 페이싱 실측(허들 상향 후 도달 시간), 각성 본구현(8-D), 다음 지역(별빛 고원 Lv70대 제안)은 폐허 검증 후 착수, NET-001 2클라이언트/Auth RLS. 릴리스 BLOCKED 유지.
- 배포: gh-pages 49354ce9, develop c303989e. ?r=78 라이브 해시 확인은 Pages 반영 후 d76dd548… 일치 여부로 기록.
- 라이브 확인: https://tomi-peter.github.io/sword-rune/?r=78 HTTP 200, 라이브/로컬 SHA-256 d76dd548… 일치. main 문서 커밋 8c9fb811.

### 2026-12-27 — Muse / GP-007 동료 단계별 해금 r79 (IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- 사용자 승인 10/20/30안: 리아 Lv.10(안개숲 진입·등대 재점화 후 합류), 솜이 Lv.20(태양 유적 사막 구출), 카이 Lv.30(서리 설원 구조). 해금 전 동료 메뉴 실루엣(???) 카드+해금 레벨/부족 레벨 표시, 영입 버튼 비활성+로직 차단. 솜이 펫은 영입/배치 전 필드·전투 모두 미표시(기존 QA-025 표시 정책 supersede). 기존 세이브 영입 동료는 레벨 미달이어도 유지(companionUnlocked recruited 우선), 강화 수치 보존.
- 검증: 단위 41/41 PASS(신규 GP-007 해금 게이트), Playwright qa_companion_unlock.py 390×844 — 신규 Lv.1 펫 미표시·카드 3종 잠금·영입 비활성, Lv.30 전원 영입 가능, 기존 영입 솜이 Lv.1에서도 펫 표시·카드 유지, 콘솔 에러 0. 스크린샷 phase1/qa/companion-unlock-locked.png(로컬).
- 미확인/잔여: ChatGPT 독립 QA·Tomi 실기기 확인, 솜이 구출 전용 POI 이벤트(현재 해금 힌트+영입 게이트), NET-001. 릴리스 BLOCKED 유지.

### 2026-12-27 — Muse / 리스트 단계 해금·전 메뉴 가시성·버튼 축소·메뉴 토글·전투 중 장비/스킬 변경 r80 (IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- 사용자 지시: 퀘스트 목록이 처음부터 다 보이지 않게 하나씩 해금, 모든 메뉴/팝업 가시성 QA·스크롤 최소화, 버튼 축소(터치 44px 유지), 메뉴 버튼 재클릭 시 닫힘 토글, 전투 중 장비/스킬 변경 허용(QA-034 차단 정책 변경). r79 develop/main 스테이징도 함께 반영.
- 리스트 단계 해금: 메인 퀘스트는 해당 지역 해금 시에만 표시(안개숲 해금 상태에서는 메인 1개만, 나머지 5개는 "진행하면 하나씩 해금" 힌트만), 서브/탐험/일일 퀘스트는 unlockLevel(1/5/10/20/40/50) 도달 시 표시, 완료 퀘스트는 한 줄 축소 카드. 지역 이동/월드맵 노드는 해금 지역+다음 잠긴 지역 1개만 표시, 던전 카드/난이도는 해금 후+다음 난이도만. 동료는 해금 순서(리아10→솜이20→카이30)로 해금분+다음 잠긴 1명만 표시. 기존 완료/진행/영입 상태는 항상 표시(소급 숨김 없음).
- 버튼 축소: equipBtn/tabBtn 44→34px, bigBtn 52→44/모달 46→38px, navBtn 50→44px, skillBtn 52→46px, modalClose 44→34px, sort/setLine 28px 등 시각 크기 축소. 터치 영역은 ::after 확장으로 44px 유지. 카드/행 패딩·진행바 축소로 스크롤 최소화.
- 메뉴 토글: 하단 메뉴 버튼을 한 번 더 누르면 닫힘(openNav 추적, explore/닫기/Escape와 정합).
- 전투 중 변경: 장비 장착/강화/분해/자동장착, 스킬 투자/장착, 빌드 프리셋을 전투 중 허용하고 즉시 반영(stats 라이브 계산, 스킬 버튼 재구성). 파티/직업/전직/특화/경제 차단은 유지. 전투 안내 문구 갱신.
- 검증: 단위 43/43 PASS(신규 progressive reveal 2건), Playwright qa_progressive_ui.py 390×844/390×720/360×640 전 메뉴·탭 42화면 — 가로 overflow 0, 콘솔 에러 0, 신규 세이브 메인 퀘스트 0개+힌트, 안개숲 해금 시 메인 1개, 지역 이동 해금+다음 잠김만, 동료 잠금 카드 1명, 월드맵 노드 2개, 메뉴 토글 열림/닫힘, 전투 중 장비 장착 공격 81→94·스킬 투자 SP 소비 확인. 스크롤 잔여: 360×640 직업/스킬/온라인 일부(44~110px), 390×844 전 메뉴 스크롤 0.
- 미확인/잔여: ChatGPT 독립 QA·Tomi 실기기 터치 확인, NET-001. 릴리스 BLOCKED 유지.
- 추가: 자동사냥 HUD 버튼을 미니맵·지역 라벨 아래 우상단 고정 위치에 추가(ON 시 주황 강조, aria-pressed, 터치 44px 확장). 캐릭터/설정 토글과 상태 동기화, 전투 중에도 켜기/끄기 가능, 안전 중지 시 HUD 동기화. Playwright 390×844 위치 x280/y136·100×36, ON/OFF·전투 오토 연동 확인.

### 2026-12-27 — Muse / 전투 팝업·스킬 텍스트·자동 통합·전 메뉴 간결화 r81 (IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- 사용자 캡처(해골병 가림) 수정: 공격 순서는 원래 좌상단 위치 유지(하단 이동 취소), 패널 축소(216→168px)·투명도(배경 .5→.36)·아이콘 24→20px. 전투 토스트/배너를 몬스터 영역 밖으로 이동: 토스트는 하단 메뉴 위 중앙 소형(12px, 최대 52vw, 줄바꿈), 보스/지역 배너는 상단 164px·20px로 축소.
- 스킬 버튼 텍스트 잘림 수정: 원형 46→56px(가로 52px), 아이콘 16px, 이름 9px·MP 8.5px, 이름 공백 제거(기본공격/회전베기/룬강타/새벽의빛). Playwright 390×844/390×720/360×640/320×568/844×390 전 버튼 이름·MP가 버튼 내부·잘림 0.
- 자동사냥+전투 오토 통합: 버튼 하나로 자동사냥과 전투 자동스킬 동시 on/off(save.autoHunt 단일 스위치, 전투 중 별도 오토 버튼 제거, 설정/캐릭터 토글 동일 동작, 안전 중지 시 함께 off). QA에서 on/off 동시 전환 확인.
- 전 메뉴 간결화(직업·전직/설정 포함): 상단 전투 안내를 현재 정책 한 줄로 수정("전투 중 · 장비·스킬 변경 가능 · 직업·파티는 종료 후"), 직업 카드 이름+단계만, 성장 노드·미리보기 숫자 중심 축약, 각성 예고 박스 제거, 설정은 짧은 다이얼로그 토글 행(높이 397px), 패널이 내용 높이만큼만 차지(빈 공간 제거, 지도 제외), 버튼/탭/행 공통 축소. 390×844 전 메뉴 스크롤 0·가로 overflow 0, 직업 전직 CTA 첫 화면 표시. 잔여 스크롤: 360×640 스킬/온라인, 390×720 스킬 20px.
- 검증: 단위 43/43 PASS, qa_battle_popup.py·qa_menus_compact.py 결과 JSON develop 포함, 콘솔 에러 0.
- 배포: gh-pages 17f7dda9, develop 7b60ce65, ?r=81. 로컬 SHA-256 e43c9e91…, gh-pages 원본 해시 일치, Pages 라이브 반영 확인 중.
- 미확인/잔여: ChatGPT 독립 QA·Tomi 실기기 확인, NET-001. 릴리스 BLOCKED 유지.

### 2026-12-27 — Muse / 자동사냥 퀘스트 우선 r82 (IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- 사용자 지시: 퀘스트가 우선인데 자동사냥 ON 시 근처 다른 몹을 잡느라 퀘스트를 시작하지 않음. 자동사냥 중 퀘스트 목표가 있으면 퀘스트 목표를 먼저 추적/이동하고, 퀘스트가 없을 때만 근처 몬스터를 사냥하도록 수정(questPriorityTarget).
- 배포: gh-pages 6802d883, develop fa2b11fc. 라이브 https://tomi-peter.github.io/sword-rune/?r=82 HTTP 200 확인, 라이브 SHA-256 7c2ed1ef….
- 미확인/잔여: ChatGPT 독립 QA·Tomi 실기기 확인, NET-001. 릴리스 BLOCKED 유지.

### 2026-12-27 — Muse / 보스 외형 속성 불일치 전수 점검·자동사냥 버튼 좌측 이동 r83 (IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- 사용자 지적: 빙결 골렘이 화염(용암) 모양. 원인: 설원 보스 snowBoss가 용암 골렘 스프라이트 boss-golem을 공유하고 옅은 파랑 tint만 적용돼 용암 균열이 그대로 보임.
- 전수 점검(몬스터 28종/보스 7종/오브젝트·POI 전체): ① 빙결 골렘=용암 골렘(불일치) → 신규 boss-ice-golem(얼음 균열·고드름·눈) 제작. ② 모래무덤 리치=파란 얼음 리치 boss-lich(불일치) → 신규 boss-sand-lich(모래·황금·태양 보석) 제작. ③ 이벤트 오브젝트가 여신상(prop-statue)으로 표시되던 불일치 수정: 빛나는 고목=obj-tree, 태양 비석/얼음 거울/심연 룬석/협곡·황혼 룬 비석/바람의 돌=obj-rock(지역 tint). ④ 수정 채집이 버섯으로 표시되던 것 obj-rock으로 수정. 협곡 룬 거신(용암 골렘)·황혼 폐허 군주(보라 tint 리치)·엔트·심연 군주·일반 몬스터 지역 tint 변형은 속성 일치로 유지. NPC 전원 동일 스프라이트(npc-girl, tint 구분)는 잔여로 기록.
- 자동사냥/오토 통합 버튼을 우상단에서 왼쪽 사이드(프로필·공격 순서 아래, x8/y196)로 이동. 가로 화면은 y152.
- 검증: 단위 43/43 PASS, Playwright qa_boss_sprite.py 390×844 — 자동 버튼 x8/y196·100×36, 설원 보스 텍스처 boss-ice-golem, 사막 보스 boss-sand-lich, 콘솔 에러 0, 스크린샷 boss-sprite-*.png 눈 검수(빙결 골렘 얼음 외형·버튼 좌측 확인).
- 미확인/잔여: ChatGPT 독립 QA·Tomi 실기기 확인, NPC 개별 외형, NET-001. 릴리스 BLOCKED 유지.

### 2026-12-27 — Muse / 지역 권장레벨 입장 게이트 r84 (IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- 사용자 지시: 권장 Lv.40 지역에 Lv.19가 입장 가능하면 안 됨. 권장레벨을 하드 입장 조건으로 적용(regionEntryAllowed): travelTo(지도/퀘스트 지역 이동/포털 패널 공통)와 던전 입장(startDungeon)에서 미달 시 차단하고 "입장 불가: {지역}은(는) Lv.{권장}부터 입장할 수 있다 (현재 Lv.{현재}, {부족}레벨 부족)" 안내 표시. 월드맵 상세/이동 버튼과 퀘스트 지역 이동 목록에도 입장 불가 안내+버튼 비활성(Lv.{권장} 필요). 현재 목표 문구도 레벨업 안내로 전환. 자동사냥 퀘스트 우선은 레벨 게이트 지역을 추적하지 않고 현재 지역 사냥으로 전환(포털 반복 이동 방지). 이미 고레벨 지역에 있는 기존 세이브는 강제 퇴장 없음(신규 입장만 차단).
- 검증: 단위 43/43 PASS(regionEntryAllowed 경계), Playwright qa_level_gate.py — Lv.19로 던전(Lv.40) travelTo/startDungeon 모두 차단·안내 문구·위치 불변, Lv.40 도달 시 입장 성공, 콘솔 에러 0. qa_boss_sprite.py 회귀 PASS.
- 미확인/잔여: ChatGPT 독립 QA·Tomi 실기기 확인, NET-001. 릴리스 BLOCKED 유지.

### 2026-12-27 — Muse / 캐릭터 좌우 배치·레퍼런스 전 화면 감사·자동사냥 원형 버튼·퀘스트 한 줄 칩 r85 (IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- 캐릭터 화면(능력치 탭): 모바일 세로에서도 캐릭터 왼쪽(128px 스테이지)·레벨/정보 오른쪽 2열 배치로 변경(기존 세로 적층). 장착 슬롯 2열, 방치/자동사냥 버튼 44px. 390×844 스크롤 0.
- GitHub MOBILE_UI_UX_REFERENCE.md 8.2/8.5 수치 규격으로 전 화면 감사(qa_ref_audit.py, 390×844/390×720 × 11화면): 가로 overflow 전 화면 0, 콘솔 에러 0. 규격 미달 수정: 모달 제목 15→18px, 헤더 최소 48px, 모달 radius 16px, 지도 모달 전체 높이(836px)→하단 내비 위까지로 제한(760px), 캐릭터 버튼 flex-basis 120px 거대 버튼→44px. 잔여: 390×720 스킬 탭 내부 스크롤 23px(규격상 내부 스크롤 허용), 직업 카드 70px·월드맵 노드 68px는 카드/노드라 유지.
- 자동사냥/오토 통합 버튼: 왼쪽 사이드 유지, 배속 버튼 위 동그란 버튼(54×54 원형)으로 변경.
- 하단 퀘스트 이동 안내: 제목+본문 2줄 카드 → 한 줄 칩(◆ 목표 텍스트, 말줄임)으로 축소.
- 검증: 단위 43/43 PASS, qa_boss_sprite/qa_level_gate/qa_hero_layout/qa_ref_audit PASS, 스크린샷 ref-*.png·hero-layout-*.png 눈 검수.
- 미확인/잔여: ChatGPT 독립 QA·Tomi 실기기 확인, NET-001. 릴리스 BLOCKED 유지.

### 2026-12-27 — Muse / 초원 호수 제거·포털 경로·퀘스트 레이아웃·몬스터 밀도·좌측 원형 버튼·캐릭터 화면 비율 r86-r87 (IMPLEMENTED, ChatGPT/Tomi VERIFIED 대기)
- 사용자 지시: 새벽 초원 다음 지역 포털 가는 길 중간 호수 때문에 막힘, 호수 제거. 호수 충돌(obstacle r210)·월드맵/지역지도 호수 표시 제거, 배경 bg-field 호수 구간을 잔디로 재도색, 비충돌 꽃/수풀 장식 배치.
- 전 지역 포털 경로 점검에서 직선 자동 이동이 바위/경계 장애물에 끼는 문제 확인(숲/사막/심연/협곡). 자동 이동(퀘스트/포털/자동사냥)에 60px 격자 BFS 경로 탐색 도입, 퀘스트 도착 반경 64px로 확대.
- 퀘스트 보상 수령 시 완료 축소 카드로 창 높이가 줄어드는 레이아웃 점프 수정: 완료 카드도 설명/진행바/보상 줄과 완료 버튼을 유지해 높이 동일.
- 필드 몬스터 추가 배치: 지역당 2개 스폰 추가(총 몬스터 POI 42개), 리젠 45초→12초(이벤트 90→30초, 채집 60→20초).
- 자동사냥/배속/도망 왼쪽 버튼 전부 54px 동그란 버튼으로 통일.
- 오른쪽 스킬 버튼도 왼쪽과 같은 54px 원형으로 통일, 하단 퀘스트 칩 말줄임 제거(2줄 허용·폭 확대).
- 캐릭터 화면 비율 수정: 왼쪽 스테이지 높이 100%(긴 빈공간) → 212px 고정, 캐릭터 이미지 172px, 장비 이름 말줄임 제거(줄바꿈 표시).
- 검증: 단위 43/43 PASS, Playwright qa_portal_path.py — 7개 지역 입구→포털 자동 이동 전부 도착, 호수 장애물 없음, 퀘스트 패널 높이 수령 전후 491px 동일, 몬스터 42개, 콘솔 에러 0. 스크린샷 phase1/qa/portal-path-meadow.png.
- 미확인/잔여: ChatGPT 독립 QA·Tomi 실기기 확인, NET-001. 릴리스 BLOCKED 유지.

### 2026-12-27 — Muse / 물약 시스템 + 부활 회복 플랜 기록 (구현 전, 사용자 지시)
- 사용자 지시: 물약 시스템 도입, 레퍼런스 확인, 가방/장비 외 다른 아이템 추가 구조 확인 후 GitHub에 저장하고 수정. 추가 지시: 죽은 뒤 HP 깎인 채 부활하는 문제 수정, 부활 시 HP/MP 회복 정책 확인.
- 현재 구조 확인: 가방은 장비 인스턴스(items: ItemInst[], uid/plus/옵션)만 존재, 소모품 개념 없음. 장비와 섞으면 장착/강화/분해/세트 로직이 오염되므로 스택형 consumables 카운트(Record<id,수량>)로 분리, 기존 세이브는 기본값 마이그레이션(신규 체력 물약 3개 지급 정책 검토).
- 레퍼런스 기준: 모바일 RPG 퀵슬롯(전투 중 한 번 탭, 보유 수 표시), 쿨다운으로 연타 남용 방지, 자동사냥 자동 사용 임계값, 등급/레벨 단계 해금, 골드 구매+드롭 수급. Diablo/PoE 플라스크식 충전은 본 게임 자동사냥 구조와 맞지 않아 채택하지 않음.
- 플랜: ROADMAP 큐 2.6 등록. 체력 35%/마나 50%/상급 체력 60%(Lv.20), 쿨다운 8초, 자동사냥 HP<35% 자동 사용, 가방 소모품 섹션 사용/구매, 전투 원형 퀵슬롯, 드롭 수급. 부활 정책: 패배 시 HP/MP 전량 회복으로 변경(기존 HP 50%·MP 전량), 골드 10% 손실 유지.
