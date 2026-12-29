# H01-H07 전투 HUD·지역 레벨 QA
- H01 물약: placeholder 시 SVG 폴백, 팩 도착 시 data-b-asset 교체. 흰 박스 방지.
- H02 공격 순서: 폭 148px, 높이 축소, 배지/순위 유지.
- H03 전투력: 프로필 HUD 내 캡슐 유지·축소.
- H04 스킬: 등록 PNG 우선, 미로드 시 SVG, 로드 후 재구성.
- H05 몬스터 이름·Lv·HP바 동일 앵커 유지.
- H06 전투 버튼 48px 원형, 간격 8px, 터치 44+ 유지.
- H07 지역 권장 Lv.1–10 형식 단일 소스 regionLevelRange.
- 검증: tsc PASS, 단위 108/108, Vite build PASS.
- NOT_TESTED: 실기기, ChatGPT 독립 QA, Design Freeze, Actions.

## 메인 필드·전투 HUD 공통 CSS (추가)
- 토큰 `--sr-hud-*`: 색상/폰트/테두리/그림자/버튼 크기·간격 단일 소스, 승인 아트 값 그대로.
- 대상: 프로필·HP·MP·전투력·재화, 미니맵·지역 레벨·퀘스트, 공격 순서(148px), 기본공격·스킬·물약 원형 52px, 자동·배속·도망 44px+, 하단 6메뉴 50px·활성, 이름표·HP바(캔버스 앵커 유지), 토스트.
- 검증: tsc PASS, 단위 108/108 PASS, Vite build(r138) PASS, dist CSS 토큰 포함 확인.
- NOT_TESTED: 실기기 터치·겹침·잘림, Actions, ChatGPT QA, Design Freeze.

## ChatGPT FAIL 재검증 (실행 HTML 최신 반영)
- 원인: 제출 실행 HTML 로더가 옛 커밋 ff644fe 파트 고정 참조라 최신 수정 미실행, 타이틀 r137 표시.
- 수정: 로더를 상대 경로 클래식 로더로 교체, 파트/팩 재빌드. H01 코어 팩 도착 시 물약 버튼 재렌더+이미지 오류 SVG 폴백. H03 전투력을 프로필 HUD 내부로 이동. H07 지역 표기 `새벽 마을 · Lv.1–10`.
- 로컬 실행 후보 헤드리스 360x674/360x730/390x844: 타이틀 r138, 지역 Lv.1–10, 전투력 프로필 내부(static), 물약 원본 256x256, 스킬 PNG 256x256, 공격 순서 144-148x48, 전투 버튼 46x46, overflowX 0, page error 0.
- NOT_TESTED: 실기기, ChatGPT 독립 QA 재검증, Design Freeze. 승인 전 병합·배포 금지.

## PR22 실기기 보스전 후속
- H03 프로필 내측 여백·이름/전투력 좌측 정렬 통일.
- H06 자동사냥·배속·도망·스킬·물약 46px 원형, 좌우 edge 8px, gap 8px, 공통 border/shadow 토큰.
- H02 다음 차례 margin-top 0, 아이콘 바로 아래 배치, 패널 padding 축소.
- NOT_TESTED: 실기기, ChatGPT 재검증, Design Freeze. 승인 전 병합·배포 금지.

## PR22 실기기 캡처 FAIL 수정 (자동사냥 잘림·이름표 겹침)
- 전: 자동사냥 원형 버튼이 왼쪽 화면 밖으로 잘리고 글자가 원 밖으로 넘침. 등대 수호자 이름표가 발밑(y+4)에 있어 캐릭터와 겹침.
- 후: 자동사냥 버튼을 #topRight 밖 body 직속 fixed로 이동, 공통 토큰 --sr-battle-edge(8px+safe-area)로 좌우 HUD 여백 보장, 글자 10px로 원 안에 맞춤. 몬스터·보스 이름표를 스프라이트 머리 위(y-h*0.88-28)로 이동.
- 검증: tsc PASS, 단위 108/108 PASS, Vite build PASS. 헤드리스 360x674/360x730/390x844 자동사냥 rect x=8 w=46 h=46, overflowX 0, page error 0.
- NOT_TESTED: 실기기, ChatGPT 재검증, Design Freeze. 승인 전 병합·배포 금지.

