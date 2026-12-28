# 캐릭터 에셋 인벤토리 (Phase A, 2026-12-28)

상태: 문서만 작성. 구현·에셋 제작·통합·배포·Phase B 없음. Gate1(외형 승인) 대기.
근거: `PHASE_A_CHARACTER_ANALYSIS_20261228.md` + `src/data.ts`·`src/main.ts`·`assets/*.webp` 실측 (2026-12-28 재확인).
기준 버전: 분석 문서 기준 main b0f05361 / develop b23adfc0 (r130) / gh-pages 29b3eaab (r130 배포본).

## 1. 대상 11종 vs 현재 에셋 7종

목표 콘셉트 11종 = 여성 직업 4 + 남성 직업 4 + 동료 3.
현재 보유·등록된 캐릭터 스프라이트는 7종(직업 4 + 동료 3)뿐이며, 남성 4종은 에셋·ID·선택 경로가 전혀 없다.
콘셉트 보드 3장(여성 기존 / 남성 신규 1774×887 / 동료 신규 1774×887)은 불투명 배경 합성 이미지로 개별 투명 스프라이트가 아니므로 직접 교체 불가 — 1인 1투명 RGBA 원본 제작이 선행 조건이다.
현재 7종도 B안 이전 화풍이라, 콘셉트를 적용하면 여성 4종 포함 11종 전부 신규 투명 원본이 필요하다(기존 파일 재사용으로 11종을 채울 수 없음).

| # | 구분 | 대상 | 현재 에셋 파일 (`assets/`) | 텍스처 키 | 실측 크기 | 용량 | 상태 |
|---|---|---|---|---|---|---|---|
| 1 | 여성 직업 | 검사 | `hero-knight.webp` | `hero-knight` | 301×420 RGBA | 24,820 B | 보유 (구화풍) |
| 2 | 여성 직업 | 마법사 | `hero-mage.webp` | `hero-mage` | 304×420 RGBA | 53,018 B | 보유 (구화풍) |
| 3 | 여성 직업 | 수호자 | `hero-guardian.webp` | `hero-guardian` | 397×420 RGBA | 36,962 B | 보유 (구화풍) |
| 4 | 여성 직업 | 궁수 | `hero-archer.webp` | `hero-archer` | 333×420 RGBA | 37,658 B | 보유 (구화풍) |
| 5 | 남성 직업 | 검사 | — | — | — | — | 없음 (신규 제작 필요) |
| 6 | 남성 직업 | 마법사 | — | — | — | — | 없음 (신규 제작 필요) |
| 7 | 남성 직업 | 수호자 | — | — | — | — | 없음 (신규 제작 필요) |
| 8 | 남성 직업 | 궁수 | — | — | — | — | 없음 (신규 제작 필요) |
| 9 | 동료 | 리아 (힐러) | `hero-healer.webp` | `comp-ria` | 311×420 RGBA | 33,834 B | 보유 (구화풍) |
| 10 | 동료 | 카이 (딜러) | `hero-sorcerer.webp` | `comp-kai` | 305×420 RGBA | 29,690 B | 보유 (구화풍) |
| 11 | 동료 | 솜이 (서포터) | `comp-somi-bichon.webp` | `comp-somi` | 420×404 RGBA | 26,160 B | 보유 (구화풍, 가로형) |

- 현재 7종 합계 242,142 B (약 242 KB). 11종도 유사 규모 예상이나, 실제 용량은 신규 원본 제작 후 실측해야 한다.
- 파일명과 텍스처 키가 어긋나는 항목이 있다: 리아 `hero-healer.webp`→`comp-ria`, 카이 `hero-sorcerer.webp`→`comp-kai`, 솜이 `comp-somi-bichon.webp`→`comp-somi`. 신규 규격에서는 파일명=키 일치를 권고한다(SPEC 참조).
- 범위 밖 인접 에셋: `npc-girl.webp` (278×420, 28,704 B, 키 `npc-girl`). 마을 리아 NPC와 지역 안내자 NPC 다수가 틴트 변형으로 공유한다. 11종 대상에는 포함되지 않으나, 리아 외형이 바뀌면 마을 리아(`addPoi('npc', …, 'npc-girl', 78, '리아')`)와의 외형 불일치가 생기므로 Gate1에서 처리 방식을 함께 정해야 한다.

## 2. ID 매핑 (현행)

### 2.1 직업 (`src/data.ts` CLASSES, `ClassId = 'swordsman' | 'mage' | 'guardian' | 'archer'`)

| classId | 이름 | 1차 전직 (Lv50) | 2차 전직 (Lv100) | `CLASSES[].sprite` |
|---|---|---|---|---|
| `swordsman` | 검사 | 듀얼리스트 | 룬 블레이드마스터 | `hero-knight` |
| `mage` | 마법사 | 아크메이지 | 새벽의 대현자 | `hero-mage` |
| `guardian` | 수호자 | 팔라딘 | 등대 성기사단장 | `hero-guardian` |
| `archer` | 궁수 | 레인저 | 바람의 명사수 | `hero-archer` |

