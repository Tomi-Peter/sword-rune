# 가방 안정화 G1 재작업 (G1-01~09)

- 실행 링크: https://htmlpreview.github.io/?https://github.com/Tomi-Peter/sword-rune/blob/develop/phase1/qa/bag-stable-prototype/execution.html
- 소스: `phase1/qa/bag-stable-prototype/index.html` (격리 fixture, 게임 코드/세이브/경제 무변경)
- execution.html: 등록 원본 커밋 raw URL 참조 (가방/HUD/물약 `b38b442`, 캐릭터 `36c11f9`, 월드 `be0e544`, 원본 무변경)
- 규칙 참조: `phase1/src/domain.ts` enhanceCost/decomposeYield/potentialScore, `data.ts` CONSUMABLES 가격, `main.ts` 자동 장착 미리보기·잉여 일괄 분해(개당 골드 1,000)

## G1 항목별 수정

| ID | 수정 |
|---|---|
| G1-01 | 고정 용량 150 제거, `장비 N · 물약 총수량` 실수량 표시 (상태에서 파생) |
| G1-02 | 필터 변경 시 첫 유효 UID로 선택·상세 갱신, 빈 결과 처리 |
| G1-03 | 단일 상태 `equipped[cat]=uid`에서 장착 슬롯·✓체크·상세 파생 렌더링 (+10/+9/+10/+8/+7/+10 일치) |
| G1-04 | 실제 상태 전이: 장착/강화(비용 차감·plus 증가)/분해(제거·정수 지급)/물약 사용·구매(수량·골드·HP/MP)/자동 장착 미리보기·취소·적용/일괄 분해 미리보기·취소 |
| G1-05 | 물약 상세 분해 버튼 제거, 사용/구매/닫기만, 수량 0·골드 부족 비활성화. 세트 요약·자세히 + 잉여 일괄 분해 접근 유지 |
| G1-06 | 헤더 닫기→가방 열기/하단 메뉴 재열기, 상세 닫기(선택 해제), 스크롤 유지 |
| G1-07 | 기존 B안 원본 복원: 초원 배경, 캐릭터 초상+portrait_frame, character_nameplate, level_badge, meter_track/hp·mp_fill, currency_capsule+gold_coin/essence_gem, panel_cream, button_gold/cream, nav 원본. 전투 공지 바 유지 |
| G1-08 | 이름은 썸네일 아래 별도 행, 물약 프레임 종류별 색상(녹/청/금/보라), 터치 영역 전부 44px 이상, 좁은/짧은 화면 필터 행 분리·가로 스크롤 |
| G1-09 | 아래 검증 범위 참조. 실기기·실게임 연동·원본 해시 전수는 NOT_TESTED |

## 검증 (`qa_bag_g1.py`, headless Chrome)

- 뷰포트 320×568·360×740·390×720·390×844·412×915·430×932·844×390 전부 PASS
- 항목: G1-01 개수, G1-02 필터 상세, G1-03 슬롯/체크 동기화, G1-04 상태 전이 수치 일치
  (물약 사용 수량-1·HP 회복, 구매 골드-60, 강화 plus+1·비용 차감, 장착 UID 교체·슬롯 표시,
  분해 제거·정수 지급, 자동 장착 취소 무변경→적용 후 전 부위 잠재 최고, 일괄 분해 취소 무변경),
  G1-05 물약 분해 없음, G1-06 닫기/재열기, G1-08 터치 ≥44px,
  독립 스크롤·고정 영역·선택 시 스크롤 유지, 가로 오버플로 0, 깨진 이미지 0, 콘솔 오류 0
- 결과 JSON: `g1-qa-result.json`
- 조작 영상 (390×844): 스크롤→선택→물약 필터→사용→전체→강화→장착→자동 장착 미리보기 취소→적용→닫기/재열기
  - `bag-g1-prototype-390x844.mp4` / `.webm` (바이너리라 GitHub 텍스트 푸시 제외, 로컬 보관)
