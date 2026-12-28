# 모바일 텍스트 UI r133 배포 + 가방 스크롤 QA (2026-12-28)

- 라이브: https://tomi-peter.github.io/sword-rune/?r=133 (SW sword-rune-v133)
- gh-pages: 6364ef25556f5cc8a0a34201db51f863b353f2ef (index+sw)
- develop 후보: f9ed6d2 (C01-C05/B01-B05/F01-F10), QA 등록 8d109db
- 단위 테스트 104/104 PASS, 빌드 PASS
- qa_mobile_text_ui.py 390x844/360x780 FAIL 0, 콘솔 오류 0
- 가방 스크롤 QA (qa_bag_scroll.py): 390/360/320, 아이템 64셀,
  스크롤 가능·선택 시 위치 유지(400→400)·터치 스와이프 스크롤·가로 오버플로 0·페이지 오류 0, FAIL 0.
  결함 재현 없음, 코드 수정 없음. 추가 배포 없음.
- NOT_TESTED: 실기기 터치/FPS/PWA, ChatGPT 독립 QA. 상태 IMPLEMENTED, 릴리스 BLOCKED 유지.