- 직업당 스프라이트는 1종뿐이다. 전직(`advanced`/`advanced2`)은 이름·스탯만 바꾸고 스프라이트는 기본 1종을 유지한다(전직별 외형 없음).
- 외형/성별 축이 데이터 모델에 없다: `ClassDef.sprite`는 단일 문자열이며, 남성 외형을 넣으려면 외형별 sprite 키 확장(예: `sprite: { female, male }` 또는 별도 맵)이 필요하다. 이는 Gate1 결정 (b) 선택 기능 신설 시에만 발생한다.

### 2.2 동료 (`src/data.ts` COMPANIONS)

| companion id | 이름 | 역할 | 해금 | `COMPANIONS[].sprite` | 파일 |
|---|---|---|---|---|---|
| `ria` | 리아 | healer 힐러 | Lv10 | `comp-ria` | `hero-healer.webp` |
| `kai` | 카이 | dps 딜러 | Lv30 | `comp-kai` | `hero-sorcerer.webp` |
| `somi` | 솜이 | support 서포터 | Lv20 | `comp-somi` | `comp-somi-bichon.webp` |

### 2.3 텍스처 등록 지점 (`src/main.ts`)

- import: `main.ts:27-34`에서 `../../assets/*.webp?url`로 7종(+`npc-girl`) import.
- 등록: `main.ts:641-642` 텍스처 맵에 키→URL 등록. `CHAR_KEYS` 집합(`main.ts:524-525`)에도 7종 키가 포함되어 애니메이션 베이크 대상이 된다.
- same-origin 에셋 팩(`public/assets-b/manifest.json`, r128 방식)은 현재 캐릭터 7종을 포함하지 않는다(캐릭터는 Vite import 경로). 신규 에셋 편입 시 어느 경로로 넣을지 결정 필요(SPEC manifest 항목 참조).

## 3. 렌더링 구조 (현행)

### 3.1 단일 이미지 + 코드 변형 베이크 애니메이션

- 방향별·동작별 프레임 이미지는 없다. 캐릭터당 정적 투명 WebP 1장을 `ensureAnims()`가 런타임에 캔버스로 변형해 프레임 텍스처를 베이크하고 Phaser 애니메이션으로 재생한다.
- 상태 10종: `idle / walk / run / attack / cast / skill / hit / dodge / victory / defeat` (`AnimState`, `main.ts:480` 부근).
- 프레임 수: idle 4, walk 6, run 6, attack 4, cast 4, skill 5, hit 3, dodge 4, victory 4, defeat 3 = 총 43프레임/캐릭터. 전부 `ANIM_FRAMES`의 변형 파라미터(`dx/dy/rot/sx/sy/skew/alpha`, 캐릭터 높이 비율 단위)로 생성된다.
- 재생 속도 `ANIM_RATE`: idle 6, walk 10, run 14, attack 12, cast 10, skill 12, hit 12, dodge 14, victory 8, defeat 6 fps. idle/walk/run/victory는 무한 반복, 나머지는 1회 재생.
- 베이크 스케일: 원본 420px급을 0.75배로 축소해 캔버스에 그림(`enemy-b-` 접두 키만 0.5배). 캔버스 패딩: 좌우 각 `cw×0.34`, 상단 `ch×0.30`, 하단 `ch×0.06`. 즉 변형(회전·기울기·점프) 시 잘리지 않도록 원본 바깥에 여유 공간을 코드가 확보한다 — 원본 자체에 큰 투명 여백을 넣으면 표시 크기가 작아지므로 원본은 캐릭터가 프레임을 채우는 구도가 맞다.
- 베이크는 키·상태별 지연(lazy) 생성: `makeChar`/`playChar`가 필요한 상태만 굽는다. 캐릭터 1종 추가 시 최대 43개 프레임 텍스처가 메모리에 생기지만 파일 용량에는 영향 없음.

### 3.2 앵커·크기

- `makeChar()`는 스프라이트 origin `(0.5, 1)` 발 앵커로 생성한다. 그림자·이름표·HP바는 발 위치 기준으로 배치된다.
- `fitChar(sprite, targetH)`: `charFrac = ch / H`(베이크 캔버스에서 원본 높이 비율)로 스케일을 계산해 원본 캐릭터 높이가 목표 높이와 같아지게 맞춘다. (분석 문서의 "알파 bbox 비율" 표현과 달리, 실코드는 알파 바운딩박스를 재지 않고 캔버스 패딩 비율만 쓴다 — 따라서 원본 안의 투명 여백이 크면 그만큼 캐릭터가 작게 표시된다. 신규 원본은 상하 투명 여백 최소화 필수.)
- 목표 높이 실측: 영웅 필드/전투 70, 동료 팔로워(필드) 56, 동료 전투 62, 솜이 전투 40, 솜이 펫(필드) 34, NPC 78.

### 3.3 방향

