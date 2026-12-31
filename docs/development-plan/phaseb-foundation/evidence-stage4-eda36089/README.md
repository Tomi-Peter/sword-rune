# Stage 4 최종 승인 증분(c89592b9) 구현·자체 검증 증거 (소스 `eda36089`)

- Draft PR #40 — https://github.com/Tomi-Peter/sword-rune/pull/40 (base `feature/ui-stage3-bag-20261231`, 병합·배포·Stage 5 없음)
- 승인 증분 시안 `c89592b9e35ae0870a81cfff714bcb7f4d304d25` · 승인 기록 `344555ffa404439aec937173d7b49d9a30e1808b` · 기존 전체 승인 `468b2222…` 유지
- 직전 HEAD `c73502a9c3eed36e59f83b8d06204229e9aa4f4c` → **소스 커밋 `eda360893b4112df13fac29fd8b15e92c59f19fd`** → QA 패키지 `phase1/qa/stage4-eda36089/` (`STAGE4_PACKAGE_MANIFEST.json`)
- 변경 파일 4: `phase1/src/main.ts` · `phase1/src/design-common-ui.css` · `phase1/index.html` · `docs/development-plan/MASTER_PROMPT.md`

## 검증 결과 (자체 검증 — 독립 QA 아님)
| 영역 | 결과 | 근거 |
|---|---|---|
| 빌드 | PASS | `tsc --noEmit` 0 errors · `vite build` 경고 0 · 같은 소스 2회 빌드 dist 179파일 SHA-256 동일 (`stage4-final-distA/B.sha`) |
| 단위 테스트 | PASS | `vitest run` 7파일 **117/117** (localhost DNS shim만, 소스 무변경) (`stage4-final-vitest.log`) |
| 승인 시안 대조(캐릭터) | PASS 4/4 | `c89592b9` 동일 브라우저·뷰포트: modal/mhead/body/paperdoll/doll-layout/doll-hero/full-hero/summary/power/stats/tabs 지오메트리 diff 0, body scrollHeight=clientHeight(324/430/600/148), `Lv.` 좌·`전투력` 우 baseline 그룹, 치명타 한 줄·clip 0, 모달 XP/가방 열기/footer 없음 |
| 승인 시안 대조(스킬) | PASS 4/4 | 노드 30(id·좌표 동일)·간선 37·트리 캔버스/스크롤 영역 동일, 패시브 17 원형 클리핑 vs 액티브 8·각성 5 미적용, 잠긴 24노드 승인 색 `#293c5c`/`#8094b1`(각성 5 `#dfb957`)·흑백/어둡게 필터 없음, `.locked-edge` 점선 유지 |
| 승인 시안 대조(직업·전직) | PASS | modal/body/foot 지오메트리 diff 0(320 의 `jobs-content` 좌우 12/296 vs 16/288 은 이전부터 있던 컨테이너 폭 차이), 카드 3·직업 4·footer 2버튼. **320×568 만 188/179(9px 내부 스크롤) — 아래 충돌 참조** |
| 공통 하단 XP 바 | PASS | 4/4 승인 시안과 rect/스타일/문구 동일: h 12 · bottom 4px · 좌우 14/14(320 12/12, 844 12%+6px) · `EXP 2,430 / 9,708 (25%)` · fill 25.0309%×내부폭 · role=progressbar aria · 타이틀 숨김 |
| XP 엣지 | PASS | 0 XP `EXP 0 / 9,708 (0%)` fill 0 · Lv.199 2,000,000 `EXP 2,000,000 / 2,185,908 (91%)` fill 91.5% · Lv.200 `EXP MAX` fill 100% — 4뷰포트 모두 넘침/겹침/클립 0, 모달 무스크롤·6능력치 유지 |
| HUD 회귀 | PASS | field/battle/도전·가방·동료·퀘스트·설정 탭/팝업(전직 확인 dialog·장비 상세)/타이틀: XP bar 겹침 0, nav 58px·터치 44px, doc/shell 가로 overflow 0, 깨진 이미지 0, 콘솔 오류 0·4xx 0·webglcontextlost 0 |
| 기능 회귀 | PASS | 실조작: 자동사냥 토글 · 방치 보상(골드 1,619→1,962·경험치 2,430→3,609→바 37%) · 장비 장착(공 76→87·전투력 2,258→2,329·캐릭터 반영) · Lv.50/300G 1차 전직(듀얼리스트·골드 0) · 직업 전환 확인 · 추천 스킬 빌드 적용 · 스킬 강화 2회 탭(1→2, SP 90→89, 패시브 클리핑 유지) · SP 교환(90→89, 정수 +300) · 초기화 확인 · Lv.130 각성(0→1) · 실제 필드 전투 승리(경험치 2,430→2,826·바 25%→29%) · 특화 보너스 미적용 · 구 세이브(특화 필드) 재로드 정상 |
| 성능/FPS·실기기 | NOT_TESTED | headless Chromium 모바일 에뮬레이션만 |

