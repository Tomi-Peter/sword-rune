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

## 7. Stage 4 화면 게이트 — `design-lock.stage4.json` (`"mode": "screens"`, 2026-12-31)

사용자 지시 「Stage 4 최종 회귀 수정 및 디자인 QA 게이트 보완」과 후속 「검증기 자체 신뢰성(변이 시험)」 지시에 따른 **기존 `verify_design_lock.py`의 일반화**다. 새 검사기·새 문서를 만들지 않으며, 기존 가방 G1 경로(`design-lock.json`, 기본 `--lock`, `--candidate <HTML>`)는 무변경(동일 입력에서 기존 스크립트와 출력 JSON 바이트 동일 확인).

- **승인 기준**: `468b2222d69953c22df6fbd8d3ad9e19941a87f3`의 `docs/development-plan/references/ui-redesign-v1/` (`preview.html`·`preview.js`·`common-ui.css`·`assets-01~06.js`·`promotion-art` 8종). `design-lock.stage4.json`의 `baseline.files`(사용 파일 SHA-256·bytes)으로 468b2222 원문 바이트를 먼저 확인한 뒤, **그 목업과 실제 게임을 같은 브라우저·같은 뷰포트에서 렌더해 실측 대조**한다. 수치 golden을 손으로 적지 않는다.
- **범위**: `character`(캐릭터)·`jobs`(직업·전직)·`skills`(스킬) × `320×568·360×674·390×844·844×390`. **지도(map)는 제외**(`excluded`).
- **판정 항목(전부 PASS여야 PASS)**
  1. **의미 구조** — 태그+디자인 클래스 트리. 상태 클래스(`selected`·`locked`·`blue`·`green` 등)·유틸 클래스(`sr-*`, `rail-split`)·aria/data 속성·텍스트는 제외하고, 잠금에 선언한 실제 데이터 변형(`data_variants`: 빈 장비 슬롯, 선행 표시 유무)만 같은 역할로 접는다. 내부 DOM 구현 차이만으로 FAIL하지 않는다.
  2. **요소 크기·위치** — 승인 목업에서 같은 실행 중 실측한 앵커 박스와 대조. 위치 ±2px, 크기 ±2px 또는 승인값의 ±1.5% 중 큰 값. **구현에 맞춰 완화하지 않으며 변경은 별도 승인 대상**이다.
  3. **스크롤 유·무와 영역** — 승인 실측과 동일해야 한다: Character 4개 뷰포트 모두 무스크롤, Jobs `360×674·390×844` 무스크롤·`844×390` `.jobs-content` 내부 스크롤, Skills `.tree-body` 내부 스크롤. 실제 wheel 입력과 고정 헤더·푸터·모달 위치 불변을 확인한다.
  4. **고정 헤더·푸터와 터치 영역** — 모달 내 보이는 인터랙션 ≥44 CSS px·히트테스트, 헤더(아이콘·제목·닫기·SP 교환 표시)·푸터 버튼 라벨·위치.
  5. **Computed style** — 승인 목업과 같은 브라우저·뷰포트에서 `color`·`backgroundColor`·`border*Color`×4·`border*Width`×4·`border*Radius`×4·`fontSize`·`fontWeight`·`lineHeight`·`letterSpacing`·`fontFamily`를 53개 역할에서 대조한다. px는 0.26px 반올림만 허용, `fontWeight`·색·테두리는 정확 일치, `fontFamily`는 첫 패밀리 토큰 정규화(`Pretendard Variable`≡`Pretendard`). 색·폰트·테두리 변경은 FAIL.
  6. **실제 렌더 에셋 사용** — 화면에 렌더된 모든 `<img>`와 CSS `background-image`를 요소 경로별로 승인 목업의 같은 요소와 대조: SHA-256 동일, `background-position/size` 동일, 로드 완료, 누락·교체·깨짐 없음. 스킬 화면은 추가로 **30개 노드의 `skill_id`별 아틀라스 위치/아이콘 바이트**를 대조하며 불일치 시 해당 `skill_id`를 명시해 FAIL한다.
  7. **에셋 해시** — 승인 전직 아트 8종 + 스킬 아틀라스(bytes/SHA-256)를 후보 런타임 바이트와 대조.
  8. **데이터 vs 디자인 분리** — 실제 게임 데이터(수치·이름·레벨·골드·스탯·선택 스킬) 차이는 `data_diffs`로 별도 기록하며 FAIL 사유가 아니다.
- **명시 규칙**: 승인 예외는 `character-xp-mini-bar`(`.power-card` 내부 경험치 미니 바 — 내부·형제 비겹침·`.bar`/`.fill`/경험치 라벨 검증) 하나뿐이다. Jobs의 특화(`.spec-card`·`.specList`·`[data-spec-pick]`·문구 '특화')와 자동빌드 중복 버튼(`.auto-build`·`#presetEntry`)은 금지(스킬 탭 `[추천 스킬 빌드]`로 통합), Character의 `.growth-section`·`.exp-row`는 금지.
- **320×568 Jobs Option 2(사용자 승인 예외)** — 2026-12-31 사용자 결정으로 320×568 직업 화면만 카드를 줄여 무스크롤로 맞췄다(승인 468b2222는 이 뷰포트에서 `.jobs-content` 내부 스크롤 293/193). 전역 허용오차를 완화하지 않고 `design-lock.stage4.json`의 `approved_viewport_overrides`에 `(screen=jobs, viewport=320×568)` 한 쌍만 명시한다: 스크롤 기대값 `[]`, Option 2로 달라진 레이아웃 앵커 8개만 기하 제외, 대신 `approved_override_fit_valid`(무스크롤·컨테이너 내부 fit·푸터 비겹침 ±2px) 검사를 수행한다. 카드 축소에 수반된 카드 내부 소형 타이포 7개 역할(`.stage-label`·`.job-stage .tag`·`.job-stage strong`·`.stage-condition`·`.stage-cost`·`.job-power`·`.job-funds`)의 `fontSize`/`lineHeight` 차이 13건만 같은 예외에 나열해 `override_style_diffs_exempted`로 따로 기록한다(색·테두리·fontFamily·fontWeight와 다른 요소·다른 뷰포트는 그대로 엄격 비교). 다른 뷰포트·전역 tolerance는 그대로다.
- **실행**

