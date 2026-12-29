# B안 Design Freeze / 가방 G1 단일 변경 통제 계약

상태: **가방 G1 BLOCKED (레이아웃 결함 미해결), 운영 배포 불허**. 2026-12-28. 이 문서는 가방 안정화 범위에서 충돌하는 이전 지시(특히 필터 2행 허용)보다 우선한다. 다른 화면 동시 수정 금지. 기존 QA ID·기능·기록을 삭제하지 않는다.

## 사용자 승인 변경 이력 — 2026-12-28 (장착 슬롯)
- 사용자 승인: 가방 상단에 중복 표시되는 장착 장비 6슬롯은 제거한다. 장착 장비 6종의 상세 표시는 기존 캐릭터 메뉴에만 유지하고, 가방 목록의 장착 체크와 실제 UID/강화/스탯/비용/장착·해제·자동 장착 로직은 그대로 보존한다.
- 가방의 수직 공간을 목록으로 회수한다. 슬롯을 단순 숨김 처리하거나 빈 래퍼·여백을 남기는 방식, 대체 장착 표시 행을 추가하는 방식은 금지한다. 가방 UI 수정만 승인되었으며 G1 최종 승인·캐릭터 메뉴 수정·실게임 통합·운영 배포 승인이 아니다.
- 아래 계약과 JSON/검증기에서 슬롯 요구사항만 사용자 승인에 따라 갱신한다. 기존 초기 미선택/상세 열기·닫기 계약을 독립 검사기가 실제 클릭으로 확인하도록 보정한다. 원본 65개 해시 및 다른 필수 조건은 유지한다.

