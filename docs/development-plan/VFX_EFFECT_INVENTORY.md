# VFX_EFFECT_INVENTORY — Gate 1 현행 분석 (2026-12-28)

상태: **GATE1 승인 요청** · 통합/배포 금지 · 실제 투명 에셋 미제작(NOT_TESTED)

## 0. 기준 버전·등록 상태 확인

| 대상 | 확인 결과 |
|---|---|
| main HEAD | `76b32222e8b2ccb0db0873416562eeabac6dcc77` (VFX 인계·레퍼런스 등록) |
| develop HEAD | `2aece0c84ff797f6aee03db26034438608fe6a67` (밸런스 후보; 캐릭터 G4 `0af55bf` 포함) |
| gh-pages HEAD / 라이브 | `0120869a9cbb0f2c0d8fd54afecc7661998d79b9` / r132 (SW `sword-rune-v132`) |
| 모바일 텍스트 UI 후보 (C01–C05/B01–B05/F01–F10) | **GitHub 미등록.** develop HEAD가 밸런스 후보에서 멈춰 있고, 후보 코드·QA 스크립트는 로컬에만 있음(승인 카드 만료로 푸시 실패). 로컬 QA SUMMARY는 FAIL 0이나 이는 개발자 QA이며 독립 검증 아님. 재푸시 승인 필요 |
| VFX 콘셉트 6장 | main `76b3222`에 정적 콘셉트로만 등록. 배경 포함 보드라 인게임 직접 사용 금지 |

## 1. 현행 VFX 구조 (phase1/src/main.ts, data.ts)

- `SKILLS` 32종(4직업×8): aoe 12 / single 11 / heal 5 / shield 4. ID·수치는 VFX_REFERENCE와 일치 확인.
- 재생 지점: `heroAct`(스킬/기본, shield·heal 분기는 `sparkle`, 피해는 `projectile`(마법사·궁수) 또는 lunge(검사·수호자) 후 대상별 `damageFoe`+`slashFx`), `compAct`(리아 회복/투사체, 카이 단일·광역 투사체, 솜이 강화/근접 lunge), `foeAct`(보스 예고 원 r78·강공격 충격파·회피·피격·영웅 보호막 흡수), `damageFoe`(적 보호막 흡수), `killFoe`(처치 burst+sparkle, dead 가드로 1회).
- 현행 프리미티브: `burst`(원형 파티클, depth 5950), `shockwave`(링, 5940, 저품질 생략), `projectile`(구체+글로우, 5960, 230ms/battleSpeed, 고품질 트레일), `slashFx`(호+burst, 5900), `sparkle`(상승 파티클, 6000). 이름표 depth 22000, 피해 숫자 23000.
- **깊이 주의:** 캐릭터 depth는 `5000+y`라 깊은 지역(y 큼)에서는 5900대 고정 VFX가 캐릭터 뒤로 들어간다. 신규 VFX는 대상 depth 상대 밴드(아래 규격)를 써야 한다.
- 품질: `effectiveQuality` high/low(auto는 저FPS 지속 시 low). low에서 파티클 0.35배, shockwave·hitStop 생략, 투사체 트레일·잔상 생략. 배속 1/2/3×는 이동·투사체·예고 시간에만 적용되고 burst/slash/sparkle 고정 시간은 미적용(3×에서 잔류감 가능).
- 표시 크기 기준: 영웅 70px, 동료 62px(솜이 40px), 적 일반 64px/보스 118px.

## 2. 50종 인벤토리·매핑

기계 판독본: `VFX_EVENT_MAPPING.json` (50/50). 동료·공통 키는 시각 전용이며 신규 스킬 ID가 아니다.

