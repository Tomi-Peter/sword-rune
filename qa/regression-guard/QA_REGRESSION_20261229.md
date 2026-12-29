# 회귀 재발 방지 — 실기기 QA 증거 / HOLD (2026-12-29 KST)

담당: Muse(구현), ChatGPT(독립 QA), Tomi(승인). 기존 [PR #22](https://github.com/Tomi-Peter/sword-rune/pull/22)와 [PR #25](https://github.com/Tomi-Peter/sword-rune/pull/25)의 동일 후보에서 해결해야 한다. 이 문서·검증기는 게임 변경이나 배포 승인이 아니다.

## 재발 사실 (사용자 제출 Android Chrome 화면 2장)
| ID | 실제 관찰 / 재현 | 완료 조건 | 상태 |
|---|---|---|---|
| RG-01 | 가방·캐릭터 공통 HUD: 숫자 2,680 / 101만 있고 골드·정수 아이콘 없음 | 두 아이콘의 승인된 원본 바이트·실제 픽셀·가시성·위치·의미 일치 | FAIL |
| RG-02 | 캐릭터 > 직업·전직 > 검사: 기본/1차/2차 카드에 text만 표시 | 검사·마법사·수호자·궁수 × 3단계 12카드 원본 캐릭터 아트 표시. 대체 텍스트로 통과 금지 | FAIL |
| RG-03 | 장비 22 / 물약 9 가방: 새싹 지팡이·바람 활 임시 그래픽 재등장 | PR #18 및 승인 원본 대조. 86개 장비 매핑, 물약·장비 전체 실제 렌더링, 미매핑·null·임시 SVG·투명/흰 플레이스홀더 0. 22/9 및 가득 찬 가방 fixture, 긴 이름 2줄 | FAIL |
| RG-04 | 전직 하단 자동빌드·전직하기 버튼이 패널 하단 경계에 잘림 | 실제 DOM rect, clipping ancestor, 44×44 CSS px(승인 예외만), 주소창 표시/숨김, 마지막 행 접근, 고정 버튼 영역 전체 표시 | FAIL |
| RG-05 | 반복적인 HUD/에셋·로딩·CSS 회귀 | 이전 승인된 CSS/아트/자산 ID, 색·폰트·크기·배치 및 기존 기능·save 보존. 전체 117조합+필수 실기기/전투/저장 검증 | HOLD |

실기기 캡처는 해당 사용자가 제출한 자료이다. 이 기록은 원본 캡처 이미지를 복제/재구성하지 않으며 최신 배포본을 직접 측정했다는 주장이 아니다. 사용자 휴대폰의 캐시 원인은 아직 검증되지 않았다.

## 소스·빌드·QA 배포 불일치 증거
2026-12-29 확인:
- PR #22 head 308f32116662b204afa1706fda6ab7d627708ec5: phase1/src/main.ts의 advCard에 img.ic2가 존재.
- gh-pages head f08a6a125f4e6088409e9519ae490987f96b0295: 커밋 제목 "qa: update QA candidate 4a1d4a5".
- [QA manifest](https://github.com/Tomi-Peter/sword-rune/blob/f08a6a125f4e6088409e9519ae490987f96b0295/qa/qa-manifest.json): commit 3663e474ba22179b81ce721dc525b20e5d0903c1, sourceCommit 4a1d4a53182c93ee69019b8b9a8669a2ba7922f9.
- [QA HTML](https://github.com/Tomi-Peter/sword-rune/blob/f08a6a125f4e6088409e9519ae490987f96b0295/qa/index.html)의 SR_BASE도 위 이전 sourceCommit을 참조. 즉 PR head와 공개 QA의 연결이 최신 동일 후보라는 증명이 없다. sourceCommit과 packaging commit은 서로 다를 수 있지만 각각 테스트된 정확한 대응 관계가 필요하다.
- qa-sw.js는 immutable 경로를 cache-first 및 ignoreSearch:true로 처리한다. 예전 캐시가 원인일 가능성은 재현 후 판정한다. 코드/패키지 경로/manifest/서비스워커/실기기 런타임 표시를 함께 확인한다.
- PR #25의 최근 확인된 [Actions](https://github.com/Tomi-Peter/sword-rune/actions/runs/52441711487)는 81/117 PASS, 36 전직 이미지 FAIL. 다른 브랜치의 PASS를 PR #22나 공개 QA에서 PASS로 재사용할 수 없다.

## 강제 회귀 검사 정책
1. 기존 승인 baseline/Design Freeze, 기존 정상 UI, 에셋 매핑 및 기능 테스트를 고정한다. 검증 기준/허용치·golden 임의 변경 금지.
2. 일반 PR 로컬 preview는 개발 진단이다. 공개 QA에 대해 운영 도메인에서 에셋을 대체 공급하는 route.fulfill, mock, SW block, placeholder 숨김, cache 삭제 후만 PASS로 보고하는 행위 금지. 같은 SHA의 실제 공개 QA에서 테스트하고 정상 URL cold/warm 및 이전 QA 캐시가 있는 업데이트 경로도 별도 검증한다.
3. 빌드 작업에서 테스트한 full source SHA, 패키징 full SHA, 실제 런타임 full SHA와 index.html SHA256을 독립 산출물에 남긴 뒤 QA manifest 및 loader pin과 대조한다. 공개 QA 자체의 manifest를 읽어 그 값을 기대값으로 복사하는 것은 검증이 아니다. QA 공개 전 승인 흐름은 그대로 유지한다.
4. 공개 QA 검사기는 배포 전후가 아니라 **승인되어 생성된 QA 후보를 읽기 전용으로 확인**한다. 테스트 중 manifest/index 변경, asset 404, 런타임 commit 표시 불일치, 버튼 클리핑은 FAIL. 공개 QA가 변경되면 기존 결과 무효. 자동 117조합 PASS도 baseline/실기기/독립 QA 승인이 아니다.
5. 86개 장비 매핑과 장비·물약 전체 populated fixture, 일반전/보스전 동적 DOM-canvas 겹침, 이전 QA 캐시에서 업데이트, 기존 세이브 및 실기기 확인을 추가로 제출한다. 현재 공개 검사기는 이 수동/추가 fixture 검증을 대신하지 않는다. 필수 검증 미실행 = NOT_TESTED/HOLD.
6. PR #22 소스와 PR #25 검증기를 동일 통합 후보에서 실행. 검증기/기준 변경은 별도 검토. 이전 승인된 기능이 한 가지라도 회귀하면 전체 HOLD.
7. GitHub required checks는 사용자 승인 및 실제 check 이름 등록 후 활성화. 직접 push/bypass 제한 및 후보 변경 시 재검증. 지금은 설정을 적용하지 않는다.

## 자동화 추가
- guard.py: 기존 local route를 공개 모드에서 차단하고 서비스워커 허용, 네트워크 오류 기록 및 QA 타이틀 fingerprint 확인. 전직 고정 버튼 clip/hit test 추가.
- public_qa.py: 테스트된 SHA/QA 패키지 해시를 명시적으로 입력 받아 manifest·loader pin·index 바이트를 비교하고 실제 공개 URL에서 117개 화면을 검사한다. 시작/종료 증거와 결과 JSON을 함께 남긴다. 입력값이 없거나 baseline 미승인이면 게이트 실패.
- test_public_qa.py: 오래된 manifest, loader pin 불일치, 변경된 index, 잘못된 save namespace, 잘못된 해시 등 회귀 자체 테스트.
- 수동 read-only Actions / 로컬 실행:
  python qa/regression-guard/public_qa.py --source-sha SOURCE_40HEX --package-sha PACKAGE_40HEX --runtime-sha RUNTIME_40HEX --index-sha256 INDEX_64HEX
  위 SHA는 검증된 빌드 artifact로부터 제공. index hash는 공개 응답을 읽기 전에 생성한 패키지 파일의 sha256. runtime SHA는 빌드 정의로부터 기록, 공개 화면의 값으로 기대값 대체 금지. --identity-only는 진단으로만 사용하며 PASS 대신 HOLD.
- 결과: public-proof.json, 117조합 report.json, 캡처 및 성능. FAIL/HOLD 산출물 삭제 금지.
- 새 코드가 검사하는 공급망 범위는 QA HTML/manifest/loader pin 및 런타임 표시이다. 모든 asset pack의 바이트 해시 manifest, 86개 장비 fixture, cache-upgrade, 실기기, 보스전 자동화는 별도 추가 필요. 실제 출판된 최신 QA 후보 검증은 아직 NOT_TESTED.

**Tomi 최종 승인 전 baseline 확정·병합·운영/QA 페이지 배포 금지.**