## PR22 후속 전 항목 (프로필·전투버튼·다음차례·이름표·그림자·하단메뉴 A안·공통CSS)
- 하단 6메뉴 A안: 금색 박스(navSel 이미지) 제거, 활성 탭 이름 아래 금색 인디케이터 라인(22x3px, 토큰 --sr-nav-indicator)만 표시. 활성 translateY(-2px) 제거로 6개 버튼 y좌표 동일(360x674 y=604, 360x730 y=660, 390x844 y=769), transform none, 인디케이터는 활성 탭만 scaleX(1).
- H02 다음 차례: 배지 overflow(bottom -3px)로 인한 3px 중첩 제거. #atbTrack height 23px, #atbNext margin-top 1px.
- H03 프로필: profileInner 상단 여백 8px, 이름/전투력 좌측 정렬 유지, 전투력 프로필 내부 유지.
- H05/H06/그림자: 이름표 머리 위 앵커·그림자 alpha 동기화·전투 버튼 46px 공통 토큰 기존 PASS 유지.
- 검증: tsc PASS, 단위 108/108 PASS, Vite build(r138) PASS, 헤드리스 360x674/360x730/390x844 overflowX 0, page error 0, 지역 Lv.1–10 유지. 캡처 after-a-*.png(로컬 B-asset 팩 미서빙 흰 박스는 후보 무관), 실측 after-a-qa.json.
- NOT_TESTED: 실기기, ChatGPT 재검증, Design Freeze, Actions. 승인 전 병합·배포 금지.

## Pretendard candidate (2026-12-29)
- Profile name 12.5px/600, profile box 148x70 (360w) preserved; tokens --sr-weight-title 700 / hud 600 / body 400, line tokens.
- Font: Pretendard Variable dynamic subset CDN, document.fonts.check true, title ready ~2.2s local headless.
- 360x674/360x730/390x844: title/adventure/character/bag/companion/quest/settings/battle captures pretendard-*-<viewport>.png, before before-pretendard-<viewport>.png; overflowX 0, clipped [], pageErrors [].
- tsc PASS, vite build r138 PASS, unit 108/108 PASS. Real device/ChatGPT/Actions NOT_TESTED. No merge/deploy.

## 폰트·HUD 독립 QA 실패 수정 (2026-12-29)
- 800/900/750/700 중복 선언 202건 → --sr-weight-hud(600) 토큰 정규화, 제목 700/본문 400 단일 권한 블록. 소스·dist 800/900 0건.
- computed 실측(360x674/730, 390x844): 토미·검사 12.5px/600 프로필 박스(148x70) 내부, 전투력·하단메뉴·버튼 600, 메뉴제목 700, 본문 400, weights 집합 {400,600,700}, overflowX 0, clipped [], page error 0, 타이틀 ready 1.96~2.39s.
- 폰트 로딩 실패(차단) 폴백: ready 1.67s, 동일 computed, 오류 0.
- 보스전 실제 렌더링: 이름표 중심=홈 앵커(1075), HP바 이름표 아래, 그림자 홈 앵커 alpha1, 토미 겹침 false. 이름표 이탈 상한 48px, 대형 기준 토미 중심(패널 가림 수정). ATB 배지 아이콘 밖.
- Canvas 이름표/전투텍스트 Pretendard 600.
- 증거: font-hud-qa.json, boss-qa.json, fontfix-*.png, boss-after/hit-360x674.png, boss-battle-360x674.webm
- NOT_TESTED: 실기기, ChatGPT 재검증, Design Freeze, Actions, 공개 URL 직접 실행.