## 충돌 보고 (승인 기록: 임의 압축 금지 — 독립 QA·사용자 보고)
- **320×568 직업·전직**: 하단 XP 바 14px 예약으로 모달 높이가 14px 줄어 `.jobs-content` 가 `scrollHeight 188 / clientHeight 179`(9px 내부 스크롤)이 됐다. 직전 라운드 R3 에서 이 뷰포트는 193/193 무스크롤로 조정돼 있었다. 승인 기록의 "공통 XP 영역으로 기존 scroll/접근성 정책과 충돌하면 임의 CSS 압축/추가 스크롤/예외 생성 금지, 독립 QA와 사용자에게 충돌 보고"에 따라 압축·예외를 추가하지 않고 그대로 보고한다. footer [직업 변경][1차 전직] 는 모달 안에 고정 표시되고, `직업·전직` 본문만 9px 스크롤하면 마지막 `Lv.50 필요` 행이 보인다. 360×674·390×844·844×390 은 무변화(844×390 은 이전에도 내부 스크롤).
- 참고: `#toast` 은 기존 위치(필드 bottom 112px 등)를 유지했다 — 승인 목업의 +14px 이동 대상은 `.toast`(nav+35px)지만 게임 토스트는 이미 nav 위로 충분히 떨어져 있어 XP 바/nav 와 겹치지 않고(4뷰포트 겹침 0), 불필요한 레거시 위치 변경을 피했다.
- 참고: 승인 목업은 Pretendard CDN 링크가 없고 게임은 로드해 폰트 스택이 달라 동일 문구(`Lv.11`) 실측 폭이 2px 정도 다르다(기존 Stage 1~4 부터 동일). 컨테이너 지오메트리는 4/4 뷰포트 diff 0. 실데이터(전투력·능력치)가 달라 텍스트 폭·숫자는 승인 목업 예시값과 다르다.

## 산출물
- `compare-selected/`: 승인 `c89592b9` | 게임 PR #40 비교 캡처 4뷰포트×6화면(character·skills·jobs·field·battle·title) + XP 엣지 시트 4 + 타 하단탭 시트 4 (32장)
- `stage4-final-verify-summary.json`, `stage4-final-verify-<vp>.json`: 4뷰포트 자동 판정(PASS, fails 0)
- `stage4-final-func-final.json`: 실조작 회귀 결과
- `stage4-final-{tsc,build1,build2,vitest}.log`, `stage4-final-distA/B.sha`, `stage4-final-dist-reproducibility.txt`

## 고정 SHA raw.githack 실행 확인
- URL: https://raw.githack.com/Tomi-Peter/sword-rune/aa044c93537b07d89a26f8906dfc42b52a745b7c/phase1/qa/stage4-eda36089/index.html
- HTTP GET index.html: **200** (시도 1회차)
- 4뷰포트 cold load(새 Chromium context): raw.githack 'External Content Notice' → `Open the page` 클릭 후 앱 로드, 콘솔 오류 0·4xx 0·webglcontextlost 0·깨진 이미지 0·가로 overflow 0.
- 로드 후 측정값이 승인 c89592b9 목업과 동일: 320 캐릭터 modal [7,95,306,387]·hero 156.4×131.6·body 324/324, 360 [8,95,344,493]·178.7×225.6·430/430, 390 [8,95,374,663]·197.3×395.6·600/600, 844 [101.3,95,641.5,211]·129.8×97·148/148. XP 바 12px·`EXP 2,430 / 9,708 (25%)`·fill 25.0309%, 패시브 17 원형 클립/비패시브 0, 잠금 24(`#293c5c`/`#8094b1`, 각성 `#dfb957`), 노드 30·간선 37.
- 상세: `stage4-final-rawgithack-check.json`
