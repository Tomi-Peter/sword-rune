# 모바일 회귀 방지 게이트 (초안 / 승인 대기)

목적: 기존 단위 테스트 PASS와 실제 화면의 PASS를 분리한다. PR #22 및 운영 파일은 이 PR의 수정 범위가 아니다. 게임 소스/기존 검증기/승인 디자인 및 저장 데이터는 변경하지 않는다.

## 확인된 회귀 (개발 원본 기준)
- develop 기준 SHA: 9875ed580d5bd36c2884ce3af4ed5fd1fd560153
- PR #22 조사 SHA: ab14a8055080b3d6cfe7f895f97246f78575c850
- 양쪽 phase1/src/main.ts의 직업·전직 카드 생성부는 .advCard 안에 .stageMark 텍스트(기본/1차/2차)를 생성하며 캐릭터 img를 생성하지 않는다. 폰트/CSS 문제로만 취급하지 말고 승인된 전직 원본 이미지 렌더링을 복구해야 한다.
- 기존 index.html은 HUD data-b-asset img 초기값으로 1×1 PNG를 사용한다. 투명으로 바꿔 가리는 것은 복구가 아니며 실제 이미지 디코딩과 화면 표시가 필요하다.
- 보스 이름표/다음 차례 겹침, 히어로 제목 크기, 로딩 지연, 화폐 이미지 사라짐은 사용자 캡처의 증상이다. 아직 소스 수준의 원인 검증을 마치지 않았다.

## 자동 검증
기존 Sword-Rune build and unit QA와 별도로 실제 production build를 로컬 서버에서 Chromium 모바일 환경으로 연다. 사용자 실측 360×674, 360×730 + 기존 7뷰포트(총 9), 타이틀/필드/능력치/4개 직업 각각의 3전직 카드/통합 스킬/가방/동료/퀘스트/설정/독립 패치 메뉴의 13화면(117조합).
- 12개 직업·전직 캐릭터 이미지, 타이틀 필수 이미지, 프로필/화폐/6탭 아이콘 실제 로딩·디코딩·표시 검사. 1×1, 흰색/빈 PNG, CSS opacity 숨김 실패.
- 필드 이름의 실제 computed font-size, 프로필 영역 및 경계 간격(초기 안전 검사 3px; 승인 Freeze의 정밀 수치로 강화), 수평 overflow와 6탭 hit target 검증.
- 스킬 30개, active/passive/awaken 동시 존재 검사.
- 각 조합의 PNG, SHA256, 실패 원인, 브라우저 오류를 report.json과 함께 Actions artifact에 보존한다. 실패/NOT_TESTED를 PASS로 바꾸지 않는다.
- 깨끗한 컨텍스트 첫 방문, 동일 컨텍스트 재방문, 4Mbps/100ms 에뮬레이션 각각 3회 실제 시작 버튼 준비 시간 기록. 중앙값을 별도 승인된 성능 예산과 비교한다. 실제 네트워크/기기 로딩과는 구분한다.
- 실제 승인 참조와 candidate의 PNG 크기 및 차이를 비교한다. 허용 비율 및 정적 crop은 사용자 승인된 항목만 허용한다(최대 5%, 픽셀 채널 차이 12 초과를 변경으로 계산). 캡처는 동일 버전 브라우저/폰트/상태에서 재현해야 한다. 동적 필드·애니메이션은 승인된 비교 영역/재현 fixture를 별도 확정한다.

## 기준 원본은 갱신하지 않는다
baseline.json은 **PENDING_APPROVAL**로 등록한다. 고장 난 현재 후보나 이전 미승인 후보를 golden으로 사용하지 않는다.
1. 사용자 승인 실제 화면·해당 정확한 원본 SHA와 승인 GitHub 링크를 찾는다(기존 Design Freeze 우선). 준비된 모든 화면의 장면/세이브/폰트/해상도 고정.
2. 승인 전후 캡처를 Tomi/독립 QA에 제출하고 승인받은 PNG를 golden/<뷰포트>/<화면>.png에 별도 PR로 저장한다. 각 references 항목에 sha256, max_changed_ratio, 필요할 경우 crop [x,y,width,height], 필드 hero_font_px를 기록한다(예: 360x674/field). 성능 cold_start_ms, slow_start_ms, warm_start_ms도 별도 승인된 수치로 고정한다. 4Mbps 3초는 기존 목표이지 검증 없이 새 기준으로 선언하지 않는다.
3. Tomi가 승인한 경우에만 approved_by=Tomi, approved_source_sha, approval_url, status=APPROVED를 기록한다. 117개 참조와 예산 누락 시 게이트 실패. 코드/검사 기준 변경은 별도 검토한다. 후보 자신이 golden을 자동 갱신하거나 허용치를 올려 통과하는 것을 금지한다.

