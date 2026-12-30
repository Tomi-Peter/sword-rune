# evidence-stage2-4c142e58 — 2단계 실제 게임 UI 검증 증거

- 대상: `feature/ui-stage2-hud-nav-20261231` 최종 소스 커밋 `4c142e58069d510038a803419c57b22fd1a39a32`의 빌드 산출물을 담은 실행 패키지 `phase1/qa/stage2-4c142e58/index.html`.
- 요약·판정: `../STAGE2_HUD_NAV_EVIDENCE_20261231.md`

## 파일

| 파일 | 내용 |
|---|---|
| `stage2-check.json` | Playwright headless Chromium 9뷰포트(`320×568, 360×674, 360×730, 360×740, 390×720, 390×844, 412×915, 430×932, 844×390`) 실측 전체 JSON. 뷰포트별: 타이틀(로고 naturalWidth·해시·버튼 rect/중심 오차) / 필드·전투·도전 measure(rect·computed) / 승인 preview 같은 셀렉터 delta / field·battle·quest·modal·card hit-test(elementFromPoint 5점+원형 내부 4점) / 자동사냥 토글 전후 상태 / 방치 보상(<5분·2h 정산·수령·재클릭) / 6탭 열기·닫기 / 미니맵 지도 / 도전 4카드·실제 클릭(360×674 `bountyDaily` 전투 시작) / 전투(ATB·버튼 5종·배속·스킬큐·도망) / 콘솔 오류·4xx·운영 origin·가로 스크롤. |
| `stage2-compare-field-*.png` (360×674, 360×730, 390×844, 844×390) | 승인 `preview.html#field`(좌) vs 실제 게임 필드(우) |
| `stage2-compare-battle-*.png` (360×674, 390×844) | 승인 `preview.html#battle`(좌) vs 실제 게임 전투(우) |
| `stage2-compare-modal-challenge-*.png` (360×674, 390×844) | 승인 `preview.html#challenge`(좌) vs 실제 게임 도전 패널(우) |
| `stage2-compare-modal-quest-*.png` (360×674, 390×844) | 승인 `preview.html#bag`(공통 모달 셸·하단 메뉴 기준, 좌) vs 실제 게임 퀘스트 패널(우) |
| `stage2-compare-modal-bag-shell-360x674.png` | 승인 `preview.html#bag`(좌) vs 실제 게임 가방 패널(우, bag2 셸·본문 3단계 보존 — 참고) |
| `stage2-compare-title-*.png` (360×674, 390×844) | 승인 `preview.html#title`(좌) vs 실제 게임 타이틀(우) — 1단계 회귀 확인 |
| `stage2-compare-manifest.json` | 비교 캡처 13장의 좌/우 원본 경로·크기 |
| `STAGE2_PACKAGE_MANIFEST.copy.json` | 실행 패키지 `STAGE2_PACKAGE_MANIFEST.json` 사본(205파일 bytes·sha256·blob sha1) |

같은 비교 PNG 는 워크스페이스 `browser/stage2-compare-*.png` 에도 있다.
