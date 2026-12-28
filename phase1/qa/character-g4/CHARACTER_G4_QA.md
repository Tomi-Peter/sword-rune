# 캐릭터 G4 통합 후보 QA (2026-12-28, develop 전용 — 배포 없음)

상태: **IMPLEMENTED (통합 후보) — Tomi 캐릭터 배포 승인 대기. 자체 합격/VERIFIED 아님.**
라이브는 r131 전투 QA 배포본 유지, 캐릭터 신규 에셋 미포함. gh-pages 무변경.

## 승인 범위 판정

- Tomi 승인: 전투 QA r131 배포 + 캐릭터 G4 통합 후보까지. 캐릭터 운영 배포는 별도 승인 전 금지.
- `APPEARANCE_SELECTION_PLAN.md`는 main 문서상 여전히 "승인 요청 / 승인 전 코드 수정·통합·배포 금지"
  상태이므로, 정식 남녀 외형 선택 UI와 `SaveState.appearance` 필드는 구현하지 않았다.
- 따라서 여성 4종은 기존 legacy 텍스처 키(`hero-knight` 등)에 매핑해 즉시 교체하고,
  남성 4종은 신규 키(`hero-knight-m` 등)로 등록만 했다(선택 진입점 없음).
  외형 선택이 승인되면 UI/세이브만 추가하면 된다.

## 변경 (develop 후보)

- `phase1/src/main.ts`만 수정: 승인 원본 import 교체, 남성 4키 `CHAR_KEYS`/preload 등록,
  마을 리아 POI `npc-girl`→`comp-ria`(안내자 NPC는 `npc-girl` 유지),
  동료 진형 주인공 초상을 현재 직업 기준으로 수정(기존 검사 고정 불일치).
- 승인 원본: 아트 커밋 `36c11f9f3a360a4f4ac2588634fefc1703b782a2`
  `art/characters-b-v1/sprites/*.webp` 11종을 로컬 `assets/`에 바이트 무변경 복사
  (재제작·틴트·크롭·압축·대체 없음). 바이너리는 커넥터 UTF-8 제한으로 develop 푸시 제외,
  기존 에셋과 동일하게 로컬 보관 + 핀 고정 아트 커밋이 원본이다.
- 기존 ID/43프레임 베이크/flip(솜이 좌향 예외)/세이브 스키마 무변경.
  HUD 초상·캐릭터 화면·직업 카드·동료 패널·ATB·타이틀은 동일 import를 공유해 자동 반영.

## 원본 해시 (11/11 일치)

| 파일 | 크기 | bytes | SHA-256 |
|---|---|---|---|
| hero-knight-f.webp | 246×420 | 34,978 | dd065a2b82a2e939bfbb5b2121d45dae6be2901959c9b6ef1439ef7f91b17ad1 |
| hero-knight-m.webp | 250×420 | 33,720 | cb8b8ab6fc66966182c871a53121a2bbbad4e6ce6bd44155a8d3e792d3528275 |
| hero-mage-f.webp | 266×420 | 43,078 | 74e461d370e456041646b0f4d8c8a90fdf7f9b2b6cd18b9e2705b7952e3772c5 |
| hero-mage-m.webp | 264×420 | 38,386 | 920da936bb6770da44bedc36c38960e8f1bd061bba7d24e82c4fe9792c0deda9 |
| hero-guardian-f.webp | 293×420 | 40,884 | 1257c1a928e5009367e2a8ffcc6156eb60bfb22c7dc37013f9e801225ae54b02 |
| hero-guardian-m.webp | 283×420 | 39,452 | b6bb81a7056a428a781dc68ba69045f4acd5cdfa59743139fb78ff8584f6d129 |
| hero-archer-f.webp | 235×420 | 37,606 | 85bd2e3b98809a32a6a87dea4420a21859748c130e5426486238a497d7938c84 |
| hero-archer-m.webp | 250×420 | 38,056 | 7e1b9cde897df606ddb8e320e8ba4b5a9969557a1b8d6b53bc97ec3fc43913c6 |
| comp-ria.webp | 312×420 | 53,176 | 75c23aa486ce605425ae50d0f6b08938a31f11ab5a3f7026464ce32e43880a27 |
| comp-kai.webp | 315×420 | 43,378 | 65eb3475df7ac3a6d289cf3bace79c776e704164b4a0d495a0bb36ce665f21a0 |
| comp-somi.webp | 420×383 | 44,552 | a9e0fdefb6f10c0adb3a21789559b719ab312a1bbaf8407a6080f9a68f454490 |

## 자동 QA (`phase1/qa_character_g4.py`, 실제 게임 dist)

**51/51 PASS, FAIL 0** (`qa-results.json`), 단위 97/97, 빌드 성공,
전투 회귀 HUD+스킬 FAIL 0 (`qa/battle-qa-r131/g4-candidate-results-hud-skill.json`).

- 로컬 에셋 SHA 11/11, dist 번들 base64 포함 11/11
- 텍스처 치수 11/11, 캐릭터당 43프레임×11·10상태 애니메이션 누락 0
- 마을 리아 `comp-ria`, 안내자 NPC 전원 `npc-girl` 유지
- 직업 4종 전환: legacy 키 + HUD 초상 data URI 길이 승인 원본과 일치
- 영웅 flip 좌/우, 솜이 `comp-somi` 좌향 예외 상태, 전투 진입
- 세이브 호환: 저장→재접속 레벨/직업 유지, `appearance` 필드 없음(강제 변경 0)
- 뷰포트 320/360/390/412/430 + 844×390 가로 오버플로 0, 콘솔/요청 실패 0

증거 스크린샷(바이너리라 로컬 `phase1/qa/character-g4/`):
`g4-01-village-ria-field-390x844.png`, `g4-02-class-{swordsman,mage,guardian,archer}-390x844.png`,
`g4-03-hero-panel-390x844.png`, `g4-04-companion-panel-390x844.png`,
`g4-05-field-flip-390x844.png`, `g4-06-battle-390x844.png`, `g4-07-viewport-*.png`(5종).
육안 확인: 필드/전투/캐릭터·동료 패널 신규 외형 표시, 머리·발·무기 잘림 없음,
이름표·HP바 분리, 그림자 발 앵커 일치.

## NOT_TESTED / 잔여

- 실기기 터치·FPS·사운드·PWA, ChatGPT/Tomi 독립 검증: NOT_TESTED
- 남녀 외형 선택 UI/세이브: 미승인이라 미구현 (남성 4종 등록만, 진입점 없음)
- 신규 스프라이트 장시간 자동사냥·보스전: NOT_TESTED (전투 진입/일반 전투만 확인)
- 캐릭터 운영 배포: **미실행**. 승인 시 SW 캐시 상향 + 에셋 청크 재배포 필요
  (남성 4종 포함으로 번들 약 +200KB base64).