```bash
# 승인 원본 468b2222 자체 (자기검증 → PASS)
python3 docs/development-plan/qa/design-lock/verify_design_lock.py \
  --lock docs/development-plan/qa/design-lock/design-lock.stage4.json \
  --repo . --candidate baseline --out proof1-baseline.json
# 게임 빌드 고정 패키지 URL (또는 로컬 dist 디렉터리)
python3 docs/development-plan/qa/design-lock/verify_design_lock.py \
  --lock docs/development-plan/qa/design-lock/design-lock.stage4.json --repo . \
  --candidate https://raw.githack.com/Tomi-Peter/sword-rune/<pkg_sha>/phase1/qa/stage4-<src8>/index.html \
  --out proof3-final.json
```

  `--repo`는 `git show 468b2222:<path>`로 승인 원본을 읽는다(작업 트리 무관). `--baseline-dir <468b2222 추출 폴더>`로 로컬 사본을 줄 수 있으며, 파일 SHA-256이 lock과 다르면 `NOT_TESTED`다.
- **종료코드**: `0`=PASS(자동 검증 통과이며 승인 아님), `1`=FAIL(승인 기준 불일치), `2`=NOT_TESTED(브라우저·승인 원본·fixture·렌더/타임아웃 등 미실행). **FAIL과 NOT_TESTED 모두 승인 불가**이며 워크플로는 둘 다 `exit 1`로 차단한다.
- **GitHub Actions(초안 준비 완료, 커밋은 권한 대기)**: `.github/workflows/sword-rune-design-lock.yml` 초안을 작성했다. `pull_request`(`develop`, `feature/ui-stage*`, `integration/*`)에서 `main`의 신뢰된 검사기·lock(워크플로 상수 SHA-256 고정)을 별도 폴더로 꺼내 실행하고 `phase1`을 빌드해 `phase1/dist`를 검사하며, `workflow_dispatch`의 `candidate_url`로 고정 패키지 URL을 직접 검사한다. FAIL·NOT_TESTED 모두 `exit 1` 차단. 이 브랜치 푸시는 GitHub 연결 App에 `workflows` 권한이 없어 거부(`refusing to allow a GitHub App to create or update workflow ... without workflows permission`, Contents API 403)됐으므로 파일은 핸드오프 산출물로 전달하고 권한 부여 후 추가한다. **ruleset 필수 체크 등록은 검증기 정상 작동 확인 및 승인 이후**이며 아직 등록하지 않았다.
- **검증기 신뢰성 — 3종 증명 + 변이 시험(2026-12-31)**

| 대상 | 결과 | 근거 |
|---|---|---|
| 승인 원본 `468b2222` (candidate=baseline) | **PASS (exit 0)** | 12/12 viewport·screen, 에셋 PASS |
| 기존 불일치 빌드 `c7b534e2` (raw.githack `ce5bcd04`) | **FAIL (exit 1)** | `section.growth-section`·`div.exp-row`·`div.card.spec-card`·`button.btn.auto-build` 추가, Character body 스크롤 추가, Jobs `360×674·390×844` 스크롤 추가, 카드 축소, 스킬 노드 19/30 아이콘 불일치 등 |
| 변이 시험 9종(+보너스 1종), 격리 사본에 단일 결함 주입 | **10/10 FAIL (exit 1)** | ①`.full-hero` 크기·위치 ②`.doll-slot` 크기 ③Character body 스크롤 추가 ④`heavy` 스킬 아틀라스 위치 교체 ⑤버튼 색·폰트·테두리 ⑥푸터 버튼 위치 ⑦`.spec-card` 복원 ⑧`.auto-build` 중복 ⑨전직 아트 교체 ⑩아트 삭제(404) |
| **최종 PR #40 R5 `2bc4d678` / `c73502a9` (패키지 `stage4-2bc4d678`)** | **PASS (exit 0)** | 12/12 viewport·screen, 21~22개 체크 전부 PASS, 에셋 PASS, 스킬 노드 30/30 매핑 일치. 320×568 Jobs만 승인 예외(Option 2 fit) 적용 |

  변이 결과 상세는 [evidence-stage4-20261231.json](./evidence-stage4-20261231.json)의 `mutation_tests`(결함별 `verifier_exit_code`·`verdict`·실패 사유 원문)에 있다. 변이 시험은 실제 저장소·승인 원본을 건드리지 않고 승인 원본의 임시 사본에만 주입했다.

### 회귀 사고 기록 (구현 잔여물 + 독립 QA 오판)

이번 Stage 4에서 승인 디자인 대비 회귀가 여러 라운드에 걸쳐 v=1~R5처럼 반복됐고, 일부는 **ChatGPT 독립 QA가 이전 라운드를 승인한 뒤에야** 발견됐다. 같은 실수를 반복하지 않기 위한 기록이다.

- **구현 측 잔여물(검증기·실측에서 적발)**: ① 캐릭터에 승인에 없는 `.growth-section`(성장·자동사냥 4행)·`.exp-row` 추가와 본문 스크롤 → 무스크롤 승인 구조 훼손 ② 직업에 삭제 결정된 `.spec-card`(특화)·`.auto-build` 중복 버튼 잔존과 360×674·390×844 스크롤 추가 ③ `.paperdoll`/`.full-hero` 축소(-25% 수준) ④ 경험치 표기를 `현재/최대`(`120/120`)로 표시(승인 468b2222는 `체력`·`마나` 단일 수치) ⑤ 320×568 직업 화면의 숨은 스크롤·잘림 ⑥ `.tree-body` 좌우 rail 4px 패딩 누락(스킬 캔버스·노드 x 2.7~6.6px 이동) ⑦ 스킬 노드 아이콘 매핑 19/30 불일치 ⑧ `.job-stage` 버튼 텍스트 색 `rgb(0,0,0)`(승인 ink `rgb(52,41,28)`) ⑨ 버튼 `font:inherit` 누락에 따른 타이포 상속 불일치(close/doll-slot/job-choice lineHeight, job-stage fontSize·fontWeight 등).
- **ChatGPT 독립 QA 측 오판**: `d7dd9f38`/`61d82b24` 등 이전 Stage 4 빌드를 `체력/마나` 단일값 표기, 320×568 숨은 스크롤 잘림, 스킬 아이콘 매핑·4px rail 불일치를 잡지 못한 채 승인했고, 그 결과 구현 라운드가 반복됐다. 구조(섹션 유무)뿐 아니라 **값 표기 형식·스크롤 실동작·개별 노드 에셋 매핑·computed style**까지 실측 비교하지 않으면 승인하면 안 된다는 근거다. 이후로는 이 문서 7절의 자동 게이트(구조·기하·스크롤·고정UI·터치·computed style·렌더 에셋 사용·노드별 매핑·에셋 해시) PASS + 독립 QA + 사용자 승인 3박자가 모두 있어야 Stage 승인으로 본다.
- **게이트 측 결함(자체 발견·수정)**: computed style 속성명을 camelCase로 읽어 다중 단어 속성이 빈 값으로 비교되던 버그(변이 5번 미탐지로 적발), `.modal`/`.nav` 앵커가 모달 내부에서만 조회돼 누락되던 버그(모달·내비 기하 비교 복원), `tree_canvas` y가 초기 스크롤 위치에 종속되던 문제(`relscroll:` 상대좌표로 수정), 데이터 상태(빈 장비 슬롯 내용)로 달라지는 내부 색 제외.


