# 초기화 정책 — KST 00:00 통일 (2026-12-30 확정)

- 확정 기록: PR #31 코멘트 https://github.com/Tomi-Peter/sword-rune/pull/31#issuecomment-8203150720
- 출석: 매일 00:00 KST. 7일 누적, 미접속 시 누적 초기화 없음, Day 7 수령 후 다음 주기.
- 일일 퀘스트·일일 현상금·일일 도전: 매일 00:00 KST.
- 주간 콘텐츠(시련의 탑·주간 현상금·레이드): 월요일 00:00 KST.
- 구현: `phase1/src/domain.ts`의 공통 함수 `kstDateKey` / `nextKstResetMs` / `weekKeyKst`만 사용한다.
  개별 초기화 로직 중복 구현 금지, 기존 05:00 로직 제거, 기기 시간대와 무관.
- 기존 저장 키 형식(YYYY-MM-DD, YYYY-Www)은 유지하며 세이브 버전 상승 없음.
  정책 전환 시점에는 새 KST 날짜 기준으로 1회 초기화가 발생할 수 있다.
- 보상 수량·금액은 별도 승인 전 변경 금지.