| vfxId | 이름 | 종류 | 기존 트리거 | 대상 | 캔버스 | 표시 | 시간(ms) |
|---|---|---|---|---|---|---|---|
| whirl | 회전 베기 | aoe | heroAct: sk.aoe, targets=alive 전체, 각 foe damageFoe+slashFx 지점 | 살아있는 적 전체(각 적) | 512x512 | 170-220px | 480 |
| heavy | 룬 강타 | single | heroAct: targets=[focus], damageFoe+slashFx 지점 + lunge(검사/수호자) | focus 적 1체 | 384x384 | 110-140px | 320 |
| heal | 새벽의 빛 | heal | heroAct: sk.heal 분기, sparkle(home) 지점 | 영웅 | 384x384 | 120-150px | 450 |
| dawnblade | 여명 검무 | aoe | heroAct: sk.aoe, targets=alive 전체, 각 foe damageFoe+slashFx 지점 | 살아있는 적 전체(각 적) | 512x512 | 170-220px | 480 |
| chargeblade | 돌진 베기 | single | heroAct: targets=[focus], damageFoe+slashFx 지점 + lunge(검사/수호자) | focus 적 1체 | 384x384 | 110-140px | 320 |
| swordwave | 검기 파동 | aoe | heroAct: sk.aoe, targets=alive 전체, 각 foe damageFoe+slashFx 지점 | 살아있는 적 전체(각 적) | 512x512 | 170-220px | 480 |
| bloodoath | 피의 맹세 | heal | heroAct: sk.heal 분기, sparkle(home) 지점 | 영웅 | 384x384 | 120-150px | 450 |
| heavensword | 천검 낙하 | aoe | heroAct: sk.aoe, targets=alive 전체, 각 foe damageFoe+slashFx 지점 | 살아있는 적 전체(각 적) | 512x512 | 170-220px | 480 |
| firering | 화염 고리 | aoe | heroAct: sk.aoe, targets=alive 전체, 각 foe damageFoe+slashFx 지점 | 살아있는 적 전체(각 적) | 512x512 | 170-220px | 480 |
| frostbolt | 서리 화살 | single | heroAct: targets=[focus], damageFoe+slashFx 지점 + projectile(마법사/궁수 직업) | focus 적 1체 | 384x384 | 110-140px | 320 |
| manashield | 마나 보호막 | shield | heroAct: sk.shield 분기, sparkle(home) 지점 | 영웅 | 384x384 | 130-160px | 450 |
| meteor | 별똥별 | aoe | heroAct: sk.aoe, targets=alive 전체, 각 foe damageFoe+slashFx 지점 | 살아있는 적 전체(각 적) | 512x512 | 170-220px | 480 |
| chainlightning | 번개 사슬 | aoe | heroAct: sk.aoe, targets=alive 전체, 각 foe damageFoe+slashFx 지점 | 살아있는 적 전체(각 적) | 512x512 | 170-220px | 480 |
| icespear | 얼음 창 | single | heroAct: targets=[focus], damageFoe+slashFx 지점 + projectile(마법사/궁수 직업) | focus 적 1체 | 384x384 | 110-140px | 320 |
| manaspring | 마나 샘 | shield | heroAct: sk.shield 분기, sparkle(home) 지점 | 영웅 | 384x384 | 130-160px | 450 |
| meteorshower | 유성우 | aoe | heroAct: sk.aoe, targets=alive 전체, 각 foe damageFoe+slashFx 지점 | 살아있는 적 전체(각 적) | 512x512 | 170-220px | 480 |
| shieldbash | 방패 강타 | single | heroAct: targets=[focus], damageFoe+slashFx 지점 + lunge(검사/수호자) | focus 적 1체 | 384x384 | 110-140px | 320 |
| tauntwall | 수호의 벽 | shield | heroAct: sk.shield 분기, sparkle(home) 지점 | 영웅 | 384x384 | 130-160px | 450 |
| holylight | 성스러운 빛 | heal | heroAct: sk.heal 분기, sparkle(home) 지점 | 영웅 | 384x384 | 120-150px | 450 |
| judgement | 심판 | aoe | heroAct: sk.aoe, targets=alive 전체, 각 foe damageFoe+slashFx 지점 | 살아있는 적 전체(각 적) | 512x512 | 170-220px | 480 |
| earthslam | 대지 강타 | aoe | heroAct: sk.aoe, targets=alive 전체, 각 foe damageFoe+slashFx 지점 | 살아있는 적 전체(각 적) | 512x512 | 170-220px | 480 |
| wallcharge | 성벽 돌진 | single | heroAct: targets=[focus], damageFoe+slashFx 지점 + lunge(검사/수호자) | focus 적 1체 | 384x384 | 110-140px | 320 |
| dawnprayer | 여명 기도 | heal | heroAct: sk.heal 분기, sparkle(home) 지점 | 영웅 | 384x384 | 120-150px | 450 |
| lighthousejudge | 등대 심판 | aoe | heroAct: sk.aoe, targets=alive 전체, 각 foe damageFoe+slashFx 지점 | 살아있는 적 전체(각 적) | 512x512 | 170-220px | 480 |
| multishot | 다중 사격 | aoe | heroAct: sk.aoe, targets=alive 전체, 각 foe damageFoe+slashFx 지점 | 살아있는 적 전체(각 적) | 512x512 | 170-220px | 480 |
| pierce | 관통 화살 | single | heroAct: targets=[focus], damageFoe+slashFx 지점 + projectile(마법사/궁수 직업) | focus 적 1체 | 384x384 | 110-140px | 320 |
| windstep | 바람 걸음 | heal | heroAct: sk.heal 분기, sparkle(home) 지점 | 영웅 | 384x384 | 120-150px | 450 |
| arrowrain | 화살비 | aoe | heroAct: sk.aoe, targets=alive 전체, 각 foe damageFoe+slashFx 지점 | 살아있는 적 전체(각 적) | 512x512 | 170-220px | 480 |
| rapidshot | 속사 | single | heroAct: targets=[focus], damageFoe+slashFx 지점 + projectile(마법사/궁수 직업) | focus 적 1체 | 384x384 | 110-140px | 320 |
| poisonarrow | 독화살 | single | heroAct: targets=[focus], damageFoe+slashFx 지점 + projectile(마법사/궁수 직업) | focus 적 1체 | 384x384 | 110-140px | 320 |
| snaretrap | 덫 설치 | heal | heroAct: sk.heal 분기, sparkle(home) 지점 | 영웅 | 384x384 | 120-150px | 450 |
| starsnipe | 별빛 저격 | single | heroAct: targets=[focus], damageFoe+slashFx 지점 + projectile(마법사/궁수 직업) | focus 적 1체 | 384x384 | 110-140px | 320 |
| comp-ria-heal | 리아 회복 | heal | compAct healer: wounded[0].ratio<기준(모드별 0.8/0.4/0.62) | 가장 상처 입은 아군(영웅/동료) | 384x384 | 120-150px | 450 |
| comp-ria-basic | 리아 원거리 기본공격 | projectile | compAct: 회복 조건 미충족 시 projectile(ria) | focus 적 1체 | 384x192 | 길이 84-110px | 이동 230/battleSpeed (현행) |
| comp-kai-single | 카이 단일 마법 | projectile | compAct: aoe 조건 미충족 | 적 1체 | 384x192 | 길이 84-110px | 이동 230/battleSpeed (현행) |
| comp-kai-aoe | 카이 광역 마법 | aoe | compAct: dps && alive>1 && acts%2==0 | 살아있는 적 전체 | 512x512 | 170-220px | 480 |
| comp-somi-buff | 솜이 공격 강화 | buff | compAct support: acts%(support?2:3)==1, partyAtkBuff +0.1(상한 0.3) | 영웅 위치(현행 sparkle 지점) | 384x384 | 120-150px | 450 |
| comp-somi-basic | 솜이 근접 기본공격 | single | compAct: 강화 조건 미충족 시 lunge | 적 1체 | 384x384 | 110-140px | 320 |
| basic-swordsman | 검사 기본공격 | single | heroAct skillId=basic && classId=swordsman (lunge) | focus 적 | 384x384 | 110-140px | 320 |
| basic-mage | 마법사 기본공격 | projectile | heroAct basic && mage (projectile) | focus 적 | 384x192 | 길이 84-110px | 이동 230/battleSpeed (현행) |
| basic-guardian | 수호자 기본공격 | single | heroAct basic && guardian (lunge) | focus 적 | 384x384 | 110-140px | 320 |
| basic-archer | 궁수 기본공격 | projectile | heroAct basic && archer (projectile) | focus 적 | 384x192 | 길이 84-110px | 이동 230/battleSpeed (현행) |
| hit-normal | 일반 적중 | hit | damageFoe 경유 실제 피해 && crit 아님 (hero/comp) | 피격 적 | 256x256 | 72-96px | 220 |
| hit-critical | 치명타 적중 | hit | calcDamage hit.crit==true 인 경우만 | 피격 적 | 256x256 | 72-96px | 220 |
| boss-warning | 보스 공격 예고 | ground | foeAct bigAttack(보스 && acts%3==0) 기존 원 r78 | 영웅 위치(현행 고정) | 512x512 | 156-220px | 420 |
| boss-impact | 보스 강공격 충격 | ground | foeAct bigAttack 적중 후 shockwave(110) 지점 | 피격 대상(영웅/동료) | 512x512 | 156-220px | 420 |
| hit-incoming | 아군 피격 | hit | foeAct 실제 피해 적용(회피 실패) | 영웅 또는 동료 | 256x256 | 72-96px | 220 |
| dodge | 회피 | dodge | foeAct !bigAttack && rng<dodgeChance, also hero basic vs assassin 25% | 회피한 아군/적 | 256x256 | 80-100px | 300 |
| foe-defeat | 몬스터 처치 | ground | killFoe (dead 가드로 1회) | 처치된 적 발밑 | 512x512 | 156-220px | 420 |
| shield-absorb | 보호막 흡수 | shieldhit | heroShield 흡수>0 (foeAct) 또는 foe.shield 흡수>0 (damageFoe) | 흡수한 영웅/적 | 256x256 | 96-120px | 300 |

## 3. 판정

- PASS(분석): 32 skill ID 대조, 동료 6·공통 12 기존 이벤트 존재 확인, 보호막/회복 오분류 방지 규칙 확인.
- NOT_TESTED: 실제 투명 에셋, 재생 품질, 성능, 실기기, Visual QA 점수.
- BLOCKED: 모바일 UI 후보 GitHub 등록(승인 카드 재발급 필요), VFX Gate 2 에셋 제작(ChatGPT, Gate 1 승인 후).
