# 캐릭터 G3 독립 프로토타입 QA (2026-12-28, Muse 구현자 보고)

상태: **IMPLEMENTED — Tomi G3 승인 요청 대기. 자체 합격 선언 아님.**
범위: [CHARACTER_PROTOTYPE_GATE3.md](CHARACTER_PROTOTYPE_GATE3.md) 독립 프로토타입만.
정식 남녀 외형 선택 기능/SaveState 변경, 기존 게임 통합(G4), 운영 배포(G5), 전투 QA 작업 없음.
기존 브랜치만 사용(새 브랜치 없음), gh-pages 무변경.

## 프로토타입

- 경로: develop 커밋 `6075999e57e3cc7fccad327fdcc42cf976a08be7`, `phase1/qa/character-prototype-g3/` (`index.html`, `README.md`,
  `qa_character_g3.py`, `qa-results.json`)
- 실행: `cd phase1/qa/character-prototype-g3 && python3 -m http.server 8000`
  → `http://127.0.0.1:8000/index.html`
- 기준: main `435303e023776737591f8f401eb6880b79c09d9f`(G3 인계) / develop
  `e1d9f0a2a306c9effd333996695a583460cc5e03` / 승인 아트
  `36c11f9f3a360a4f4ac2588634fefc1703b782a2`
- 원본 로드: 핀 고정 커밋 raw URL(로컬 `sprites/` 동일 파일 우선), 브라우저에서
  SHA-256 검증. 재제작·틴트·크롭·대체 없음. 표시 스케일/앵커만 조정.
- 애니메이션: 기존 `phase1/src/main.ts` `ANIM_FRAMES`(10상태 43프레임)·`ANIM_RATE`·
  `ensureAnims` 베이크(scale 0.75, padX 0.34cw, padTop 0.30ch, padBot 0.06ch)·
  `fitChar`·origin(0.5,1)·flip 규칙(솜이 좌향 예외) 재현. 운영 코드 무변경.

## 원본 매핑 / 해시 비교 (11/11 일치)

| key | legacy texture key | 크기 | bytes | SHA-256 |
|---|---|---|---|---|
| hero-knight-f | hero-knight (alias) | 246×420 | 34,978 | dd065a2b…f91b17ad1 |
| hero-knight-m | 없음(신규) | 250×420 | 33,720 | cb8b8ab6…d3528275 |
| hero-mage-f | hero-mage (alias) | 266×420 | 43,078 | 74e461d3…b7952e3772c5 |
| hero-mage-m | 없음(신규) | 264×420 | 38,386 | 920da936…0deda9 |
| hero-guardian-f | hero-guardian (alias) | 293×420 | 40,884 | 1257c1a9…ae54b02 |
| hero-guardian-m | 없음(신규) | 283×420 | 39,452 | b6bb81a7…4f6d129 |
| hero-archer-f | hero-archer (alias) | 235×420 | 37,606 | 85bd2e3b…7938c84 |
| hero-archer-m | 없음(신규) | 250×420 | 38,056 | 7e1b9cde…43913c6 |
| comp-ria | comp-ria | 312×420 | 53,176 | 75c23aa4…80a27 |
| comp-kai | comp-kai | 315×420 | 43,378 | 65eb3475…665f21a0 |
| comp-somi | comp-somi (좌향) | 420×383 | 44,552 | a9e0fdef…454490 |

전체 해시는 manifest.json 및 프로토타입 검증 로그와 동일. 로컬 파일·브라우저 fetch
양쪽에서 11/11 일치 확인.

## 자동 QA 결과 (`qa_character_g3.py`, Playwright Chromium)

**51/51 PASS, FAIL 0** (`qa-results.json`).

- 해시: 로컬 11/11, 브라우저 11/11
- 프레임: 캐릭터당 43프레임 × 11 = 473, 10상태(idle/walk/run/attack/cast/skill/
  hit/dodge/victory/defeat) 생성 누락 0
- 주인공 fixture 8종 렌더, 동료 0~3명 배치
- 사방향+대각 이동, 좌우 flip, 솜이 flip 예외(우향 flip/좌향 해제)
- 월드 경계 클램프(양 모서리), 카메라 추적/클램프
- 전투 진입/종료, 공격·마법·스킬·피격·회피·승리·패배 상태 전환, 1×/3× 시퀀스
- 전투 표시 크기 주인공 70 / 동료 62 / 솜이 40px, 발 앵커 origin(0.5,1), 그림자
- 13지역 테마 순환, 메뉴/프로필/HUD/ATB 동일 원본 렌더
- 뷰포트 320/360/390/412/430px 세로 + 844×390 가로: 가로 오버플로 0, 콘솔/페이지
  에러 0, 실패 요청 0
- 헤드리스 FPS 42~60 측정(소프트웨어 렌더링; 실기기 성능 아님)

증거(바이너리라 커넥터 UTF-8 제한으로 GitHub 미등록, 로컬
`phase1/qa/character-prototype-g3/evidence/` 보관):
`g3-01-field-390x844.png`, `g3-02-compare-11.png`(11종 비교+프로필),
`g3-03-menu-profile.png`, `g3-04-movement.png`, `g3-05-battle-enter.png`,
`g3-06-action-{attack,cast,skill,hit,dodge,victory,defeat}.png`,
`g3-07-battle-exit.png`, `g3-08-viewport-*.png`(6종),
`g3-video-movement-battle.webm`(이동+전투 시퀀스 15.7초).

육안 확인: 11종 머리/발/무기 잘림 없음, 이름표·HP바 발 아래 분리, 그림자 발 앵커
일치. 발견·수정 1건: 지역 라벨이 HUD 칩에 가려지던 것을 캔버스 하단으로 이동,
전투 진형 간격 확대(이름표 겹침 해소) 후 재실행 51/51.

## NOT_TESTED / 미해결

- 실기기 터치·FPS·사운드·PWA: NOT_TESTED
- 13지역 실제 배경/오브젝트 위 렌더: 프로토타입은 테마 색상만 사용 — NOT_TESTED
- 일반/복수/정예/보스 적, 물약·도망, 30회 반복·장시간 자동사냥: 전투 QA 범위라
  이 작업에서 제외 — NOT_TESTED (기존 전투 QA 배포 보류 상태 유지)
- 세이브 호환: 세이브를 건드리지 않음. 정식 외형 선택은
  APPEARANCE_SELECTION_PLAN.md 별도 승인 대기 상태 유지
- Visual QA 점수/Tomi G3 승인: 미평가·대기. 승인 전 통합·배포 금지
- 마을 리아 동일 원본 적용 검토: 프로토타입 범위 밖, G4 통합 시 결정 필요
