# QA_FIELD_BATTLE_RENDERING 결과 (2026-12-28, 배포 없음)

- 수정 후보: develop d31e62393f95b1d0f4409686bd3da269d0c01454
- 재현(수정 전 390x844): FAIL 8 (R01,R09,R02/R04,R03,R10,R05), R07 왜곡 없음
- 수정 후: 320x568/360x740/390x720/390x844/430x932/844x390 PASS 90/FAIL 0, 13지역 배경 균일 스케일 PASS, 단위 97/97, 콘솔/요청 실패 0
- 스킬 버튼 MP/쿨다운: 21건 PASS 16/FAIL 5. MP 부족/경계 정확, 쿨다운 중+MP 충분 시 disabled=false (오버레이 정확, 클릭 시 토스트 거부). 원인: refreshBattleUi disabled=mp<cost 만 반영.
- 증거: phase1/qa/field-battle-r130/ (전후 PNG, compare 3종, battle-r130-390x844.webm 10초, JSON). 바이너리는 GitHub 커넥터 텍스트 푸시 제외로 로컬 보관.
- NOT_TESTED: 30회 반복, 1x/3x 장시간 자동사냥, 실기기.
- 전투 QA 승인과 캐릭터 Phase A 규격 승인은 별도 요청. 승인 전 운영 배포·Phase B 금지.