- 캡처: `bag-g1-390x844.png`, `bag-g1-potion-390x844.png`, `bag-g1-auto-preview-390x844.png`,
  `bag-g1-320x568.png`, `bag-g1-430x932.png`, `bag-g1-844x390.png`, 전후 비교 `bag-g1-compare-390x844.png`
  (바이너리라 GitHub 텍스트 푸시 제외, 로컬 보관)

## NOT_TESTED

- 실기기 터치 스크롤 감각, 실제 게임 데이터/세이브 연동, 자동사냥·전투 회귀, 원본 에셋 해시 전수 비교
- 승인 전 동료·캐릭터 단계, 실게임 통합, 운영 배포 금지 (라이브 r133 무변경)

## 결함 수정 후보 (Design Freeze 증거 기록 기반, 검증기 NOT_TESTED)

- 기준: `docs/development-plan/qa/design-lock` Design Freeze 단일 기준. 기준 문서·검증기·승인 원본 무변경, 재해석/새 시안 없음.
- 독립 검증기 실행: 보안 점검 차단으로 **NOT_TESTED**. 아래 로컬 측정은 검증기 대체가 아니며 PASS로 포장하지 않는다.
- 수정 결함만:
  - 필터 두 줄 → 필터 8종+정렬 한 줄 고정 (`flex-wrap:nowrap`)
  - 상세 이중 스크롤/가시 높이 부족 → 상세 `flex:0 0 auto;overflow:visible`, 그리드만 스크롤
  - 하단 버튼 잘림/hit-test FAIL → 조작 버튼 한 행 배치, 높이 44px 이상, 가로 화면 상세 우측 열 분리
- 로컬 측정 (`qa_bag_defect_fix.py`, headless Chrome, 320×568·360×740·390×720·390×844·412×915·430×932·844×390):
  - 필터 한 줄, 상세 scrollHeight≤clientHeight, 버튼 6개(auto·bulk·setToggle·enhance·equip·decompose) hit-test·뷰포트 내·높이 ≥44px, 그리드 스크롤 가능, 가로 오버플로 0, 깨진 이미지 0, 콘솔 오류 0 — 7종 전부 측정 통과
  - 상태 전이: 물약 사용 수량-1, 구매 골드-60, 강화 plus+1·비용 차감, 장착 UID 교체, 분해 제거, 자동 장착 취소 무변경→적용 — 수치 일치
  - 결과 JSON: `defect-fix-qa-result.json` (검증기 NOT_TESTED 명시)
  - 캡처/영상: `bag-fix-before-390x844.png`, `bag-fix-after-390x844.png`, `bag-fix-compare-390x844.png`, `bag-fix-after-320x568.png`, `bag-fix-after-844x390.png`, `bag-fix-prototype-390x844.webm` (바이너리라 GitHub 텍스트 푸시 제외, 로컬 보관)
- NOT_TESTED: Design Freeze 독립 검증기, 원본 에셋 해시 재확인, 실기기, 실게임/세이브 연동.
- 승인 전 실게임 통합·후속 메뉴·운영 배포 금지. 라이브 r133 무변경.

## 터치 영역 결함 수정 후보 (2026-12-28, 승인 대기)
- 유지: 그리드만 스크롤/상세 고정 구조, 하단 버튼 한 행 배치, HUD/프레임/하단 6메뉴, `장비 64 · 물약 28`
- 수정: 필터 칩 8종 → 기존 아이콘 포함 분류 드롭다운(8종 유지) + 정렬 버튼(등급/전투력/강화 순환) 한 줄
- 수정: 자동 장착/잉여 일괄 분해 너비 균등화 — 320px 일괄 분해 43.2px → 48.5px
- 로컬 측정 (`qa_bag_touch_fix.py`, headless Chrome, 7종): 분류/정렬/닫기/상세 닫기/강화/장착/분해/자동 장착/일괄 분해/세트 자세히 전부 너비·높이 ≥44px, hit-test·뷰포트 내, 드롭다운 옵션 8종 아이콘 포함 각 ≥44px, 필터 전환 시 상세 갱신(잔류 없음), 상세 이중 스크롤 없음, 그리드 스크롤 가능, 오버플로/깨진 이미지/콘솔 오류 0
- 상태 전이: 8종 분류 전환 상세 일치, 정렬 순환, 물약 사용/구매, 강화, 장착, 분해, 자동 장착 취소 무변경/적용 일치
- 장착 슬롯 표시 크기는 320px에서 38.3px, 360px에서 43.7px이며 터치 영역은 사방 4px 확장으로 46.3px/51.7px 확보 (시각 크기 무변경)
- 캡처/영상: `bag-touch-before/after/compare-390x844.png`, `bag-touch-dropdown-390x844.png`, `bag-touch-after-320x568.png`, `bag-touch-after-844x390.png`, `bag-touch-prototype-390x844.webm` (바이너리라 GitHub 텍스트 푸시 제외, 로컬 보관)
- Design Freeze 독립 검증기: 보안 점검 차단으로 NOT_TESTED. 로컬 측정은 검증기 대체가 아니며 검증 완료가 아니다.

