# evidence-stage2-cef4146b — PR #36 최종 HOLD 3건 + P1 가방 회귀 수정 증거 (소스 `cef4146b`)

- 기반: PR #36 이전 HEAD `3fd5c432775afd9189d4de73baa695ac24d501fc`
- 소스 커밋: **`cef4146bd4985e2ba891c4e41b3780acd0b4c4c8`** (`phase1/src/main.ts`, `phase1/src/design-common-ui.css`)
- 실행 패키지: `phase1/qa/stage2-cef4146b/` (206파일: dist 171 + assets-b 35 + README + manifest)
- 빌드: `npx tsc --noEmit` 0 · `npm test` **117/117** · `npm run build` 무경고 · 같은 소스 2회 빌드 dist 171파일 SHA-256 전부 동일
- 승인 시안: `468b2222d69953c22df6fbd8d3ad9e19941a87f3` `docs/development-plan/references/ui-redesign-v1/`

## 파일 목록

| 파일 | 내용 |
|---|---|
| `stage2-overlap-check.json` | Canvas ↔ HTML 겹침 실측 **9뷰포트 × 13시나리오 = 117 케이스**. Canvas 이름표(NamePlate)+HP 바+상호작용 POI 라벨 ↔ 표시 중인 HTML HUD·조작 버튼. **HTML 충돌 0 · Canvas 충돌 0**, 콘솔/페이지 오류 0, 모달·대화 열림 0. |
| `stage2-overlap-check-before.json` | 같은 하네스로 수정 전 `3fd5c432` 재측정(5뷰포트 × 13 = 65 케이스, 이름표+HP 바 기준): **HTML 21 · Canvas 2** 충돌. |
| `stage2-bag-check.json` | P1 가방: **9뷰포트 × 3상태(빈 가방/107개 장비/아이템 선택)** 실측(3버튼 표시·잘림 0·한 줄·hit-test 5점) + 실제 클릭 기능 검증(자동 장착·잉여 일괄 분해·세트 자세히·목록 스크롤·선택 상태 클릭·세이브 유지). 27/27 통과. |
| `stage2-bag-check-before.json` | 수정 전 `3fd5c432` 가방 재현(핵심 3뷰포트): 107개 장비에서 `.bag2` 1912~1934px, 버튼 bottom 1974~1997 (모달 bottom 592~762 밖, `inModal=false`, `hit=false`). 844×390은 빈 가방도 bottom 388 > modal 322. |
| `stage2-check.json` | 9뷰포트 기능·회귀 체크(`verify_stage2.py` 병합): 타이틀 로고 SHA-256·`모험 시작` 중심 오차·승인 시안 rect 델타·hit-test·6탭·자동사냥·도전·지도·전투·도망, 콘솔 0/4xx 0/운영 origin 0. |
| `stage2-matched-state.json` | 동일 조건 캡처 상태(토미·검사 Lv.11, 골드 1,619, 정수 232, HP/MP 68%, 자동사냥 ON, 물약 ×4, 등대 수호자 엔트 Lv.10 전투, 모든 캡처 modal=none·dialogue=none) 5뷰포트. |
| `compare-manifest.json` | 비교 캡처 18장 목록/좌우 출처. |
| `stage2-matched-{field,battle}-{320x568,360x674,360x730,390x844,844x390}.png` | 승인 시안(좌) vs 수정 후 실제 게임(우) 동일 조건 비교 10장 — 360×730은 출석창 닫힘 재촬영. |
| `stage2-fix-320x568-battle-before-after.png` | HOLD 1: ATB ↔ 보스 이름표·HP 바 수정 전(3fd5c432) → 수정 후(cef4146b). |
| `stage2-fix-844x390-field-before-after.png` | HOLD 3: `리아와 대화하기` ↔ 플레이어 이름표·HP 바 수정 전 → 수정 후. |
| `stage2-fix-bag-buttons-before-after.png` / `-360x674.png` / `-844x390.png` | P1: 가방 107개 장비 상태 하단 3버튼 잘림 수정 전 → 수정 후 (390×844·360×674·844×390). |
| `stage2-fix-bag-buttons-selected-before-after*.png` | P1: 107개 장비 + 아이템 선택(상세 팝업) 상태 수정 전 → 수정 후 (390×844·360×674·844×390). |
| `stage2-external-check.json` | 고정 SHA raw.githack **cold(새 브라우저·새 컨텍스트, 캐시 없음) vs warm(같은 컨텍스트 새 탭 재방문) vs warm_after_sw_unregister(같은 캐시, qa-sw.js 등록만 해제)** 분리 측정 결과. cold PASS 3/3 · warm FAIL 3/3(SW×raw.githack 301 리다이렉트, 기존 결함·코드 무변경) · SW 해제 후 PASS 3/3. |

같은 캡처 사본: `/workspace/browser/stage2-matched-*.png`, `/workspace/browser/stage2-fix-*.png`.

## 기존 이슈(이번 범위 코드 수정 없음)

- `qa-sw.js` 서비스워커 × raw.githack 리다이렉트: warm 재방문(같은 컨텍스트) 실패 — 상세는 `stage2-external-check.json` `summary.warm` 및 `STAGE2_HUD_NAV_EVIDENCE_20261231.md` §0-A-6.
- `evictFarEnemyTextures` 간헐 오류(QA 장거리 텔레포트): `STAGE2_HUD_NAV_EVIDENCE_20261231.md` §0-A-5.
상세 판정표·표: `docs/development-plan/phaseb-foundation/STAGE2_HUD_NAV_EVIDENCE_20261231.md` 의 「최종 HOLD 3건 + P1 가방 회귀」 절.
