# Stage 4 증거 폴더 — 캐릭터·직업·전직·스킬 (소스 `10406a71`)

| 항목 | SHA / 경로 |
|---|---|
| 부모(PR #39 HEAD, 무변경) | `e14fae3981ca5b7575b04e807f7524f468821db8` |
| 소스 커밋 | `10406a710f9674f1409290ec46a8d2b0410bb801` |
| QA 패키지 커밋 | `86320144ba643d6eacf74eebb4feb45b58aba6d2` (`phase1/qa/stage4-10406a71/`) |
| 고정 SHA raw.githack | `https://raw.githack.com/Tomi-Peter/sword-rune/86320144ba643d6eacf74eebb4feb45b58aba6d2/phase1/qa/stage4-10406a71/index.html` |
| 승인 디자인 고정 SHA | `468b2222d69953c22df6fbd8d3ad9e19941a87f3` |
| Draft PR | #40 (base `feature/ui-stage3-bag-20261231`) |

## 파일
- `stage4-compare-<vp>-<screen>.png` 27장 — 승인 468b2222(좌) vs 게임(우) 동일 조건. 360×674·390×844·844×390 × 9화면(character·jobs·jobs2·jobs-mage·skills·skills-awaken·skills-prereq·build·build-single). `stage4-compare-manifest.json`.
- `stage4-char-job-skill.mp4` — 390×844 실제 기능 조작 영상(53.4s): 캐릭터(스크롤·장비 상세·가방에서 장비 교체→능력치/전투력 즉시 반영) → 직업·전직(2차/1차 미리보기·마법사 미리보기·1차 전직·마법사 전환·특화) → 스킬(선행 조건 팝업→이동·강화 2회 탭·추천 스킬 빌드 선택/적용·해금 조건·SP 교환·초기화). 결과 수치 `stage4-video-result.json`.
- `stage4-9vp-<vp>.json` 9개 + `stage4-9vp-summary.json` — 9뷰포트(320×568·360×674·360×730·360×740·390×720·390×844·412×915·430×932·844×390, 뷰포트별 새 Chromium 프로세스). 각 뷰포트 10상태 × (가로 overflow·겹침·잘림·터치 44·깨진 이미지·콘솔/4xx/webglcontextlost 0·스크롤 도달) + 노드 30·간선 37 기하 검증.
- `stage4-functional.log` — 390×844 기능 실조작 로그(장비 장착 80→119/전투력 2,348→2,802, 1차 전직, 직업 전환, 특화, 자동빌드, 강화/초기화, 선행/해금 팝업, SP 교환).
- `stage4-regression.json` — 타 메뉴(가방 Stage 3·동료·퀘스트·도전·설정) 스모크, 타이틀/HUD.
- `stage4-asset-hash-check.json` — 승인 전직 아트 8종 git blob SHA=468b2222 8/8, SHA-256 8종 상이, dist 산출물 8종 일치, 스킬 아틀라스 SHA-256 일치.
- `stage4-rawgithack-check.json` — 고정 SHA URL Cold(10.4s)·Warm(8.4s) 렌더 검증.