- 좌우 방향은 `setFlipX`만으로 처리한다(영웅 `facing<0`, 팔로워 이동 방향, 전투 타격 방향). 상/하 방향 전용 이미지는 없으며, 위아래 이동 시에도 같은 정면 사선 이미지가 좌우 반전만 된다.
- 솜이만 예외: 원본이 왼쪽을 보고 있어(머리 왼쪽·꼬리 오른쪽) 다른 캐릭터와 반대로 오른쪽 이동 시 flip한다(`main.ts:5839` 부근 주석). 신규 솜이 원본의 시선 방향이 바뀌면 이 예외 로직과 충돌하므로, 원본 방향 규격을 SPEC에 고정해야 한다.

### 3.4 스프라이트 재사용 지점 (교체 시 함께 바뀌는 화면)

동일 파일 1장이 아래 전부에 쓰인다. 별도 초상화 에셋은 없다.

| 화면 | 지점 | 비고 |
|---|---|---|
| 필드 영웅 | `makeChar(this.classDef().sprite, …, 70)` | 직업 변경 시 `refreshClassVisual()`이 텍스처 교체 |
| HUD 초상화 | `refreshClassVisual()`의 `portraits` 맵 → `#portrait` img | 직업 WebP 동일 파일 |
| 캐릭터 화면 전신 | `showHeroPanel()`의 `portraits` 맵 → `.heroFull` img | 직업 WebP 동일 파일 |
| 직업 선택 카드 | `showHeroPanel()` 직업 탭 `portraits[c.id]` | 4직업 전부 표시 |
| ATB 아이콘 | `buildAtbIcons()` 영웅·동료 img | 직업/동료 WebP 동일 파일 |
| 동료 팔로워·전투·펫 | `refreshFollowers()` / 전투 배치 / `pet` | `def.sprite` 경유 |
| 동료 패널 카드·진형 | `showPartyPanel()` `sprites` 맵 | 진형 영웅은 `heroKnight` 하드코딩 — 현재 직업과 무관하게 검사 이미지 고정(기존 한계, 외형 도입 시 수정 대상) |
| 타이틀 화면 | `titleHero: heroKnight`, `titleSomi: compSomi` | 검사·솜이 고정 |

- 포트레이트 맵(`Record<ClassId, string>`)이 `refreshClassVisual`·`showHeroPanel`·`buildAtbIcons` 3곳에 중복 정의되어 있다. 외형 선택 도입 시 3곳 모두 외형 반영이 필요하며, 단일 헬퍼로 합치는 것이 안전하다(구현은 Gate1 이후).

## 4. 세이브 영향

- `SaveState` v5(`main.ts:205` 부근)에 외형/성별 필드가 없다. 저장되는 것은 `classId`와 `advanced`/`advanced2`(전직 여부), `companions`(ria/kai/somi 영입·배치·강화·HP)뿐이다.
- 적용 방식 (a) 기본 외형 전면 교체만: 세이브 변경 0. 기존 세이브가 그대로 새 외형으로 표시된다. 단, 남성 4종은 선택 경로가 없어 살릴 수 없다.
- 적용 방식 (b) 외형 선택 신설: optional 필드 추가(예: `appearance?: 'female' | 'male'`)로 하위호환 가능. `migrateSave()`가 `{...freshSave(), ...raw, v: 5}` 병합 방식이라 필드 없는 기존 세이브는 기본값(기존 여성 외형 유지가 안전)으로 채워진다. 기존 세이브 강제 변경 금지, 버전 상향(v6) 여부는 구현 시 결정.
- 동료 3종은 외형 선택 대상이 아니므로 세이브 영향 없음(에셋 교체만).
- 온라인 동기화(`online.ts`)·서버 저장에 외형 필드를 실을지는 (b) 선택 시 별도 확인 필요 — 본 인벤토리 범위에서는 미확인으로 남긴다.

## 5. 간극 요약

1. 남성 4종: 에셋·ID·선택 UI·세이브 필드 전부 부재. (b) 방식에서만 의미가 있다.
2. 여성 4종·동료 3종: 파일은 있으나 구화풍이라 콘셉트 적용 시 7종 전부 신규 제작 대상. 즉 신규 투명 원본 총 11종.
3. 콘셉트 보드는 합성 이미지라 분해·직접 사용 불가. 투명 원본 제작이 선행 조건.
4. 전직 단계별 외형까지 확장하면 직업 8종(여성4+남성4)×3단계+동료 3 = 27종으로 급증 — 범위 결정 필요. (분석 문서의 "최대 29종" 표기와 산술이 어긋나므로, Gate1에서 전직 외형 범위를 정할 때 총량을 확정한다.)
5. 다방향(상/하/좌/우) 프레임은 현 구조에 없음. 도입 시 제작량 배수 증가 + 렌더러 코드 범위 발생.
6. `npc-girl` 공유 NPC와 리아 외형 정합, 진형·타이틀의 `heroKnight` 하드코딩은 외형 도입 시 함께 정리할 항목이다.