## 브랜치/승인 설정 (반드시 구분)
- 이 PR 자체는 개발 QA 도구 제안: 승인된 golden 준비 전에는 자동 게이트가 의도적으로 FAIL/HOLD. 기존 테스트와 보호 규칙을 변경/약화하지 않는다.
- 별도 승인 후 develop에 반영하고, GitHub Settings > Rules/Branches에서 **Sword-Rune build and unit QA**, **Sword-Rune mobile regression gate** 두 체크를 required status check로 등록한다. PR 필수, 최신 기준으로 재검증, 직접 push 제한, 변경 후 승인 갱신, 규칙/기준 변경은 Tomi 검토. 관리자 bypass도 최소화한다. 실제 저장소 정책 적용은 관리자 승인 및 해당 체크 실행 이후에만. 이 문서는 보호가 이미 활성화되었다는 뜻이 아니다.
- main의 최신 AGENTS.md를 계속 우선하며 본 추가 규칙은 Tomi 승인 후 main 운영 문서에도 동기화한다. gh-pages 및 운영/공개 QA 배포 수정 없음.
- CI는 읽기 권한만, deploy 없음. CI 자동 PASS도 배포 승인이 아니다.

## 필수 추가 검증: 자동화 미완료 영역
실제 보스전/일반전, 보스 이름표와 다음 차례 패널의 서로 다른 좌표계(DOM/Phaser canvas) 겹침, 148개 선행조건, 긴 이름·가득 찬 가방, 기존 save migration, 실제 공개 QA URL의 cold/warm asset 경로, 기기 주소창 접힘/펼침 및 터치 영상, 독립 시각 QA는 현 브라우저 harness에서 포괄하지 않으므로 **NOT_TESTED / HOLD**다. 기존 테스트의 결과를 유지하고 추가 fixture/실기기 근거 및 독립 QA를 후보 실제 SHA에 연결해야 한다. 승인 룰은 별도 GitHub 리뷰로 확인한다. 자동 verifier가 실기기 검증을 대신하지 않는다.

PR마다 보고: 테스트 HEAD SHA와 실제 실행된 merge SHA, 변경 파일, 정확한 실행 주소, 117조합 결과 및 영상/캡처 artifact, FAIL/NOT_TESTED 솔직하게, 기존 승인 기준과 대조, 기존 저장 상태 전후, 독립 QA, Tomi 최종 승인.

## 로컬 실행
    python -m pip install -r qa/regression-guard/requirements.txt
    python -m playwright install chromium
    python -m unittest discover -s qa/regression-guard -v
    cd phase1 && npm ci && npm test && npm run build
    npm exec -- vite preview --host 127.0.0.1 --port 4173 --strictPort
다른 터미널(root):
    python qa/regression-guard/guard.py capture --sha "$(git rev-parse HEAD)" --out regression-output
    python qa/regression-guard/guard.py verify --sha "$(git rev-parse HEAD)" --out regression-output
검증 실패에도 증거 보존. 기준이 아직 승인되지 않은 상태에서 verify는 실패해야 정상이다.

## 공개 QA 회귀 재발 방지 (2026-12-29)
[실기기 회귀 사례 RG-01~05, 공개 QA 검증 및 SHA 일치 게이트](QA_REGRESSION_20261229.md)를 반드시 적용한다. 로컬 에셋 route는 진단용이며 공개 검증에서 금지. 별도 public_qa.py 검사와 승인된 에셋/fixture/실기기 검증이 모두 필요하다.