## 가방 G1 모바일 웹 재작업 후보 (2026-12-28, 승인 대기)
- 지시서: `docs/development-plan/qa/BAG_G1_MOBILE_WEB_REWORK_20261228.md` (80752f3). Design Freeze/검증기/승인 원본 무변경, 허용 범위 `phase1/qa/bag-stable-prototype/`만.
- 수정 전 재현(390×844): 자동사냥 안내 바 높이 24px+여백, 초기 자동 선택 상세 170px 점유, 목록 281px. 320×568 목록 65px, 드롭다운 하단 잘림(메뉴 bottom 585 > 모달 480). 844×390 드롭다운 잘림(bottom 539 > 302). 조작 버튼 너비 약 58px로 라벨 압축.
- 수정: G1-01 안내 바 DOM·레이아웃 완전 제거(자동사냥 기능·문구 재추가 없음). G1-02 목록 확장. G1-03 초기 미선택, 선택 시에만 상세, 닫으면 목록 복원, 필터 전환 시 보이지 않는 선택 해제(자동 선택 금지). G1-04 아이템 조작 행(강화·장착·분해/사용·구매)과 공통 조작 행(자동 장착·잉여 일괄 분해·세트 자세히) 분리, 글자 13.5px, 높이 48px. G1-05 필터 한 줄 유지, 드롭다운 가용 높이 계산(아래 부족 시 위로 열림)+메뉴 일시 스크롤.
- 로컬 측정 (`qa_bag_rework.py`, Android Chrome UA·터치 입력, 7종): 안내 바 없음, 초기 미선택, 필터 한 줄, 세로 복수 행(390×844 목록 421px·5행, 320×568 목록 185px·2행), 선택 상세 표시/닫기 복원, 드롭다운 잘림 0·메뉴 스크롤 후 물약 실제 터치 선택, 목록 터치 스크롤 끝까지, 조작 버튼 너비·높이 ≥44px·hit-test·뷰포트 내, 상세 이중 스크롤 0, 가로 오버플로/깨진 이미지/콘솔 오류 0 — 전 항목 로컬 PASS.
- 상태 전이(실제 터치): 물약 사용 수량-1, 구매 골드-60, 강화 plus+1·비용 차감, 장착 UID 교체, 분해 제거·선택 해제, 자동 장착 취소 무변경→적용, 일괄 분해 취소 무변경, 정렬 3종 순환 — 수치 일치.
- 캡처/영상: `bag-rework-before/after/selected/dropdown/compare-390x844.png`, `bag-rework-after-{7종}.png`, `bag-rework-prototype-390x844.webm` (바이너리라 GitHub 텍스트 푸시 제외, 로컬 보관). 승인 원본 좌/후보 우 비교는 수정 전 후보(e7046dc) 기준이며 승인 원본 이미지 비교는 NOT_TESTED.
- NOT_TESTED: Design Freeze 독립 검증기(보안 점검 차단, 우회 금지), 실기기 Android Chrome 주소창 표시/숨김·회전, 실게임/세이브 연동, 원본 에셋 해시 재확인. 로컬 측정은 검증기 대체가 아니며 검증 완료가 아니다.
- 승인 전 후속 메뉴·실게임 통합·운영 배포 금지. 라이브 r133 무변경.
