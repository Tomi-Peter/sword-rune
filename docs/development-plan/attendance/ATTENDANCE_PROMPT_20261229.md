# Sword & Rune — 7일 누적 출석 이벤트 뮤즈 프롬프트 (2026-12-29)

- 대상: Muse (개발)
- 스펙 문서: https://github.com/Tomi-Peter/sword-rune/blob/main/docs/development-plan/attendance/ATTENDANCE_SPEC_20261229.md
- UI 레퍼런스: https://github.com/Tomi-Peter/sword-rune/blob/main/docs/development-plan/attendance/ref-lanternfield-7day.webp
- 상태: **분석·설계 요청만, 구현 금지** (승인 후 구현)

---

```text
먼저 저장소 AGENTS.md와 QA.md를 정독하고 회귀 방지 원칙을 지킨 상태에서 진행해 주세요. 이번 요청은 구현이 아니라 분석·설계입니다.

Sword & Rune에 매일 출석 이벤트(7일 누적)를 추가하려고 합니다. 스펙 문서와 UI 레퍼런스는 아래에 있습니다.
- 스펙: https://github.com/Tomi-Peter/sword-rune/blob/main/docs/development-plan/attendance/ATTENDANCE_SPEC_20261229.md
- 레퍼런스 이미지: https://github.com/Tomi-Peter/sword-rune/blob/main/docs/development-plan/attendance/ref-lanternfield-7day.webp

[확정 사항 — 요약]
- 7일 주기 누적 출석. 하루를 빠져도 리셋하지 않고 다음 미수령 칸을 이어서 받습니다. Day 7 수령 후 다음 날 Day 1로 반복(cycle + 1).
- 레이아웃: 세로 모바일형(3×2 격자 + 하단 Day 7 와이드 배너 + 규칙 안내 1줄 + 하단 고정 받기 버튼). 색·폰트·테두리는 기존 B안 양피지/네이비 토큰 재사용, 새 아트·새 아이콘 금지.
- 초기화: 매일 KST 05:00 기준(1일 1회 수동 받기). 수령 후 버튼이 다음 초기화까지 카운트다운으로 전환.
- 보상: 골드·룬 정수·기존 소모품(hpPotion / mpPotion / hpPotionL)만. 스펙 §2 표는 제안값.
- 진입: 하루 첫 접속 1회 자동 오픈(튜토리얼·대화·오프라인 정산과 겹치지 않게) + 기존 UI 안 작은 수동 버튼. 하단 내비 6개·새 내비 탭 금지.
- 세이브 v:5 유지. attendance optional 필드만 추가.

[이번 요청 — 분석과 설계만, 구현 금지]
1. 스펙 §4 코드 접점이 실제 develop 코드와 맞는지 확인해 주세요 (현재 dailyKey()가 어떤 시간대/시각 기준인지, weekKeyKst와 맞출 때 기존 현상금/일일 퀘스트 영향이 없는지, online.ts가 새 세이브 필드를 보존하는지).
2. 스펙의 자동 오픈 우선순위(대화/튜토리얼 → 오프라인 정산 → 출석 팝업)와 수동 진입 위치(상단/퀘스트 패널 중 어디가 최소 변경·저위험인지)를 실제 레이아웃 기준으로 제안해 주세요.
3. 구현 단계(1A 로직·세이브·테스트 / 1B UI·타이머·진입)별 수정 파일·예상 작업량·QA 등급을 정리해 주세요.
4. 회귀·충돌 위험과 방어(시간대 변경·중복 클릭·기존 세이브 호환·모달 겹침·320px/가로 넘침)를 적어 주세요.
5. 결론은 PASS / 조건부 PASS / 불가 중 하나로 명시하고, 구현 전 Tomi가 확정해야 할 항목(보상 수치, 수동 버튼 위치 등)을 모아 주세요.

승인 전 운영 gh-pages 배포 금지, Production Freeze(30698300) 변경 금지. 결과는 분석 요약과 링크만 제출해 주세요.
```