## 1. 기준 원본과 소유 구분
- 역사상 사용자 승인으로 운영 통합된 r128 가방/HUD 기준: develop `9c1f269e511e1140220e78a918ab76f9557e8c1c`, gh-pages `ea311d6ae1891f897ced52b20d4a67503e6412eb`, [승인 기록](https://github.com/Tomi-Peter/sword-rune/commit/4f37775c91d3124bdb5765925704aa220f85d07f). r128의 실기기 및 전체 시각 검증 완료를 소급 주장하지 않는다. 현재 운영판 전체를 r128로 롤백하지 않는다.
- `design-lock.json`은 r128 배포 manifest의 가방 장비 25+프레임 6+HUD 28(59개), 물약 등록 원본 4개, G1 비교 fixture의 초원/기사 초상 2개(총 65개)를 바이트 SHA-256과 커밋/경로로 고정한다. 초원/초상 두 원본은 이 QA fixture에만 한정되며 실제 게임 지역/캐릭터를 고정하라는 뜻이 아니다. 다른 96종 몬스터·지역·동료 등은 가방 스코프에서 변경 금지이고 각 후속 게이트에서 별도 lock을 만든다.
- 승인된 화면 캡처를 동일 해상도/동일 테스트 데이터로 확보해 좌측 승인 기준(r128), 우측 후보 SHA를 명시한다. r128의 동일 fixture 캡처가 현재 접근 가능한 GitHub 파일로 확보되지 않아 픽셀 비교 기준 이미지 확정은 NOT_TESTED. 직전 불합격 후보를 새 승인 기준으로 삼지 않는다.
- 역할: ChatGPT가 디자인 원본/독립 검증 기준을 관리하고 Muse는 허용된 UI/로직 범위만 연결한다. 사용자(Tomi)만 디자인 승인 및 별도 운영 배포 승인. 구현자가 lock/검사기/승인 상태 또는 기준 이미지를 변경하여 통과 처리할 수 없다.

## 2. 불변 계약
| 영역 | 고정 / 수용 조건 |
|---|---|
| 에셋 | 승인된 이미지 바이트·색·외형 동일. AI 재생성, 대체 이모지/SVG, 크롭·틴트·필터·변환 금지. 기존 승인된 지팡이/활 예외는 실제 통합 시 해당 승인 매핑 보존. G1 격리 fixture에서는 lock에 있는 raw 원본만 로드. |
| 공통 외곽 | HUD 초상/이름/직업/Lv/HP/MP/골드/정수, 필드, 6탭 메뉴·선택 상태, 원본 네이비/아이보리/골드 프레임. 현재 지역·캐릭터 데이터 연결 및 전투 공지 유지. 공통 외곽 재디자인 금지. |
| 가방 | 장비 N · 물약 총수량, **상단 장착 슬롯 0개(삭제), 캐릭터 메뉴의 기존 6슬롯 보존**, 5열 정사각 썸네일과 정확한 등급/강화/장착 체크·수량 표시. 중복 슬롯에 쓰였던 높이는 목록에 회수하며 초기 전체 목록에서 실제 장착 UID와 체크 6종 일치. 가짜 용량 150 금지. 아이템명과 이미지/배지 분리. |
| 필터 | **정렬 포함 한 줄**. 8개 분류 전부 접근(물약 포함). 좁은 폭은 기존 아이콘을 포함한 분류 드롭다운/더보기로 축약; 정상 폭도 한 줄. 화면 및 필터 자체 가로 스크롤/2행/축소 터치 금지. 키보드·터치 접근 검증. |
| 상세 및 조작 | 목록만 단독 세로 스크롤. 선택 상세는 닫기/취소 가능, 길면 별도 접근; 상세 2차 스크롤로 주요 버튼 숨기기 금지. 자동 장착·잉여 일괄 분해·세트 자세히는 고정 접근. 선택 시 강화/장착/분해 또는 물약 사용/구매 접근 가능. 실제 클릭/터치 폭·높이 ≥44 CSS px, 버튼·목록·하단 내비 겹침/잘림 0. |
| 기능 | 기존 UID·장착·강화/분해 비용과 잠금·자동 장착 미리보기/취소/적용, 물약 4종·0수량/구매/사용/회복, 세트·골드/정수·자동사냥·저장 유지. fixture 상태 변화와 실제 게임 연결 검증은 별도. 토스트만으로 PASS 금지. |
| 범위 | `phase1/qa/bag-stable-prototype/`만 허용. G1 기준 커밋 f5e24663… 이후 후보의 누적 diff를 검증. 타 메뉴/공통 게임 CSS/게임 로직/세이브/에셋 추가 생성/배포 파일 무변경. 기존 작업 충돌 시 별도 브랜치로 격리. |

## 3. 실행 가능한 독립 검사
- `verify_design_lock.py`, `design-lock.json`은 신뢰된 main 버전에서 실행. 후보의 자체 QA 코드와 분리한다. Python 3 + Playwright Chromium 필요. 테스트는 격리 context에서 실행; 실제 사용자 저장/운영 접근 금지. 승인 raw asset URL의 참조 SHA/경로/실제 바이트를 검증하고 로컬 Git 객체에서 공급한다. 이미지의 승인 원본 바이트(65개)와 HUD/내비 기본 역할 매핑, 후보 diff, 7개 viewport(320×568·360×740·390×720·390×844·412×915·430×932·844×390), 필터 줄수·가로 overflow, 푸터/상세 영역 clipping과 실제 hit-test, 양 방향 터치 크기, 목록 스크롤 전후 고정/마지막 행, 실제 닫기 클릭, 로드/콘솔 오류를 검사한다.
- 가방 HTML은 `.modal`, `.mhead`, `.chips`, `.gridwrap .grid .cell`, `.detail`, `.nav`, `.xbtn`, `.dx`, `data-act=auto/bulk/setToggle/enhance/equip/decompose` 등 현재 검사 계약을 제공한다. 가방의 `.equip`/`#equip`/`.slot` 중복 장착 행은 DOM에서 제거하고, 전체 목록의 실제 장착 셀 `.cell .eqcheck`와 UID 및 접근성 라벨을 보존한다. 캐릭터 메뉴 보존은 통합 전후 별도 회귀 검증 대상이다. 분류 드롭다운/더보기는 한 행에서 가시 hit-tested 진입점 제공. 선택 상태가 아닌 경우도 자동 장착/세트 등 고정 조작 접근을 별도 확인. 테스트를 통과시키기 위해 가짜 DOM이나 숨겨진 복제 버튼을 만들지 않는다.
- 재현 방법: 신뢰된 main의 검사기/lock을 작업용 폴더에 추출하고, 별도 clone의 후보 커밋을 체크아웃. 원본 등록 커밋/검사 기준 커밋도 fetch하여 로컬 Git 객체에 확보한다. 예:

```bash
python -m pip install playwright
python -m playwright install chromium
# <candidate SHA>로 체크아웃된 저장소 루트에서,
# <trusted-dir>은 main에서 가져온 두 파일이 있는 별도 폴더
python <trusted-dir>/verify_design_lock.py \
  --repo . \
  --candidate phase1/qa/bag-stable-prototype/execution.html \
  --base f5e24663dd4360e0239181aa47abb12aa1f1073a \
  --head <candidate SHA> \
  --out bag-design-gate-result.json
```

- exit 0=자동 검증 PASS(승인 아님), 1=FAIL, 2=NOT_TESTED/검증 불완전. 브라우저 및 Git 객체가 없으면 PASS로 간주하지 않는다. --assets-only는 부분 검증, --cache는 커밋/경로별 원본 이미지의 로컬 캐시. 스크린샷/실측 JSON 저장. 현재는 수동 실행 게이트이며 GitHub branch protection/필수 CI 체크는 설정하지 않았다.
- 제공 검사기는 자동 구조/가시성·원본 해시 검사 1차 버전이다. 완전한 화면 픽셀 회귀, 모든 fixture/필터 선택·정렬·상태 전이, 가방 이외 화면, 실제 모바일/저장·전투 회귀는 별도 테스트. 승인 기준 이미지 확보 및 별도 독립 QA 없이는 최종 PASS/VERIFIED 금지.

## 4. 현재 검증 기록과 승인 게이트
[evidence-2bfca90.json](evidence-2bfca90.json): 65개 실제 원본 바이트 SHA-256 일치, 후보 f5e2466→2bfca90 변경 7개 모두 범위 내. 실제 브라우저 1363×936(가방 최대폭 430) 필터 두 줄, 상세 80px 가시/225px 필요, 6개 조작 버튼 실제 hit-test FAIL, 이미지 로드 실패 0. 별도 작성한 검사기의 Python 문법·asset tampering 및 변경 범위 단위 검증 PASS. 이 환경의 로컬 Chromium 바이너리가 설치 경로에 없어 7개 viewport 자동 재실행 NOT_TESTED(exit 2). 이를 desk 브라우저 독립 확인과 구분한다.
1. G0: 잠금 원본 및 범위 확인, UI 수정/재해석 중단. 이 계약과 검사 파일 변경 시 사용자 승인 필요.
2. G1: 가방 격리 후보 최소 수정, 검사 결과·동일 fixture 승인 기준 대비 전후 캡처·상중하 조작 영상·체크리스트·정확한 후보 SHA 제출. 모든 필수 검사 PASS와 독립 QA 후 사용자 명시 승인. 기존 2bfca90은 FAIL.
3. G2: 가방 디자인/HTML/CSS 승인본을 기준으로 후속 패널 순차 작업, 별도 잠금 및 승인. 타 메뉴 선행 금지.
4. G3: 사용자 승인 시 기존 실제 게임 로직 연결 후보로 진행, 독립 기능/디자인/저장 회귀. 다른 게임 기능 변경 금지.
5. G4: 사용자 별도 운영 배포 승인 후에만 배포. 현재 통합·배포 금지. 자동 검사 통과가 승인이나 릴리스 의미하지 않음.

## 5. 2026-12-29 사용자 승인 — 전 메뉴 개편 D05 가방 시안 (D04 공통 틀 참고)
- Tomi 명시 승인: **"응 가방 오케이"**. 승인 대상은 바로 앞 제시한 가방 디자인 목업 및 그 가방에 나타난 공통 모달의 시각 규격. `BAG_DESIGN_CONCEPT_APPROVED`, `IMPLEMENTATION_NOT_STARTED`, `RUNTIME_METRICS_PENDING`. 이 기록은 기존 G1 안정화 검증/원본 65개 lock, r135 승인 기준, 원본 게임 기능, 통합/배포 및 다른 화면의 승인 상태를 변경하지 않는다.
- 고정 시안 소스: `717eb5dd64ce34b46a7c96dcfbdc805f3681f81d`의 [가방 화면](https://raw.githack.com/Tomi-Peter/sword-rune/717eb5dd64ce34b46a7c96dcfbdc805f3681f81d/docs/development-plan/references/ui-redesign-v1/preview.html#bag), [모바일 비교](https://raw.githack.com/Tomi-Peter/sword-rune/717eb5dd64ce34b46a7c96dcfbdc805f3681f81d/docs/development-plan/references/ui-redesign-v1/review.html), [검증 범위](https://github.com/Tomi-Peter/sword-rune/blob/71ea72cb92c3742d607849c533d8c4dbc8bd8b9a/docs/development-plan/references/ui-redesign-v1/README.md).
- 해당 SHA의 `common-ui.css` Git blob `70826817e796b76758f9efae8130efa516ec8333`, `preview.html` blob `9f7b290c9e6e6a25edfb1aa4172d79b37ee719b9`, `preview.js` blob `5bb491c979267c903bda165018c62892256afe6c`, `asset-references.json` blob `7ce573b51afaf1601dd8bbe982e1b666129f9b4b`. 이 값은 Git blob ID이지 에셋 SHA-256이 아니다. 시안의 해당 화면을 그대로 비교 기준으로 보존한다.
- 승인한 시각 방향: B안 네이비/골드/양피지, 8px 모달 프레임, 44px 헤더, 16px 제목/12px 본문 기본 토큰, 최소 44px 터치 목표, 가방 기준 모달 위치, 선택 금색 라벨+밑줄, 내용 독립 스크롤/하단 기능 CTA 고정. 가방 자체 5열·필터/정렬 한 줄·중복 장착 슬롯 없음 유지. 개별 아이템명은 시안의 10.5px/10px 반응형 규칙으로 별도 역할이며 실제 가독성 검증 필요. 공통 CSS를 전 화면 런타임에 무조건 덮어쓰지 않는다.
- 증거: 기존 목업 브라우저 구조 검사 9×14=126/126, 가방 9/9; 360×674 헤더 44, 모달 top95/bottom602/width344, 내부 clientH382/scrollH466. 실기기·동일 상태 r135 픽셀 대조·실제 게임 기능·전체 터치 및 세이브 미검증. 기존 r135 승인 치수와 새 제안 충돌 시 사용자 결정 전 기존 규격 보존; 런타임 숫자/에셋 요구 확정은 실제 실측·기존 lock 대조 후 별도 기록한다.
- **범위 제외:** 새 캐릭터/도전 아이콘과 모험→도전 IA, 필드/전투 HUD의 이름/HP/화폐 배치, 타 메뉴 디자인, 모든 예시 수치·게임 데이터·신규 에셋, 기존 65개 lock 및 golden/성능 예산 수정. 이번 승인만으로 다른 화면 구현을 시작하거나 운영/공개 QA 반영·병합하지 않는다.
- 다음 단계: ChatGPT가 D02 필드 HUD / D03 전투 HUD의 시안을 제시하고 Tomi가 별도 승인한다. 전체 승인 및 기존 게이트에 따른 구현 범위 명시 전 Muse는 구현 보류.

## 6. 2026-12-29 사용자 승인 — D02 필드·D03 전투 HUD 시안
- Tomi 명시 승인: **“오케이”** (직전 필드 및 전투 HUD 2화면 시안 확인 요청에 대한 답변). `FIELD_BATTLE_HUD_CONCEPT_APPROVED` / `IMPLEMENTATION_NOT_STARTED`. 고정 시안 SHA `717eb5dd64ce34b46a7c96dcfbdc805f3681f81d`: [필드](https://raw.githack.com/Tomi-Peter/sword-rune/717eb5dd64ce34b46a7c96dcfbdc805f3681f81d/docs/development-plan/references/ui-redesign-v1/preview.html#field), [전투](https://raw.githack.com/Tomi-Peter/sword-rune/717eb5dd64ce34b46a7c96dcfbdc805f3681f81d/docs/development-plan/references/ui-redesign-v1/preview.html#battle). CSS/JS/manifest 원본은 §5의 동일 blob.
- 시각 방향만 고정: 프로필 9-slice, 이름/직업 11px 기본 시안, 이름·전투력 및 HP/MP 안쪽 여백, 프로필과 재화 분리, 다음 차례 패널 상단 배치, 적 이름/HP를 몸통 위로 분리, 원형 액션과 일관된 간격 및 가독성, 하단 활성 라벨+밑줄. 기존 6탭의 구성/새 아이콘 및 도전 IA는 별도 승인 대기. 예시 전투 수치·지역·적·직업·배경 이미지 배치를 실제 게임 데이터로 덮어쓰지 않는다.
- 이전 동일 SHA 정적 목업 구조 검사 필드 9/9, 전투 9/9; 위 지정 rect/이미지/overflow 검사 결과만 인정한다. 실제 장직업명·실제 nameplate 에셋 비율·폰트/MP 대비·FPS/자동사냥·동적 이름표와 HP·공격순서·일반/정예/보스 전환·터치·실기기·성능·세이브 검증 NOT_TESTED. 기존 H01~H07, DEF-03/04/06, N-02~05/11/16, r135/r138 기준 및 기존 검사기는 유지한다.
- 런타임 수치/에셋 매핑은 실제 기준 대조, 별도 승인 필요 시 요청. 모달 및 가방 시각 승인과 마찬가지로 구현/통합/공개 QA/운영 배포/golden/성능 예산 승인이 아니다. 다음 D06 캐릭터 능력치·직업/전직, D07 스킬트리 시안 확인. Muse 전면 구현은 보류.
