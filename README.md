# 검과 룬 — 새벽의 등대 (Phase 4.5 + Phase 5 Online)

TypeScript + Phaser 3 + Vite로 만든 판타지 어드벤처 RPG.
단일 HTML 파일로 배포되며 에셋이 인라인되어 있다. PWA 매니페스트·서비스 워커로 설치와 오프라인 플레이를 지원한다.

## Phase 1 Vertical Slice
- 마을 + 새벽 초원 탐험 (탭 이동 / WASD, 카메라 추적, 충돌, 안개, 미니맵)
- NPC 리아 퀘스트: 몬스터 처치 → 등대 수호자 보스 → 룬 등대 재점화
- ATB 자동 전투, 배속 1~3x, 오토/수동, 도망
- IndexedDB + localStorage 저장, WebAudio 합성 효과음·BGM

## Phase 3 Content Expansion
- 직업 4종 전환: 검사 / 마법사 / 수호자 / 궁수 (직업별 스프라이트·스탯)
- 스킬 트리: 스킬 포인트 투자, 액티브 3 + 패시브 2 장착, 직업별 스킬 4종
- 전직 1단계: Lv.5 + 골드 300 (듀얼리스트 / 아크메이지 / 팔라딘 / 레인저)
- 인벤토리·장비: 6슬롯, 랜덤 옵션, 강화(+10), 분해(룬 정수), 세트 효과, 비교, 자동 장착
- AI 동료·파티 최대 4인: 리아(힐러) / 카이(딜러) / 솜이(서포터), 역할별 자동 행동, 동료 강화, 탐험 팔로워
- 방치형 성장: 오프라인 보상 정산(최대 36시간, 등대 보너스 x2), 자동 사냥
- 세이브 v2 마이그레이션 (Phase 1 세이브 호환)

소스: `phase1/` (src/domain.ts, src/data.ts, src/main.ts), 설계: `docs/`

## Phase 3 Content Expansion
- 신규 지역 4곳: 안개숲 / 태양 유적 사막 / 서리 설원 / 룬 심연 던전 (지역별 배경 팔레트, 포털 이동, 권장 레벨)
- 지역별 몬스터 12종 + 정예 몬스터, 지역 보스 4종 (고대 엔트 / 모래무덤 리치 / 빙결 골렘 / 심연의 룬 군주)
- 룬 심연 던전: 3웨이브 반복 클리어, 확정 장비 보상
- 퀘스트: 메인 / 서브 / 탐험 / 일일 퀘스트와 보상 수령, 지역 이동 패널
- 장비 세트 확장: 숲지기 / 태양 유적 / 설원 수호 / 심연 룬 세트
- 클래스 빌드 확장: 단일·광역·생존 빌드 프리셋, Lv.8 특화 선택, Lv.10 2차 전직
- 환경 오브젝트: 지역 NPC, 채집, 탐험 이벤트, 지역 보물상자·여신상
- 세이브 v3 마이그레이션 (Phase 1·2 세이브 호환), 지역 클리어에 따른 방치 보상 증가

플레이: https://tomi-peter.github.io/sword-rune/

## Phase 4.5 + Phase 5 Online
- 프레임 애니메이션: Idle/Walk/Run/Attack/Cast/Skill/Hit/Dodge/Victory/Defeat (주인공·동료·몬스터·보스)
- 전투 타격감: 히트스톱, 화면 흔들림, 슬래시·파티클·충격파, 투사체, 잔상, 치명타 강조, 회피
- 성능: 화면 밖 컬링, 안개 텍스처 지역 단위 축소, 전투 UI 갱신 스로틀, 자동 품질 조절과 저사양 모드, FPS 표시
- UI/UX: 가로/세로 화면 대응, Safe Area, 설정에서 품질·흔들림·FPS 조절
- 밸런스: 시뮬레이션 기반 보스·지역 몬스터 체력/공격 상향
- PWA: manifest + service worker + 설치 버튼, 오프라인 플레이
- 세이브 v4 마이그레이션 (Phase 1·2·3 세이브 호환)

## Phase 4.5 Architecture Stabilization & Phase 5 Online (로컬 시뮬레이션)
- 저장 안정화: revision/timestamp/writerId, IndexedDB 트랜잭션 완료 확인, 최신 데이터 판별, Single Writer 다중 탭 동기화
- 온라인 화면: 계정(게스트/등록/로그인), 친구 코드, 파티 생성/참가/초대, 공유 월드 탐험, 협동 던전
- 서버 권위 구조: 캐릭터 검증, 협동 판정·보상 서버 정산 (로컬 권위 시뮬레이션 기본, 실서버 URL 입력 시 WebSocket 전환, 연결 실패 시 로컬 폴백)
- 백엔드 코드: Node.js REST + WebSocket (`server/`), Render 배포 설정(`render.yaml`) 보존. 무료 인프라 기준 문서는 `docs/Phase45Architecture.md` (Supabase Free 우선 검토)
- 세이브 v5 마이그레이션 (Phase 1~4 세이브 호환)

## Phase 6 Visual Overhaul + Supabase (2026-12-26)
- 타이틀 화면, 지역/보스 배너, 황동·양피지 UI, SVG 아이콘, 메뉴 탭/그리드/분할 (GP-008-A)
- 동료 솜이 비숑 프리제 에셋, 접촉 그림자, 베이크 프레임 선명도 상향
- Supabase 무료 프로젝트 sword-rune (Seoul ap-northeast-2) 어댑터: 온라인 화면에서 연결
- 협동 던전 파티 2인 이상 필수, 로컬 시뮬레이션 보상 실제 세이브 미반영
- 소스 브랜치: develop / 관리 문서: main docs/development-plan/
