# Issue #43 (P1) — `evictCharFrames → Frame.realWidth null` 수정·검증 증거

- 저장소: `Tomi-Peter/sword-rune`
- 기준(base): `feature/ui-stage5-remaining-menus-20261231` @ `25e6048c2b92d39c7de8403406383cb4a416ab6d` (PR #42 head)
- 작업 브랜치: `fix/p1-issue43-evict-char-frames`
- 수정 파일: `phase1/src/main.ts` 한 파일만 (UI·디자인·세이브 스키마·밸런스·맵·PR #42/#44/#45/#46/#47·`main`·`gh-pages` 무변경)

## 1. 원인 (코드 확정)

1. **공유 레거시 키**(A): `SPRITE_FALLBACK` 별칭 때문에 여러 몬스터 POI가 같은 레거시 키(예: `foe-slime-b`)를 애니메이션한다(`dungeonSlime`·`canyonSlime`·`ruinsSlime`·`plateauSlime`·`trenchJelly` 등). 기존 `evictFarEnemyTextures`는 `monsterId === def.id` POI만 정지·전환한 뒤 `evictCharFrames(key)`를 호출해, 다른 몬스터의 살아있는 POI가 재생 중인 애니메이션을 제거했다.
2. **제거 순서**(B): `evictCharFrames`가 `${key}-*` 프레임 텍스처를 먼저 지우고 `anims.remove()`를 호출했다. Phaser 3.60 `AnimationManager.remove → AnimationState.globalRemove → setCurrentFrame → setSizeToFrame → Frame.realWidth`가 이미 파괴된 Frame(`null.sourceSize`)을 읽어 `TypeError`를 던졌고, `travelTo` 중간에서 중단되어 반쪽 축출 상태가 남아 이후 `evictFarWorldRegions`의 `texture.key` 접근이 연쇄 실패했다.
3. **축출 기준 지역 불일치**(C): `loadRegionEnemies(regionId)`·`loadWorldRegion(regionId)`가 인자 대신 `regionAtY(this.save.y).id`로 축출했다. `travelTo`는 `persist()` 전에 `loadRegionEnemies(id)`를 호출하므로 `save.y`는 출발지 지역이었다(목적지 ±1 유지가 아니라 출발지 ±1 기준).
4. **지연 프리페치 타이머**: 8초 뒤 이웃 프리페치 콜백이 이미 떠난 지역 기준으로 `loadRegionEnemies(next.id)`를 실행하면 (C)에 의해 현재 지역 텍스처를 축출할 수 있어, 현재 지역과 인접할 때만 실행하도록 가드했다.

## 2. 수정 요약 (`phase1/src/main.ts`)

- `liveCharSprites()` / `charKeyInUse(key, includeBase)` 헬퍼 추가: `pois`·`foes`·`allies`·`followers`·`heroSprite`·`pet` 중 살아있는(`active`) 스프라이트가 해당 키의 프레임/애니메이션(또는 includeBase 시 기본 텍스처)을 참조하는지 검사.
- B 아트 키 축출: POI 전환 후 `charKeyInUse(key, true)`이면 `evictCharFrames`·`textures.remove` 생략. 제거 전 `textures.exists` 확인.
- 레거시 키 축출: 해당 def POI 정지·정적 전환 후 `charKeyInUse(def.sprite, false)`이면 프레임 축출 생략(공유 키를 쓰는 다른 POI가 있으면 유지, 마지막 사용자가 떠나면 축출).
- `evictCharFrames(key)`: ① 남은 재생 스프라이트 `anims.stop()`+기본 텍스처로 분리 → ② 애니메이션 제거(프레임 텍스처가 살아있을 때) → ③ 제거된 애니메이션을 가리키는 `currentAnim` 정리 → ④ `${key}-*` 프레임 텍스처 제거(`textures.exists` 확인).
- `loadRegionEnemies(regionId)` → `evictFarEnemyTextures(regionId)`, `loadWorldRegion(regionId)` → `evictFarWorldRegions(regionId)`.
- 지연 이웃 프리페치(8초)는 실행 시점에 그 이웃이 현재 지역 ±1 이내일 때만 실행.
- `evictFarWorldRegions`: `bgImg.texture?.key`, `d.texture?.key`, `pp.sprite.texture?.key` 옵셔널 체이닝 방어.

## 3. 재현·검증 환경

- 격리 클론: `/workspace/work/sr-issue43` (sparse partial clone, base `25e6048c…`), `npm ci`, `node ../.github/ci/restore-assets.mjs --fetch ..`로 원본 159개 SHA-256 검증 복원.
- 빌드: 수정 전 `index-BaT670i7.js`(이슈 본문 기록과 동일 해시) → 수정 후 `index-DTTin1bo.js`.
- 실행: headless Chromium 390×844 모바일 에뮬레이션, `dist`를 `/qa/`로 서빙, Qt/락 없음.
- 테스트 세이브: 수정 전 기록은 이슈와 동일한 엔드게임 세이브(level 120, clearedBosses 12지역, lighthouse 등) → 3홉 재현. 수정 후 13개 지역 전체 순회 검증은 level 200으로 진행(forge/storm/temple 입장 게이트 140/160/180 통과; 3홉 경로 자체는 level과 무관).

## 4. 수정 전 → 수정 후 결과

| 시나리오 | 수정 전 (before.json, base 빌드) | 수정 후 (after.json, 수정 빌드) |
|---|---|---|
| S1 `forest→desert→snow` 4간격(120/800/1500/4000ms) | 모두 `snow`에서 `TypeError: … 'sourceSize'`; pageerror 3/1/1/6; 이후 상태 null texture 2~6, missing texture 1~3 | 4간격 모두 3홉 `ok:true`, 도착 지역 일치, pageerror **0**, null/missing texture **0**, bad anim **0** |
| S2 13지역 정방향+역방향 + 3홉 사이클 3회 | `snow`부터 정방향 7홉 연쇄 실패, 역방향 10홉 `'key'` 연쇄 실패, pageerror 8, nullTexture 7·badAnim 9 | 정방향 13/13·역방향 13/13 모두 도착 지역 일치, 사이클 3회 모두 `ok`, pageerror **0**, 스프라이트 131개 검사 null/missing/badAnim **0** |
| S3 8초 프리페치 경합 후 이동·12초 대기 | pageerror 3(`sourceSize`), nullTexture 3·missing 2 | pageerror **0**, null/missing/badAnim **0** |
| S4 `loadRegionEnemies` 연속 5×4 | pageerror 0이나 badAnim 9, textureCount 391 | pageerror **0**, badAnim **0**, textureCount 391 (축출량 동일) |
| S5 엔드게임 도전 5버튼 전투 중 `travelTo` | pageerror 2, 5회 중 4회 이동 예외 | pageerror **0**, 5회 모두 예외 없이 `travelTo` 반환, null/missing/badAnim **0** |
| 메모리 회수 추이 (memory_after.json) | — | 13지역 정·역방향 후 `textureCount` 293→535 범위, 사이클 반복 시 474로 수렴(무한 증가 없음). 정착 10초 후 현재 meadow±1인 `enemy-b-meadow*`·`enemy-b-forest*` 11개만 유지, 나머지 지역 B 키 축출 확인 |
| 세이브/재개 (memory_after.json) | — | `travelTo` 후 `localStorage` 세이브 y=1010·level 200, 리로드 후 `currentRegion=meadow`, y=1010·level 200 유지, 리로드 후 불변식 위반 0 (리로드 중 `ERR_INSUFFICIENT_RESOURCES` 콘솔 2건은 headless 리소스 한도, JS pageerror 아님) |
| 지연 프리페치 잔류 타이머 (stale_prefetch.json) | — | `forest`→`temple` 직후 1.5초·9초 모두 `temple` B 아트 유지(`enemy-b-temple*`), 떠난 `forest`는 축출되고 현재 지역 이웃 `storm`만 추가 로드, pageerror 0 |

- 수정 후 `shots/after-s1-3hop.png`: 3홉 성공 후 정상 렌더(캐릭터·HUD·맵 표시). `shots/before-s1-3hop.png`: 수정 전 `snow` 예외 직후 월드/캐릭터가 검게 깨진 상태(대조용).
- 참고: 공유 레거시 키는 다른 몬스터 POI가 계속 애니메이션하는 동안 프레임을 보류하므로(설계상 허용), 전체 지역 방문 후 베이스 레거시 텍스처 115개가 상주한다. B 원본(`enemy-b-*`)과 월드 B 텍스처는 현재 ±1 지역만 유지된다.

## 5. 품질 게이트 (`build/`)

- `tsc --noEmit`: **exit 0**, 오류 0 (`build/tsc.log`)
- `vitest run`: **7파일 117/117 PASS** (`build/vitest.log`; 이 샌드박스에는 `/etc/hosts`가 없어 기존 `localhost-fix.cjs`로 `localhost→127.0.0.1`만 복원, 저장소 코드·테스트 무수정)
- `vite build` 2회: 산출 179파일 SHA-256 완전 동일(`build/distA.sha` ≡ `build/distB.sha`, `build/dist-diff.txt` empty), `assets/index-DTTin1bo.js`
- 산출물: `build/build1.log`, `build/build2.log`

## 6. 산출물 목록

- `before.json` — base 빌드(`index-BaT670i7.js`)에서 S1~S5 원문(예외 스택·상태 포함)
- `after.json` — 수정 빌드(`index-DTTin1bo.js`)에서 S1~S5 원문
- `memory_after.json`, `stale_prefetch.json` — 텍스처 회수 추이·세이브 재개·잔류 프리페치 가드 검증
- `scripts/repro43.py`, `scripts/memory43.py` — 재현/검증 스크립트(이 샌드박스 절대경로 사용; `python3 repro43.py <serve_root> <out.json> <label> [shots_dir]`)
- `shots/` — before/after 캡처
- `SHA256SUMS.txt` — 이 폴더 파일 체크섬

## 7. 롤백

- `phase1/src/main.ts` 변경 1커밋 revert. 세이브/데이터 마이그레이션 없음.
