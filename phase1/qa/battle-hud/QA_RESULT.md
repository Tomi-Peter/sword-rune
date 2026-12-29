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
