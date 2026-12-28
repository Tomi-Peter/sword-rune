# QA-034 r137 캐릭터 모바일 안정화 후보

- C-01 HP: stats()에서 save.hp/mp 상한 정규화, 2320 입력 시 maxHp로 clamp 검증
- C-02 각성: Lv.32 disabled, 실행 가드
- C-03 능력치 중복 제목 제거, 여백 축소
- C-04 직업 단계 마크, 현재/전환 대상 구분, 반복 초상 제거. 승인된 전직 단계별 에셋 없음 보고
- C-05 트리 상단 여백·캔버스 높이 축소
- C-06/C-09 선행/현재/다음 구분, 충족 ✓ 녹색 미충족 ✗ 주황, 칩 이동 유지
- C-07 선택 단일 링, 상태 색상 구분, 연결선 투명도
- C-08 하단 3버튼 고정, 겹침 0
- 360x674/390x844 overflowX 0, console 0, tests 104/104, build PASS
- 선행 148 전수: r137 목록 유지, 대표 교차 이동 PASS. 전수 재실행은 NOT_TESTED
- 실기기/ChatGPT/Design Freeze NOT_TESTED