## PR22 재검증 FAIL 수정 (2026-12-29)
- 로딩 404: 로더가 현재 URL 디렉터리 → jsDelivr 브랜치 → raw.githack 브랜치 → raw.githubusercontent 브랜치 순으로 asset-packs/opt-parts(main1 포함) 폴백. 로컬 무라우팅 실행에서 pack0~13, main1~3, skill1~4 전부 200, badLocal [], page error 0, 타이틀 진입 PASS.
- 제목 굵기: #modalTitle·.bag2Title 선언을 --sr-weight-title(700)로 수정. computed 실측 360x674/360x730/390x844 전 메뉴 제목 700, 가방 제목 16px/700, 토미·검사 12.5px/600, HUD·버튼·하단 600, 본문 400, weights {400,600,700}, overflowX 0.
- 보스 이름표: 발밑 앵커에서 머리 위(보스 homeY-132, 일반 homeY-72)로 이동, HP바는 이름표 아래, 겹침 계산 높이 41px(HP바 포함). 실제 보스전 12초·48샘플(250ms 간격) 토미 겹침 0/48, 그림자 홈 앵커 유지.
- 회귀: tsc PASS, Vite build(r138) PASS, 단위 108/108 PASS(저장 호환 포함).
- 증거: font-hud-qa.json, bag-title-qa.json, boss-qa.json, bag-title700-*.png, boss-hit-360x674.png, boss-battle-360x674.webm, fontfix-*.png.
- NOT_TESTED: 실기기, ChatGPT 재검증, Design Freeze, Actions, 공개 URL 브라우저 직접(샌드박스 터널 차단). 승인 전 병합·배포 금지.

## 구조 리팩토링 (2026-12-29, 근본 원인 FAIL 후속)
### 근본 원인
- index.html 인라인 <style> 68블록(head 4 + body 64)이 소스·빌드·실행 HTML 3곳에서 따로 덮어써져 수정이 반영 안 된 것처럼 보임. 중복 규칙 38건, !important 잔존.
- HUD 프로필/공격순서가 각각 fixed 고정 좌표라 서로의 높이 변화를 모름.
- Canvas 이름표 충돌 검사가 히어로/동료/타 이름표만 보고 HUD(DOM)를 모름.
- 코어 B-asset 팩이 타이틀 ready 이후 로드돼 진입 직후 흰 박스 노출. execution.html 로더 __SHA__ 미치환 가능.
### 수정 구조
- CSS 통합: 인라인 68블록 → src/app-base.css(head 순서) + src/app.css(body 순서, character-g3/common-ui 뒤) 단일 소스, index.html <style> 0개, dist <style> 0개. 정확 중복 규칙 38건 제거. 공통 토큰 --sr-hud-edge/gap/safe-x/safe-y/profile-w/h/atb-w 추가, 최종 권한 블록이 토큰 참조.
- HUD 상대 레이아웃: #hudLeft flex column(프로필 → 공격 순서 바로 아래, gap 토큰), safe-area는 컬럼에만. 프로필 내부 안전영역 padding 토큰, 토미·검사 11px/600 유지. 전투 표시 body.in-battle 클래스 토글.
- Canvas 충돌: hudWorldBoxes()가 profile/atbWrap/topRight/battleBtns/battleLeft/nav DOM rect를 월드 좌표로 변환해 이름표 배치 금지구역에 추가, refreshBattleUi(0.1s)마다 재배치.
- 로딩: 필수 코어 팩 로드+decode 완료 후 타이틀 ready(8s/3s 타임아웃 폴백), 미도착 placeholder opacity:0(.b-loaded 시 표시)이라 흰 박스 노출 없음. build_execution_integrated.py는 40자 SHA 필수 + __SHA__ 등 플레이스홀더 잔존 시 빌드 실패.
### 검증 (디자인 QA / 기능 QA 분리)
- 디자인: 360x674/360x730/390x844 dist 실빌드 캡처 refactor-title/adventure/battle-*.png, 보스전 영상 refactor-boss-360x674.webm. 토미·검사 11px/600 프로필 내부, 공격순서 프로필 아래 gap 7px, nav y 동일, weights {400,600,700}, overflowX 0, styleBlocks 0.
- 기능: tsc PASS, Vite build(r138) PASS, 단위 108/108. 보스전 12샘플 x 3해상도 이름표 히어로 겹침 0, HUD 겹침 0. 흰 placeholder 0, B-asset 적용 18개. page error 0. 로컬 ready 8.7~12.1s(코어 팩 5.7MB 로컬 라우팅 기준, 실네트워크 아님).
- NOT_TESTED: 실기기 Chrome/삼성 인터넷, 공개 QA URL 최신 후보 반영(현재 QA URL은 이전 후보), ChatGPT 재검증, Actions. 최종 승인 전 병합·운영 배포 금지.

