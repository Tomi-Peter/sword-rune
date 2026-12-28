# 캐릭터 G2 3탭 격리 프로토타입 QA 결과 (2026-12-28, 재제출)

- 단일 경로: `qa/character-g2-prototype/execution.html` (이전 보고의 구버전 경로 링크 오류를 인정하고 단일화함)
- 기준: 확정 목업 7d18de3, art/skills-b-v1 bc8c248 icons/skill-01~25.png 그대로 사용. 임의 SVG/글자 박스/임시 아이콘 0.
- 390×844 무스크롤 실측:
- stats: scrollHeight 570 / clientHeight 570 / overflow 0
- class: scrollHeight 570 / clientHeight 570 / overflow 0
- skill: scrollHeight 570 / clientHeight 570 / overflow 0
- 스킬 treeWrap: scrollHeight 366 / clientHeight 366 / overflow 0 (5티어×5노드 한 화면 배치)
- 스킬 아이콘 PNG: complete && naturalWidth>0 25/25, naturalWidth [256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256, 256]
- CSS L81 중괄호 오타 수정: `.treeWrap{...;scrollbar-width:thin;-webkit-overflow-scrolling:touch}`
- 하드코딩 제거: 직업 요약은 charStats() 실제 계산(전투력·공·방·체), 장비 강화 시 atk 47→49, def 155→161, hp 640→666, power 5980→6100 연동 검증.
- R-01 SP 칩 교집합 0, R-02 여백 18px·연결선 이탈 0, R-03 PNG 25/25·MAX·n/max 겹침 0, R-04 헤더·버튼 44px 이상.
- 검증: 해상도 7종 실제 터치 전 체크 PASS, 콘솔 오류 0, 깨진 이미지 0, 상태 전이 수치 일치. 390×844 캡처 3장은 SVG 임베드로 GitHub에 함께 등록.
- NOT_TESTED: Design Freeze 독립 검증기(보안 차단), 실기기 Android Chrome 주소창/회전, 실게임·세이브 연동, 원본 해시 재확인, 목업 PNG 직접 픽셀 대조.
- gh-pages 배포·실게임 통합 없음, 라이브 r134 무변경.