### 7-1. 독립 소스 감사 반영 — `querySelectorAll()` 요소별 computed style 비교 (2026-12-31, 이 절은 기존 기록을 바꾸지 않고 덧붙인다)

독립 소스 감사에서 ① computed style이 `querySelector()`(역할별 첫 1개 요소)만 표본으로 잡아 비-첫 요소의 변조를 놓친다는 지적, ② 2·3번째 버튼/카드 변이시험 누락, ③ 320×568 Jobs Option 2 승인 근거(원문) 미기록 지적을 받아 반영했다. 위 본문·표의 이전 기록(검사기 `2c6e8629…`, lock `a3dd873e…` 기준)은 그대로 보존한다.

- **검사기 변경**(`verify_design_lock.py`): computed style 스냅샷을 역할마다 `modal.querySelectorAll(selector)`의 **모든 요소**(DOM 순서 인덱스 `i`)에 대해 캡처(`styles[role] = {selector, count, elements:[{prop: value}, …]}`)하고, `_screens_style_diff`가 (1) **요소 개수** 불일치 → `{role, selector, index:"(count)", prop:"(element_count)", baseline: 승인 개수, candidate: 후보 개수}`, (2) **각 인덱스 i의 모든 속성** 불일치 → `{role, selector, index:i, prop, baseline, candidate}`를 기록한다. 실패 메시지 형식: `computed style <role>[<index>] (<selector>) <prop>: approved=<승인값> candidate=<후보값>`. 픽셀 0.26px 반올림·`fontFamily` 첫 토큰 정규화·그 외 정확 일치, 전역 tolerance(±2px/±1.5%), 320×568 Jobs Option 2의 1쌍(역할 7개·`fontSize`/`lineHeight`만) 예외는 **그대로**다(예외도 이제 요소 인덱스별로 적용되어 320×568 jobs의 `override_style_diffs_exempted`가 13건→29건으로 늘었고 그대로 PASS).
- **고정 해시(갱신)**: `verify_design_lock.py` sha256 `2e68d7934d09bf64c2b1e8f27bccb7ba51686ce37b5e24c22cfb7c43d04458a2`, `design-lock.stage4.json` sha256 `24b2154c28f87099b19ac1eb95a5f6d41de0acbe5fd82ced30951d9622543b8e` (가방 G1 `design-lock.json` `5f9daf51…` 변경 없음). 로컬 핸드오프 산출물 `/workspace/work/dl-gate/sword-rune-design-lock.yml`의 `VERIFY_SHA256`·`LOCK_STAGE4_SHA256`을 위 값으로 갱신했다(워크플로 파일은 이전과 같이 `workflows` 권한이 없어 커밋·푸시하지 않는다).

| 대상 (새 `querySelectorAll()` 검사기) | 결과 | 근거 |
|---|---|---|
| 승인 원본 `468b2222` 자체검증 | **PASS (exit 0)** | 12/12 viewport·screen, 에셋 PASS |
| 비-첫 요소 변이시험 7종(2번째 `.job-choice[1]` color/font/border, 3번째 `.job-stage[2]` color/font/border + 보너스 2번째 푸터 `.foot .btn[1]` color), 승인 원본 임시 사본에만 단일 변조 | **7/7 FAIL (exit 1)** | 모두 `computed_styles_match_baseline`만 실패, selector·index·property·approved·candidate 원문 기록 |
| **PR #40 R5 `2bc4d678` / `c73502a9`** (패키지 `stage4-2bc4d678`) | **FAIL (exit 1)** — 8/12 PASS | skills 4개 뷰포트 전부 `computed_styles_match_baseline` 실패 (아래 R5 차이 참조). 검사기를 완화해 숨기지 않았다 |