## 전직 이미지·화폐·성능 회귀 수정 (2026-12-29, PR25 게이트 기준)
- 전직: .stageMark 텍스트 배지 제거, 4직업×3단계 카드에 승인 직업 원본 img.ic2 복원(단계 전용 아트 없음, 재제작·틴트 없음). 12/12 naturalWidth>0, badgeMark 0.
- 화폐: refreshHud 재생성 아이콘이 .b-loaded 없어 opacity:0이던 결함 수정(applyBAssetDom 동일 src 표시 복원). 캡처에서 골드·정수 아이콘 표시.
- 성능 병목: 필수 팩이 create 후 시작 + 게이트 재디코딩/rAF가 첫 렌더 롱태스크(로컬 6.9s) 뒤로 밀림. 부팅 병렬 선로딩+디코딩 킥, 완료 이미지 재디코딩 제거, 비필수 로딩 게이트 후, qa-sw 불변 에셋 cache-first.
- 로컬 헤드리스 360x674: ready 11.0s→2.07s, 재접속 1.90s, 흰/투명 placeholder 프레임 0, 전 메뉴(캐릭터·가방·동료·퀘스트·설정) broken 0·hiddenArt 0·overflowX 0, tsc/build PASS, 단위 108/108.
- NOT_TESTED: 실기기 Chrome/삼성 인터넷, 보스전 동적, Actions, PR25 baseline 승인(PENDING_APPROVAL, 승인자 결정 필요). 병합·운영 배포 금지.
- 증거: class-perf-qa.json, qa_class_perf.py, classperf-class-*.png, classperf-menu-*.png, currency-crop.png

## 감사 후속 수정 (2026-12-29, PR22/25/18)
- 지팡이·활: PR18 이식 — staff1=weapon_sprout_staff, bow1=weapon_wind_bow, core-11/12 팩(sha256 6d602701…/a06c46ce…), 스케일 1.15/1.08, make_b_asset_packs 무기 추가 검증(65), 테스트 전 장비 매핑. 임시 SVG 재등장 차단.
- 화폐 재생성: refreshHud가 goldPill innerHTML을 매번 파괴하던 구조 제거. 아이콘 노드 1회 생성·금액 텍스트만 갱신.
- 전직 버튼: class 본문 스크롤 + advBtnRow sticky bottom (360x674 잘림 수정).
- SW 분리: 운영 sw.js가 /qa/ 미개입·QA 캐시 미삭제, QA는 prod 컨트롤러 해제+1회 리로드 후 qa-sw(scope ./)만 등록.
- QA 헤드 일치: window.__SR_BUILD__.commit 노출, guard가 served_sha==candidate 검사. 팩 경로는 QA에서 ../assets-b/ 우선 + qa/assets-b/ 폴백(core-11/12).
- guard 보강(PR25): served SHA, 화폐 재생성 노드 유지, 가방 지팡이·활 등록 아이콘, 전직 버튼 기하/히트, SW 수동 항목, assets-b 대체 기록.
- NOT_TESTED: 실기기 Chrome/삼성, Actions, baseline 승인(PENDING_APPROVAL 유지). 병합·운영 배포 금지.
