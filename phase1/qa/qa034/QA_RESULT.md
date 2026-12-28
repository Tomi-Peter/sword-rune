# QA-034 r137 캐릭터 모바일 안정화 후보 — 후속 검증

- 기준: 운영 r137 `aa0580e`, 후보 PR #14 `dc508e1dfbe2c0218830314eb2282be9ce34c52a`, base develop `f65d319`
- 최신 main 기준 확인: `338be4dc14c6ab324e43a6c6351cb110b811be25` AGENTS.md 「필수 전 메뉴 UI 크기 규격화」, `docs/development-plan/UI_METRICS_STANDARD.md`, `docs/development-plan/ui-metrics.json` (`PROPOSED_NOT_APPROVED_FOR_RUNTIME`, `NOT_MEASURED`)
- 범위: QA-034 C-01~09만. 전 메뉴 UI 규격화는 제안 수치 미승인·미실측이므로 이번 후보에 런타임 적용하지 않았고, 범위를 전 메뉴로 확대하지 않았다.
- 승인 전 병합·배포 금지. 운영 r137 유지.

## C-01~09 (후보 dc508e1)

- C-01 HP: `stats()`에서 save.hp/mp 상한 정규화. 입력 HP 2,320 → 실제 상태 930/930, MP 9,999 → 226/226 clamp 검증
- C-02 각성: Lv.32에서 `Lv.100 필요` disabled, 실행 가드 유지
- C-03 능력치 중복 제목 제거, 여백 축소
- C-04 직업 단계 마크, 현재/전환 대상 구분, 반복 초상 제거. 승인된 전직 단계별 에셋 없음 보고
- C-05 트리 상단 여백·캔버스 높이 축소, 스크롤 유지
- C-06/C-09 선행/현재/다음 구분, 충족 ✓ 녹색·미충족 ✗ 주황, 칩 이동 유지
- C-07 선택 단일 링, 상태 색상 구분, 연결선 투명도
- C-08 하단 자동빌드·초기화·강화하기 3버튼 고정, 겹침 0

## 후속 검증 (2026-12-29)

- Actions `Sword-Rune build and unit QA` success: https://github.com/Tomi-Peter/sword-rune/actions/runs/52331587119/job/161851816986 (Supabase Preview skipped)
- 로컬 build PASS (tsc + Vite), 후보 코드 변경 없음
- 선행 칩 전수 재실행: 4직업 × 액티브/패시브, **148/148 PASS, FAIL 0, console error 0**. 전수 목록 `qa034-followup.json`의 `prereq`
- 대표 교차 이동: 바람 보법 → 액티브 피의 맹세, 360×674·390×844 모두 kind=active, sel=node=bloodoath
- 360×674: overflowX 0, console 0, 트리 스크롤 액티브 25px·패시브 256px·각성 25px, 하단 버튼 top 543/bottom 579 표시
- 390×844: overflowX 0, console 0, 트리 스크롤 액티브 25px·패시브 73px·각성 25px, 하단 버튼 top 713/bottom 749 표시
- 캡처: `qa034-{stats,class,skill-active,skill-passive,skill-awaken,windstep,bloodoath-after-chip}-{360x674,390x844}.svg` (PNG 원본은 로컬, GitHub에는 SVG 임베드)
- 실행 후보: `execution.html` (후보 JS/CSS 인라인, 승인 B안 에셋 팩은 운영 경로 참조. 병합·배포 아님)
- 재현 스크립트: `qa_qa034_followup.py` (dist에 운영 `assets-b` 팩 연결 필요)

## 잔여·NOT_TESTED

- 캡처에서 확인한 잔여 표시: 능력치 성장 카드 `별빛 …` 말줄임, 패시브 5열 행 가장자리 노드명 일부 잘림, 스크롤 중간 티어 라벨 일부 잘림. 이번 후속 범위에서 코드 수정하지 않았고 승인 판단 자료로 남긴다.
- 실기기 주소창 360×674/360×730 전환·터치 스크롤 감각: NOT_TESTED
- ChatGPT 독립 QA: NOT_TESTED
- Design Freeze 독립 검증기: NOT_TESTED
- 전 메뉴 UI 실측·공통 수치 승인: NOT_TESTED (별도 작업)
