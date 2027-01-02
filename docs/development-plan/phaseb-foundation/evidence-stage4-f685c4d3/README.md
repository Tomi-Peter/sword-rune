# Stage 4 R2 수정 증거 — 승인 468b2222 무스크롤 구조 복원 (소스 `f685c4d3`)

- PR #40 (`feature/ui-stage4-char-job-skill-20261231`) · 부모 HEAD `61d82b24bcb5e8bd568308b1866c312590827ca8`
- 소스 커밋 `f685c4d31fe2bc43d32f41de21bee64da0f59b8e` — 변경 3파일 `phase1/src/main.ts`, `phase1/src/design-common-ui.css`, `docs/development-plan/MASTER_PROMPT.md`
- QA 패키지 커밋 `d1b2de71d04f5e07b1e3a8be2d82571d50fca7d0` — `phase1/qa/stage4-f685c4d3/` (214파일)
- 고정 SHA URL: `https://raw.githack.com/Tomi-Peter/sword-rune/d1b2de71d04f5e07b1e3a8be2d82571d50fca7d0/phase1/qa/stage4-f685c4d3/index.html`
- 승인 디자인 고정 SHA `468b2222d69953c22df6fbd8d3ad9e19941a87f3`

## 적용 결정
- **캐릭터 XP = 옵션 B-A**: 승인 `power-card` 행 가운데에 미니 XP 바 + 실제 수치(예 `999,999/1,072,491`) — 세로 추가 0, 승인 paperdoll·6슬롯·summary 크기 그대로.
- **성장·자동사냥 4행 제거**: 별빛 각성→스킬 탭 각성 노드, SP 교환→스킬 헤더 `.skill-sp`, 방치 보상→필드 HUD `#idleRewardBtn`, 자동사냥→필드 HUD `#autoHuntHud` (4곳 모두 실조작 확인).
- **직업·전직(2026-12-29 확정)**: 특화 메뉴(돌격·수호·신속) 전체 제거 + 특화 보너스 능력치 적용 제외, 자동빌드 중복 버튼 제거(스킬 탭 [추천 스킬 빌드]로 통합). `save.specialization` 필드는 호환용 파싱만 유지.
- **직업 스크롤 정책**: 360×674·390×844 무스크롤(승인과 동일), 320×568·844×390 승인과 동일한 jobs-content 내부 스크롤.
- **MASTER_PROMPT 정정**: `docs/development-plan/MASTER_PROMPT.md` §5 "특화 및 프리셋을 유지한다" 아래 2026-12-29 확정 정정 노트 추가.

## 파일
- `stage4-r2-summary.json` — 4뷰포트 승인 대비 실측(캐릭터·직업·스킬·고레벨 XP)·결정·기능·세이브 호환·빌드·raw.githack 요약
- `verify-<vp>.json` 4개 — 320×568·360×674·390×844·844×390 (뷰포트별 새 Chromium 프로세스)
- `compare-<vp>-<screen>.png` 16장 — 승인 468b2222(좌) | 수정 후 게임(우) (character·jobs·skills·character-lv150)
- `stage4-r2-func-final.json` — 실조작(추천 빌드·SP 교환·별빛 각성·방치 보상·자동사냥·1차 전직·직업 전환 확인창) + 특화 보너스 미적용 + 구 세이브 호환
- `stage4-r2-vitest.log` — vitest 7파일 117/117 통과
- `stage4-r2-rawgithack-check.json` — 고정 SHA Cold 9.5s / Warm 7.6s, HTTP 200, 콘솔·4xx 0
