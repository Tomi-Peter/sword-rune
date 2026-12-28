# 가방 안정화 실제 HTML 프로토타입

- 실행 (단일 파일, 원본 에셋 인라인): https://htmlpreview.github.io/?https://github.com/Tomi-Peter/sword-rune/blob/develop/phase1/qa/bag-stable-prototype/execution.html
- 소스: `phase1/qa/bag-stable-prototype/index.html` (등록 B안 원본 에셋 상대 경로, 게임 코드/세이브 무변경)
- execution.html 생성: `make_execution.py` (등록 원본 커밋 b38b442 raw URL 참조, 원본 무변경). standalone 인라인본은 5.9MB로 GitHub 푸시 413이라 로컬 전용
- 구조: HUD(이름·Lv·HP/MP·골드·보석) 유지 / 헤더·장착 슬롯 6·필터·정렬 고정 / 아이템 그리드만 내부 스크롤 / 상세·강화·장착·분해·자동 장착 하단 고정 / 하단 메뉴 가방 선택
- 기능: 장비 64 + 물약 4 = 68개, 부위 필터 7종 + 물약 필터(체력/마나/상급 체력/정화, 개수 배지, 사용/구매 상세), 등급순·전투력순·강화순 정렬, 셀 선택 시 스크롤 위치 유지, 장착 중 아이템 ✓ 체크 배지 6개 + 상세 "✓ 장착 중", 토스트

## 자체 검증 (?qa=1, headless Chrome, standalone file://)

```json
{"cells":68,"scrollable":true,"fixedStay":true,"detailStay":true,"scrollPreservedOnSelect":true,"weaponCells":15,"sortPowerFirst":true,"overflowX":0,"navSelected":"가방","autoVisible":true,"hudVisible":true,"potionCells":4,"potionDetail":true,"equipChecks":6}
```

- 깨진 이미지 0/164, 콘솔 오류 0

## 조작 영상 (390×844, 11.6초)

- `record_video.py` 녹화: 그리드 스크롤 → 셀 선택 → 무기 필터 → 물약 필터 → 물약 사용 → 전체 → 전투력순 정렬 → 자동 장착
- 결과: `video-result.json` (cells 68, equipChecks 6, potionCells 4, scrollTop 607, overflowX 0, errors [])
- 영상 파일(webm/mp4)과 스크린샷 PNG는 바이너리라 GitHub 텍스트 푸시에서 제외, 로컬 `phase1/qa/bag-stable-prototype/` 보관
- NOT_TESTED: 실기기 터치 스크롤 감각, 실제 게임 데이터 연동, 배포 (승인 전 통합·배포 금지)
