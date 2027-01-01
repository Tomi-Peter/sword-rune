# Stage 4 최종 보정 패키지 — 소스 `8e45aefb` (PR #40: 캐릭터 모달 빈 footer DOM 제거 — c89592b9 `footer.remove()` 일치)

직전 패키지 `phase1/qa/stage4-a6948cd4/`(소스 `a6948cd4`)에서 사용자 지시 1건만 최소 수정한 `phase1/dist/` 산출물을
고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.

- 소스 커밋: **`8e45aefb569d9a0aea932aaedf4c268e61b8a37c`** (부모 `6be1489d3a7b5edfe76b5622bbbbff8e9441f9f1`, 브랜치 `feature/ui-stage4-char-job-skill-20261231`, base `feature/ui-stage3-bag-20261231`)
- 직전 소스: `a6948cd416f468ba71882886a04de5afa494e21e` — 이 패키지는 그 산출물 + 아래 1건 보정만 반영.
- 변경 파일 1: `phase1/src/main.ts` (CSS·index.html·로직·밸런스·세이브·에셋·타 파일·승인 시안·문서 무변경)
- 빌드: `npx tsc --noEmit` 0 errors · `npx vite build` 경고 0 (Node v22.24.0, vite 5.4.21) · `vitest run` 117/117 PASS · 같은 소스 2회 빌드 dist 179파일 SHA-256 전부 동일

## 이번 보정 1건
**캐릭터 모달(`character-modal`)의 빈 `<footer class="foot" id="modalFoot" hidden>` DOM 제거**
- 승인 목업 `c89592b9` 는 캐릭터 화면에서 `footer.remove()` 로 footer 요소 자체를 DOM 에서 제거한다. 기존 구현은 `hidden` + `innerHTML=''` 로 요소를 남겨 두어 동결 검증기(PR #41)의 character 4뷰포트 × 5검사가 FAIL 했다.
- `applyCharacterDraft()` 에서 `footEl.remove()` 로 DOM 에서 분리하고 참조는 `modalFootRef` 에 보존.
- `showModal()` 이 다른 모달(직업·전직, 스킬, 가방, 확인 대화상자 등)을 열 때 참조가 DOM 에 없으면 `#modalBody` 바로 뒤 원래 자리에 `insertAdjacentElement('afterend')` 로 재부착한 뒤 `hidden`/`innerHTML` 초기화.
- 결과: 캐릭터 모달에서 footer 요소 없음(`#modalFoot` 미존재, `.foot` 0) · jobs/skills/bag/대화상자 footer 버튼 위치·동작 그대로.

## 고정 SHA 실행 URL (raw.githack)
- `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage4-8e45aefb/index.html`
- 로컬 정적 서버: `http://127.0.0.1:<port>/qa/index.html` (`/qa/` 경로 → IS_QA true, 운영 세이브와 분리)

## 구성 (214개 파일 + 문서)
| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 172 | `phase1/dist/assets/` 원문 (vite 해시 산출물) |
| `assets-b/` | 35 | dist 산출물 2 + 직전 패키지와 동일 blob 재사용 33 (입장 후 404 0건) |
| `README.md`, `STAGE4_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |

## 동결 검증기 (PR #41) 결과 — PASS (exit 0)
- `verify_design_lock.py` SHA-256 `0d2e9e1dcad5e862901580eaa09806682e84291fad74ffee330124890d58c72f`
- `design-lock.stage4.json` SHA-256 `5f436ea8518f9b88e9dd8e02eab5802798e5ee9b35a7abaef8c3dca6ee6a9be8`
- **PASS (exit 0) · 12/12 viewport×screen · failed checks 0** (직전 `6be1489d`/`a6948cd4` 는 character 4뷰포트 20 failed, 나머지 8쌍 PASS)
- 검증 대상: 이 패키지의 완전한 빌드(dist 179파일 + assets-b 35파일). 증거 `docs/development-plan/phaseb-foundation/evidence-stage4-8e45aefb/`
