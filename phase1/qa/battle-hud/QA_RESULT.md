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
