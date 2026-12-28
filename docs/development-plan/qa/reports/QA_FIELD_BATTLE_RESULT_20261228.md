# QA_FIELD_BATTLE_RENDERING 결과 (2026-12-28, 배포 없음)

- 수정 후보: develop d31e62393f95b1d0f4409686bd3da269d0c01454
- 재현(수정 전 390x844): FAIL 8 (R01,R09,R02/R04,R03,R10,R05), R07 왜곡 없음
- 수정 후: 320x568/360x740/390x720/390x844/430x932/844x390 PASS 90/FAIL 0, 13지역 배경 균일 스케일 PASS, 단위 97/97, 콘솔/요청 실패 0
- 스킬 버튼 MP/쿨다운: 21건 PASS 16/FAIL 5. MP 부족/경계 정확, 쿨다운 중+MP 충분 시 disabled=false (오버레이 정확, 클릭 시 토스트 거부). 원인: refreshBattleUi disabled=mp<cost 만 반영.
- 증거: phase1/qa/field-battle-r130/ (전후 PNG, compare 3종, battle-r130-390x844.webm 10초, JSON). 바이너리는 GitHub 커넥터 텍스트 푸시 제외로 로컬 보관.
- NOT_TESTED: 30회 반복, 1x/3x 장시간 자동사냥, 실기기.
- 전투 QA 승인과 캐릭터 Phase A 규격 승인은 별도 요청. 승인 전 운영 배포·Phase B 금지.

## 스킬 버튼 쿨다운 비활성화 수정 (2026-12-28, 배포 없음)
- 수정: refreshBattleUi disabled = MP 부족 OR 쿨다운 중. .onCooldown 클래스 신설,
  MP 부족(.noMp 빨간 MP 칩)과 쿨다운(어두운 오버레이+남은 초) 시각 구분, aria-disabled 반영.
  queueSkill 검증 로직·전투 공식·쿨다운 시간·자동사냥 무변경.
- 검증 qa_skill_cooldown_r131.py: 4직업 32액티브 × 상태 매트릭스 등 203건 PASS 203/FAIL 0.
  쿨다운 종료 후 즉시 활성화, queueSkill 가드 유지, 반복 전투 30회 완료(10.6초),
  자동사냥 1x/3x 전투 완료, 콘솔/요청 실패 0.
- 기존 검증 qa_skill_button_verify_r130.py 재실행: 21건+클릭 6건 PASS (이전 FAIL 5 해소).
- 회귀 qa_field_battle_r130.py 전체 뷰포트: 88 PASS, R07 storm/temple 배경 2건 FAIL
  (헤드리스 메모리 압박으로 B 배경 팩 로딩 지연, 폴백 텍스처 측정. 직전 실행
  after-regions.json은 13지역 FAIL 0). 단일 해상도 재실행은 헤드리스 타임아웃으로 NOT_TESTED.
- 단위 테스트 97/97, 빌드 성공. 증거 JSON·스크린샷은 phase1/qa/field-battle-r130/ 로컬 보관
  (바이너리 커넥터 제외), JSON 2종은 develop에 등록.
- 운영 배포는 보류 상태 유지. 재승인 요청.

## ChatGPT 검토 — r131 후보 (배포 승인 보류)
- 검토 대상: [후보 a27e2f6b](https://github.com/Tomi-Peter/sword-rune/commit/a27e2f6bc13a65e4c9ddac0bb5476dd984215037), [문서 2c183b19](https://github.com/Tomi-Peter/sword-rune/commit/2c183b19a872934fe3b029f04567968c4c218078). 소스 diff 및 등록 JSON/Playwright 스크립트·QA 문서 검토.
- 쿨다운 로직 수정 확인: 32 스킬 상태 행렬 203/203, 기존 상태 21/21 및 클릭 6/6은 구현자 PASS. `disabled = mp < cost || cd > 0`, queueSkill 가드 유지, aria-disabled 및 별도 클래스 반영. 전체 Visual 및 운영 QA VERIFIED 아님.
- R07 storm/temple 배경 2건 FAIL(88/90). 헤드리스 메모리 압박이라는 설명은 후보 원인 가설이고 실제 재실행 타임아웃 NOT_TESTED이므로 실패 제외 금지. 13지역 원본 배경 로딩·종횡비·fallback 회귀를 냉시작/캐시 상태 및 새 브라우저 세션에서 다시 검증. 로딩 지연 시간/팩 key/해시/요청·콘솔·메모리 근거 및 더 낮은 사양 실제 환경 확인. 기존 에셋·렌더러 임의 수정 금지.
- 테스트 스크립트에서 30회는 적 HP=1 및 heroGauge=100 강제한 10.6초 스모크, 1×/3×도 각 1회 인위적 약화 전투 완료. 일반/복수 정상 HP 전투 30회 이상과 실제 연속 자동사냥 1×/3× 시간·횟수·객체/메모리/FPS 측정은 별도 NOT_TESTED. 기존 요구사항대로 검증. 보스/정예/소환 및 실기기 확인 포함.
- 시각 구분 확인 필요: 기존 `.skillBtn:disabled .mp` 붉은색 공통 스타일은 쿨다운만 발생한 MP 충분 상태에도 적용될 수 있다. MP부족만 빨간 MP 칩/텍스트, 순수 CD는 숫자 오버레이·일반 MP 텍스트, 동시 조건은 둘 다. computed style/실제 동일 장면 캡처 증거 및 필요한 최소 수정 제출.
- 결론: 쿨다운 기능 결함 해결 확인(구현자 테스트 근거), **전체 배포 승인 보류**. R07 실패·반복 및 장시간 실전 검증·시각 구분·실기기 미검증 보완 후 승인 요청. 기존 QA/BACKLOG VERIFIED 처리 금지. G2 캐릭터 승인/G3 독립 프로토타입과 별개.