- **R5에서 새로 드러난 실제 요소별 차이(은폐 없음)**: selector `.node:not(.selected) .nodebox` (role `.nodebox`), 승인·후보 모두 29개 요소 중 **인덱스 2,3,4,5,6,10~28의 24개**가 불일치(인덱스 0,1,7,8,9는 일치). `backgroundColor` 승인 `rgb(41, 60, 92)`(#293c5c) → 후보 `rgb(29, 43, 69)`(#1d2b45); `border{Top,Right,Bottom,Left}Color` 승인 `rgb(128, 148, 177)`(#8094b1) → 후보 `rgb(93, 111, 138)`(#5d6f8a), 각성(awaken) 노드 인덱스 24~28은 승인 금색 `rgb(223, 185, 87)`(#dfb957) → 후보 회색 `rgb(93, 111, 138)`. skills 각 뷰포트당 style diff 120건(24요소×5속성).
  - **원인**: R5 게임 CSS `assets/index-CIYzeOYh.css`의 `.sr-ui .skill-modal .node.locked .nodebox{border-color:#5d6f8a;background:#1d2b45}`(및 `.node.locked .nodeart{filter:grayscale(1);opacity:.5}`). 승인 목업 `468b2222`의 `common-ui.css`에는 `.node.locked .nodebox` 규칙이 없고(목업의 잠금 표시는 점선 edge `.tree-body .edge.locked-edge`뿐, 목업 노드 30개에 `locked` 클래스 없음) 모든 비선택 노드가 `#293c5c`/`#8094b1`(각성은 `#dfb957`)이다. R5에서는 30개 중 24개가 `locked`(잠긴 스킬) 상태다.
  - **이전 검사기가 놓친 이유**: `querySelector()`가 `.node:not(.selected) .nodebox`의 첫 요소(인덱스 0)만 샘플링했고 R5의 인덱스 0은 해금된 `heavy` 노드라 일치했다 → 잠긴 24개 노드의 어두운 색 차이가 표본 밖이었다.
  - **판단 보류**: 이 차이는 게임의 locked 상태 스타일이 승인 목업에 없는 상태 정의 차이다. 잠긴 노드 어둡게 표시를 승인 상태 예외로 인정할지, 게임 CSS를 승인 목업에 맞출지는 사용자·디자인 판단 사안이며, 검사기에는 어떤 예외도 추가하지 않았다.

| 변이(승인 원본 468b2222 임시 사본 단일 변조) | exit / verdict | 검출된 요소·속성 (approved → mutated) |
|---|---|---|
| q1 2번째 버튼 `.job-choice[1]` `color:#ff0000` | 1 / FAIL | `.job-choice[1]` `color` `rgb(52, 41, 28)` → `rgb(255, 0, 0)` (4개 jobs 뷰포트) |
| q2 2번째 버튼 `.job-choice[1]` `font-size:16px` | 1 / FAIL | `.job-choice[1]` `fontSize` `11px` → `16px`, `lineHeight` `15.4px` → `22.4px` |
| q3 2번째 버튼 `.job-choice[1]` `border:2px solid #00ff00` | 1 / FAIL | `.job-choice[1]` `border*Color` `rgb(52, 41, 28)` → `rgb(0, 255, 0)`, `border*Width` `0px` → `2px` |
| q4 3번째 카드 `.job-stage[2]` `color:#0000ff` | 1 / FAIL | `.job-stage[2]` `color` `rgb(52, 41, 28)` → `rgb(0, 0, 255)` (상속 `.job-stage strong[2]` 포함) |
| q5 3번째 카드 `.job-stage[2]` `font-size:16px` | 1 / FAIL | `.job-stage[2]` `fontSize` `12px` → `16px`, `lineHeight` `16.8px` → `22.4px` |
| q6 3번째 카드 `.job-stage[2]` `border:2px solid #ff00ff` | 1 / FAIL | `.job-stage[2]` `border*Color` `rgb(203, 181, 138)` → `rgb(255, 0, 255)`, `border*Width` `1px` → `2px` |
| q7(보너스) 2번째 푸터 버튼 `.foot .btn[1]` `color:#ff0000` | 1 / FAIL | `.foot .btn[1]` `color` `rgb(91, 66, 28)` → `rgb(255, 0, 0)` (jobs·skills 8쌍) |

  변이 7종의 상세(selector·index·property·approved·mutated·실패 사유 원문·결과 JSON 경로)는 [evidence-stage4-20261231.json](./evidence-stage4-20261231.json)의 `qsa_element_level_audit_20261231.proofs.3_nonfirst_element_mutation_tests`에, R5의 24개 인덱스 전수 diff는 같은 섹션의 `2_r5_2bc4d678_c73502a9_under_queryselectorall`에 있다.

- **320×568 Jobs Option 2 사용자 승인 원문 근거(정직 기록)**: `memory/history/2026-12-31.md` 5642–5650행(원본 jsonl seq 31992/31995/31997), Asia/Seoul 기준
  - `[2026-12-31 15:29:32 user_text]` `"아니 하단에 짤리잖아 스크롤은 없는데"`
  - `[2026-12-31 15:29:36 assistant_text]` 두 선택지 제시: `1. 얇은 스크롤바가 항상 보이게 표시 (카드 크기·승인 원본 유지)` / `2. 320×568에서도 단계별 성장이 안 잘리게 카드·간격을 줄여 한 화면에 수납` (원문: "아래 두 가지 중 원하시는 쪽으로 바로 손보겠습니다! 1. **얇은 스크롤바가 항상 보이게** 표시 (카드 크기·승인 원본 유지) 2. **`320×568`에서도 `단계별 성장`이 안 잘리게** 카드·간격을 줄여 한 화면에 수납")
  - `[2026-12-31 15:29:43 user_text]` `"2"` — 사용자가 선택지 2를 직접 선택해 승인했다.
  - **정직한 한계**: 사용자는 "320×568에서도 단계별 성장이 안 잘리게 카드·간격을 줄여 한 화면에 수납"이라는 옵션 2 문장만 선택해 승인했고, 개별 글자 크기(9px·8.5px·10px 등)나 정확한 px 변화량을 따로 열거해 승인하지 않았다. 이 예외에 기록한 7개 타이포 역할(`.stage-label`·`.job-stage .tag`·`.job-stage strong`·`.stage-condition`·`.stage-cost`·`.job-power`·`.job-funds`)의 `fontSize`/`lineHeight` 차이는 옵션 2를 구현하기 위한 구현 측 선택이지, 사용자가 수치를 지정한 승인이 아니다. 같은 원문·한계를 `design-lock.stage4.json`의 `approved_viewport_overrides[0].approval_provenance`와 `evidence-stage4-20261231.json`에도 기록했다.


### 7-2. 증분 승인 c89592b9 반영 — 전역 하단 XP 바 · 캐릭터 전투력 행 · 패시브 원형 클리핑 (2026-12-31, 기존 기록 보존·덧붙임)

위 §7·§7-1의 이전 기록(검증기 `2e68d793…`, lock `24b2154c…`, 468b2222 단일 기준)은 그대로 보존한다. 이 절은 2026-12-31 17:21(KST) 승인 기록으로 추가된 **증분 승인**을 게이트에 반영한 결과만 덧붙인다.

- **승인 원본(고정 SHA)**
  - 기존 전체 승인: `468b2222d69953c22df6fbd8d3ad9e19941a87f3` — 그대로 보존.
  - 증분 승인 목업: `c89592b9e35ae0870a81cfff714bcb7f4d304d25` — `docs/development-plan/references/ui-redesign-v1/preview-character-xp-final.html`, Git blob `c43fcff67544b9c4f6a34a98dea6c0243ba1041b`, sha256 `7e959f24b5694e9a9cc52fb2bddbbb560a6b1378ec51a9e82432be51a098c63b`, 11,105 bytes. 공용 `common-ui.css`·`preview.js`·`assets-01~06.js`·`promotion-art`는 468b2222와 바이트 동일함을 `git diff --stat 468b2222 c89592b9`로 확인했다(추가 파일 4개뿐).
  - 승인 기록: `344555ffa404439aec937173d7b49d9a30e1808b` [README.md](https://github.com/Tomi-Peter/sword-rune/blob/344555ffa404439aec937173d7b49d9a30e1808b/docs/development-plan/references/ui-redesign-v1/README.md) — “시안 최종 컨펌. 깃헙에 올리고 업데이트 된 시안을 참고하도록 프롬프트줘”. 상태 `DESIGN_APPROVED / IMPLEMENTATION_AND_INDEPENDENT_QA_PENDING / STAGE_4_HOLD / NO_MERGE_NO_DEPLOY`.
  - 실행 URL: `https://raw.githack.com/Tomi-Peter/sword-rune/c89592b9e35ae0870a81cfff714bcb7f4d304d25/docs/development-plan/references/ui-redesign-v1/preview-character-xp-final.html#character`
- **승인 변경 범위(원문 요지, `design-lock.stage4.json`의 `incremental_approval.approval_text_quotes`에 원문 보존)**
  1. 전역 하단 XP 바: 타이틀 제외 공통 하단 nav **바로 아래** 단일 바, 높이 **12 CSS px**, nav 좌우 **6px 안쪽**, 중앙 `EXP 현재 / 필요 (정수%)`, `fill = clamp(cur/req,0,1) × 고정 트랙 너비`, nav 높이 **58px**, 기존 nav·하단 기준 앵커만 **14px** 위로 이동. 만렙/0 분모 방어는 구현 요구(게이트는 현재 세이브 상태만 검증, 만렙 상태 NOT_TESTED).
  2. 캐릭터: `가방 열기` 중복 버튼·빈 footer 제거, XP는 전역 bar에만(캐릭터 창 경험치 재추가 금지). 전투력 행 = 좌측 `Lv.N` 레벨 배지 + 우측 `전투력 N` 한 그룹, 명칭·수치 기준선 정렬. 6능력치 한 줄씩(치명타 포함), 4뷰포트 무스크롤.
  3. 스킬: 승인된 **패시브 내부 그림만** `.node.passive .nodeart` 원형 클리핑(`border-radius:50%;clip-path:circle(50% at 50% 50%)`). 액티브/각성 아이콘에 일괄 적용 금지. 노드 30·간선 37·아틀라스 ID/해시 보존.
  4. `.node.locked .nodebox`: 344555ff 승인 README에 이 상태 스타일을 승인 예외로 인정하는 문구가 **없다**. 사용자 결정(**②번, 예외 없음**)에 따라 예외를 추가하지 않았고, 468b2222의 비선택 노드 색(`#293c5c` bg, `#8094b1` border, 각성 `#dfb957`)을 그대로 요구한다. R5의 24개 locked 노드 어두운 색은 그대로 `FAIL`이다(검증기·lock에 어떤 예외도 넣지 않음).
- **`design-lock.stage4.json` 변경(`version: stage4-2`, sha256 `21c5ef93d0dcae02bee2842e1afb5c4232edf9d2ccd8f8b0222bffb9be73a124`)**
  - `baseline.entry = preview-character-xp-final.html`, `baseline.files["preview-character-xp-final.html"]`에 `ref: c89592b9…`·blob·sha256·bytes 추가(파일별 ref 오버라이드; 공용 파일은 468b2222 바이트 그대로). `baseline.prior_full_approval_entry = preview.html` 보존.
  - `incremental_approval`(두 SHA·승인 기록 링크·원문 인용·이전 lock/검증기 해시)과 `incremental_contract`(12px/6px/58px/`^EXP <cur> / <max> (<pct>%)$`/타이틀 숨김/캐릭터 XP 0·footer 0·`전투력`·`^Lv\.\d+$`/기준선 ±1.5px/치명타 무줄바꿈/패시브만 원형 클리핑/노드 30) 추가.
  - `approved_exceptions`의 `character-xp-mini-bar` **철회**(증분 승인이 “XP는 전역 bar에만” 명시) — 철회 사유와 이전 예외 원문은 `withdrawn_approvals`에 보존했고, `forbidden.character`에 `.foot`·`.power-xp`·`[role=progressbar]`·`[aria-label^="경험치"]`, `forbidden_text`에 `가방 열기`·`경험치`를 추가했다.
  - `data_variants`에 전투력 행 의미 역할 4개(`power-level-badge`·`power-label`·`power-value`·`power-pair`; `within_cls`·`text_regex`로 클래스명이 아니라 텍스트 역할로 접음), `ignored_class_patterns: ["^draft-"]`(목업 preview 전용 `draft-*` 클래스만 구조 비교에서 무시; 그 요소의 기하·스타일·역할은 의미 역할로 그대로 엄격 비교). 전 화면 `anchors`에 `global_xp_bar`(의미), 캐릭터에 `inc_level_badge`·`inc_power_pair`·`inc_power_label`·`inc_power_value`(의미) 추가, 없어진 선택자 역할(`.power-card > span`/`> strong`/`.power-xp`) 정리, 변경 내역은 `lock_change_history`에 append.
  - 전역 허용오차(`abs_px 2.0`·`rel_frac 0.015`·`scroll_eps 2`·`touch_min 44`)는 **그대로**이며 후보에 맞춘 완화·예외는 없다. 320×568 Jobs Option 2 승인 예외 1쌍도 그대로다.
- **`verify_design_lock.py` 변경(sha256 `130e92ee4efbb6750f767788abef1a9159ec68175f746d138dd5afd7577f7a9d`; G1 `design-lock.json` 경로 무변경, `design-lock.json` `5f9daf51…` 변경 없음)**
  - 승인 목업 baseline을 `baseline.entry`(증분 HTML)로 열고, 후보 목업 판별도 entry 기준(URL·디렉터리). 캐릭터 footer가 없는 승인 구조를 위해 `foot`가 null일 때 트리·footer 버튼·스크롤 고정 비교가 정상 동작하도록 수정.
  - **전역 하단 XP 바(문서 레벨, `.modal` 밖)**: 후보 클래스명을 가정하지 않고 “자신의 텍스트가 `EXP … (n%)`인 보이는 요소(최외곽)”로 탐지해 정확히 1개·형식·높이 12px·nav 바로 아래(겹침 0, 뷰포트 안)·nav 좌우 6px 안쪽·nav 높이 58px·승인 목업 실측 대비 기하(±2px)를 검사한다. 타이틀 화면은 게임 후보에 한해 `#titleStart` 클릭 전에 프로브해 XP 바 0개를 요구한다(승인 목업은 `#title`을 `#character`로 리다이렉트해 타이틀 상태가 없으므로 목업 자체검증에서는 `NOT_APPLICABLE`로 정직 기록).
  - **캐릭터**: 모달 내 XP 유사 요소(`role=progressbar`·`aria-label 경험치`·`EXP …`·`경험치` 텍스트·`.power-xp`/`.exp-row`) 0개, footer/버튼/`가방 열기` 0개, 무스크롤, `Lv.N` 배지 좌측 정렬(카드 content-left ±1.5px)·`전투력` 그룹 우측 정렬(content-right ±1.5px)·배지가 그룹보다 왼쪽, `전투력` 명칭 텍스트 고정, 명칭·수치 **텍스트 기준선** 정렬(같은 폰트로 캔버스 `fontBoundingBoxAscent`를 재 계산, 차이 ≤1.5px — 승인 목업 실측 차 0.5px), 통계 6개 각각 Range 줄 수 1줄·가로 넘침 0. 전투력 행의 크기·폰트·색·테두리는 승인 목업 실측 computed style을 요소별로 엄격 비교(`styles inc.*`).
  - **스킬**: 노드 30개의 kind 순서가 승인 목업과 동일해야 하고, 패시브 17개 `.nodeart`는 `border-radius:50%`(또는 원형 px·`clip-path: circle(...)`) 중 하나 이상, 액티브 8·각성 5(선택 노드 포함)는 원형 클리핑이 **없어야** 한다(`skills_passive_art_circular_clipped`, `skills_active_awaken_art_not_circularly_clipped`).
  - **이전 검증기 버그 수정**: `anchors`의 `one` 조회가 `modal` 내부에서만 찾아 `.modal`·`.nav`가 승인·후보 모두 `null`로 “조용히 통과”하던 결함(§7-1의 R5 기록에서도 `modal`/`nav`: null)을 문서 레벨 fallback으로 고쳐 실측 대조하게 했다. 이제 nav 14px 이동·모달 14px 이동·nav 높이 58px이 실제로 비교된다. `_screens_tree_diff`의 null 루트·빈 앵커 목록도 안전 처리.
  - **목업 하네스 잔재(정직 기록)**: 증분 목업은 `applyCharacterDraft()`에서 `layoutTree()`를 한 번 더 호출해 동일한 `.edge` span 37개가 DOM에 두 번 들어간다(원시 74개, 같은 좌표·스타일로 시각적 중복 없음). 승인 README의 “스킬 30노드/37간선 보존”과 468b2222의 37간선을 기준으로, 기하학적으로 동일한 중복 `.edge`만 1개로 접어 37간선으로 비교하고 원시 개수는 결과 JSON `edge_raw_count`(승인 74 / 후보)에 따로 기록한다.
  - **치명타 줄바꿈 탐지**: `getClientRects()`는 블록 박스 1개를 돌려줘 줄바꿈을 놓치므로 텍스트 `Range.getClientRects()`의 줄 수로 판정한다(n9 변이로 적발·수정).
- **검증기 신뢰성 — 증분 기준 3종 증명 + 변이 28종(2026-12-31, 최종 검증기 `130e92ee…`·lock `21c5ef93…` 기준)**

| 대상 | 결과 | 근거 |
|---|---|---|
| 승인 원본 `468b2222 + c89592b9` 자체검증 (`--candidate baseline`) | **PASS (exit 0)** | 12/12 viewport·screen, 캐릭터 35체크·잡/스킬 30체크 전부 PASS, 에셋 PASS, 타이틀 숨김 `NOT_APPLICABLE`(목업) 기록 |
| 이전 R5 빌드 `2bc4d678`(PR #40 `c73502a9` 패키지) | **FAIL (exit 1)** | 0/12 PASS, 144 failed — 캐릭터 footer(`가방 열기`) 잔존·모달 `.power-xp` 잔존·nav 14px 미이동(모달 y·fb 위치 14px 차)·전역 XP 바 0개·전투력 행 구조 불일치·패시브 원형 클리핑 없음·치명타 줄바꿈·`locked .nodebox` 24개 색 불일치(예외 없음) 등 |
| 이전 회귀 빌드 `c7b534e2` | **FAIL (exit 1)** | 0/12 PASS, 183 failed — `.growth-section`·`.exp-row`·`.spec-card`·`.auto-build` 추가, 스크롤 추가, 아이콘 매핑 불일치 등(§7 표의 기존 근거 유지) |
| 변이 28종(승인 원본 임시 사본에 단일 결함 주입) | **28/28 FAIL (exit 1)** | 아래 표 |

| 구분 | 변이 | exit/verdict | 검출 체크(320×568 기준, 일부 360×674) |
|---|---|---|---|
| 기존 10종 | m01 `.full-hero` 크기·위치 | 1/FAIL | `geometry_within_tolerance` |
| | m02 `.doll-slot` 크기 | 1/FAIL | `geometry_within_tolerance`, `touch_targets_44_and_hit` |
| | m03 Character body 스크롤 추가 | 1/FAIL | `structure_matches_baseline`, `scroll_regions_match_baseline`, `character_no_scroll` |
| | m04 `heavy` 스킬 아틀라스 위치 교체 | 1/FAIL | `skill_node_icon_mapping`, `rendered_assets_match_baseline` |
| | m05 색·폰트·테두리 변경 | 1/FAIL | `computed_styles_match_baseline` |
| | m06 푸터 버튼 위치 | 1/FAIL | `geometry_within_tolerance` |
| | m07 `.spec-card` 복원 | 1/FAIL | `structure_matches_baseline`, `forbidden_absent` |
| | m08 `.auto-build` 중복 | 1/FAIL | `structure_matches_baseline`, `forbidden_absent` |
| | m09 전직 아트 교체 | 1/FAIL | `rendered_assets_match_baseline` |
| | m10 아트 삭제(404) | 1/FAIL | 에셋 단계 실패(asset_report) |
| 비-첫 요소 7종 | q1~q6 2번째 `.job-choice[1]`·3번째 `.job-stage[2]` color/font/border, q7 2번째 `.foot .btn[1]` color | 1/FAIL ×7 | `computed_styles_match_baseline` (selector·index·approved·candidate 원문 기록) |
| **신규 ①** | n1 하단 XP 바 위치 이동(left/right 40px, bottom 30px) | 1/FAIL | `global_xp_bar_geometry_matches_baseline`, `global_xp_bar_directly_below_nav_no_overlap`, `global_xp_bar_inset_from_nav_matches_approval` (12쌍 전부) |
| **신규 ②** | n2 캐릭터 모달에 XP 바 중복 복제 | 1/FAIL | `character_modal_xp_bar_absent`, `forbidden_absent`, `structure_matches_baseline` |
| **신규 ③** | n3 하단 XP 바 높이 12→20px | 1/FAIL | `global_xp_bar_height_matches_approval`, `global_xp_bar_geometry_matches_baseline` (12쌍) |
| **신규 ④a** | n4a 전투력 그룹 우측 정렬 파괴(`justify-content:flex-start`) | 1/FAIL | `character_power_row_left_right_group_alignment`, `geometry_within_tolerance` |
| **신규 ④b** | n4b `전투력` 명칭·수치 기준선 정렬 파괴(`align-items:center`, 360×674 포함) | 1/FAIL | `character_power_label_value_baseline_aligned`, `geometry_within_tolerance` |
| **신규 ⑤a** | n5a 패시브 원형 클리핑 제거 | 1/FAIL | `skills_passive_art_circular_clipped`, `computed_styles_match_baseline` |
| **신규 ⑤b** | n5b 액티브·각성까지 원형 클리핑 적용 | 1/FAIL | `skills_active_awaken_art_not_circularly_clipped`, `computed_styles_match_baseline` |
| 보너스 | n6 nav 14px 이동 취소 / n7 nav 높이 70px / n8 캐릭터 `가방 열기` footer 복원 / n9 치명타 라벨 줄바꿈 | 1/FAIL ×4 | `nav_geometry_matches_baseline` / `nav_height_matches_approval` / `forbidden_absent`·`character_footer_absent` / `character_stats_single_line_no_wrap` |
| 타이틀 숨김 | 게임 빌드(R5 사본)에 타이틀 화면 고정 XP 바 주입 | 1/FAIL | `global_xp_bar_hidden_on_title` 4뷰포트 모두 검출(`title_xp_probe.visible_xp_bars=1`) |

  변이 상세(실패 체크 목록·인용 원문·결과 JSON 경로)는 [evidence-stage4-20261231.json](./evidence-stage4-20261231.json)의 `c89592b9_incremental_approval_20261231`에 있다. 변이 ⑤(m05)는 승인 증분으로 캐릭터 footer가 제거되어 `.modal .foot .btn.primary`(잡/스킬 푸터)로 대상 선택자만 조정했고, 나머지 기존 변이는 동일하다. 변이 주입은 모두 승인 원본의 임시 사본에만 했다.
- **한계·NOT_TESTED(정직 기록)**: 이 게이트는 승인 목업 대비 자동 비교이며 승인이 아니다. 만렙/0 경험치·긴 수치·화면 회전 시 XP 바, 필드·전투 화면의 전역 XP 바 표시, 스크롤·터치 전수, 실기기·성능·세이브 회귀는 이 게이트 범위 밖이다. 타이틀 숨김은 게임 후보에서만 검사한다.
- **로컬 워크플로 초안**(`/workspace/work/dl-gate/sword-rune-design-lock.yml`, 커밋 안 함 — App에 `workflows` 권한 없음): `VERIFY_SHA256`·`LOCK_STAGE4_SHA256`을 위 값으로, `INCREMENTAL_REF=c89592b9…` fetch 추가로 갱신했다. `BASELINE_REF`(468b2222)는 공용 파일용으로 유지한다.


### 7-3. 무관용 보강(320×568 Jobs Option 2) · 전투력 행 데이터/디자인 분리 · PR #40 최종 빌드 검증 (2026-12-31, §7·§7-1·§7-2 보존·덧붙임)

위 §7-2는 커밋 `057dfc7` 시점의 기록(검증기 `130e92ee…`, lock `21c5ef93…`)이며 그대로 보존한다. 이 절은 그 뒤의 최종 상태만 덧붙인다. **최종 해시는 검증기 `0d2e9e1dcad5e862901580eaa09806682e84291fad74ffee330124890d58c72f`, lock `5f436ea8518f9b88e9dd8e02eab5802798e5ee9b35a7abaef8c3dca6ee6a9be8`**이다(`design-lock.json` `5f9daf51…`·전역 tolerance·다른 승인/예외는 변경 없음).

- **320×568 Jobs Option 2 무관용(사용자 지시: “9px 스크롤도 허용하지 않는다”)**
  - **감사 결과(정직 기록)**: 무관용 수정 전 검증기로 PR #40 `aa044c93` 패키지(`stage4-eda36089`, 320×568 jobs `.jobs-content` `scrollHeight 188 / clientHeight 179`, 9px)를 돌린 결과 **FAIL(exit 1)**였다. 실패 체크는 `scroll_regions_match_baseline`·`scroll_input_and_pinned`·`approved_override_fit_valid`였고, **9px에 대해 PASS를 반환한 적은 없다(false negative 아님)**. 결과 JSON: `/workspace/work/dl-gate/run3/proof-final-pr40-eda36089.json`.
  - **다만 잠재 결함이 있었다**: 수정 전 `approved_override_fit_valid`의 `must_not_scroll`은 전역 `scroll_eps=2`로 계산한 `scrollables` 목록만 봤으므로 **1~2px 초과는 `scrollables`에 잡히지 않아 통과할 수 있었다**. 이것을 검증기 결함으로 기록하고 수정했다: `SCREENS_MEASURE`에 `scroll_overflow_any`(`overflowY` auto/scroll 이면서 `scrollHeight > clientHeight`, EPS 없음)를 추가하고, override 쌍(320×568 jobs)에서 `must_not_scroll`이면 `scroll_overflow_any`가 비어 있어야 하며(`approved_override_fit_valid=False`) `scroll_regions_match_baseline`도 후보 `candidate_scrollables=[]`인데 초과가 있으면 `False`로 처리한다. 전역 tolerance 값은 그대로이고 이 쌍의 무관용만 lock의 `approved_viewport_overrides[0].fit.must_not_scroll_tolerance="zero"`에 명시했다.
  - **1px 초과 결함 주입 증명**: `stage4-eda36089` 패키지 사본에 `@media(max-width:340px){.jobs-content>.job-summary{margin-top:-8px!important}}`를 주입해 `.jobs-content`를 `180/179`(정확히 1px 초과)로 만든 뒤 최종 검증기로 실행 → **FAIL(exit 1)**, 320×568 jobs 실패 체크 `['scroll_regions_match_baseline', 'approved_override_fit_valid']`, `override_scroll_overflow_any=[{element: "div.jobs-content", scrollHeight: 180, clientHeight: 179, delta: 1}]`, `override_fit.violations=["must_not_scroll violated (zero tolerance: scrollHeight must be <= clientHeight, any overflow fails): …"]`. 결과 JSON: `/workspace/work/dl-gate/run3/proof-override-1px-mut.json`.
- **전투력 행 의미 앵커의 데이터/디자인 분리(검증기 결함 수정)**: `Lv.N` 배지·`전투력` 명칭/수치/그룹은 텍스트 기반 상자라 폭과 x가 실제 세이브 숫자(레벨 자릿수·전투력 자릿수)와 로드된 폰트 메트릭에 따라 달라진다(승인 README 2항 “레벨/전투력 숫자는 실데이터”). §7의 원칙(“geometry anchors: design boxes only; text-driven boxes are data roles”)대로 이 4개 앵커는 **y·h만 ±2px 비교**하고 x·w는 `power_row_geometry_data_flexible`에 실측 기록만 한다(lock `incremental_contract.character.power_row_geometry`). 대신 데이터와 무관한 **좌측 정렬(배지 left=카드 content-left ±1.5px)·우측 그룹 정렬(pair right=카드 content-right ±1.5px)·명칭/수치 기준선 정렬(±1.5px)** 을 `character_power_row_left_right_group_alignment`·`character_power_label_value_baseline_aligned`가 계속 엄격히 요구한다. 변이 n4a(우측 정렬 파괴)·n4b(기준선 파괴)는 수정 후에도 FAIL로 검출된다.
- **PR #40 최종 빌드 검증(같은 최종 검증기 `0d2e9e1d…`·lock `5f436ea8…`, 패키지는 커밋 SHA로 내려받음)**

| PR #40 상태 | 패키지 | 결과 | 근거 |
|---|---|---|---|
| source `eda36089` / package `aa044c93` (PR head `62da1cec`도 패키지 동일) | `phase1/qa/stage4-eda36089/` | **FAIL (exit 1)** — 7/12 PASS, 23 failed | 320×568 jobs `.jobs-content` **188/179 (9px)** → Option 2 무관용 위반(`approved_override_fit_valid` 등) + character 4뷰포트 `.foot` 잔존 |
| **최종 HEAD `6be1489d`** / source `a6948cd4` / package `fd264f76` | `phase1/qa/stage4-a6948cd4/` | **FAIL (exit 1)** — 8/12 PASS, 20 failed | **jobs 4/4 PASS(320×568 179/179, 0px), skills 4/4 PASS. character 4/4만 FAIL — 단일 원인: 모달에 빈 `footer.foot#modalFoot[hidden]` 잔존** |

  - **최종 빌드의 실패 내용(정확한 diff, 예외·완화 없음)**: character 모달에 승인 목업에 없는 `<footer class="foot" id="modalFoot" hidden=""></footer>`(display:none, 0×0, 자식 0, `가방 열기` 버튼 없음)가 DOM에 남아 있다. 승인 기록 344555ff 2항은 “하단 `가방 열기` 중복 버튼과 **빈 footer 제거**”를 명시하고 승인 목업 c89592b9은 `footer.remove()`로 요소를 없앤다. 검증기는 4개 뷰포트에서 `structure_matches_baseline`(unapproved extra element `footer.foot` at root `foot`), `geometry_within_tolerance`(foot anchor approved=None candidate=[0,0,0,0]), `forbidden_absent`(`.foot`), `computed_styles_match_baseline`(`.foot` element_count 0→1), `character_footer_absent` 5개 체크로 FAIL 처리했다. 뷰포트당 실패 5개 × 4 = 20 failed checks.
  - **최종 빌드에서 통과한 것**: 전역 하단 XP 바 4뷰포트×3화면(정확히 1개·높이 12px·nav 58px·nav 바로 아래 4px·좌우 6px 안쪽·`EXP 0 / 300 (0%)` 형식·승인 목업 실측 대비 기하 ±2px·`role=progressbar`/`aria-label=경험치`), 타이틀 화면 숨김(`visible_xp_bars=0`), 캐릭터 모달 XP 0개, 6능력치 한 줄, 4뷰포트 무스크롤, 전투력 행 좌/우 정렬·기준선 정렬·스타일 일치, 스킬 패시브 17개만 원형 클리핑(액티브 8·각성 5 미적용)·노드 30·간선 37·아틀라스 매핑 일치, `.node.locked .nodebox` 24개 승인 색 복원(예외 없음), 전직 아트 8종+스킬 아틀라스 에셋 해시 PASS.
  - **증거**: `evidence-stage4-20261231.json`의 `c89592b9_incremental_approval_20261231`(proofs 5·6, `verifier_defect_audit_20261231`)와 `/workspace/work/dl-gate/run3/proof-final-pr40-a6948cd4.json`, `proof-final-pr40-eda36089.json`, `proof-override-1px-mut.json`.
- **최종 반복 증명(최종 검증기·lock)**: 승인 원본 `468b2222+c89592b9` 자체검증 **PASS(exit 0, 12/12)**; R5 `2bc4d678` **FAIL(exit 1, 0/12, 144 failed)**; `c7b534e2` **FAIL(exit 1, 0/12, 183 failed)**; 변이 **28/28 FAIL(exit 1)**; 타이틀 XP 주입 4뷰포트 검출; 1px override 변이 **FAIL(exit 1)**.
- **상태**: DESIGN_APPROVED 확정. PR #40 자동 게이트 최종 결과 **FAIL(exit 1)** — character 빈 footer 잔존 1건(4뷰포트)이 남아 있어 Stage 4는 계속 HOLD, Stage 5 미착수, PR 병합·운영 배포 없음.
