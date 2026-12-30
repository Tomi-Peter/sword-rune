# Sword & Rune — 스토리 몬스터 5종 디자인 및 경량화·코딩 충돌 방지 명세
2026-12-31 KST · 기획/아트 초안 · 실제 구현/병합/배포 미착수

## 1. 방향 및 승인 범위
사용자가 승인한 스토리보드 v2의 핵심 방향(꺼진 등대에서 룬의 흔적을 따라가는 토미·솜이·리아·카이의 모험)을 따른다. 사용자는 스토리 전용 몬스터 디자인 착수를 요청했다. 신규 몬스터 아트 5종을 제안하되 기존 96종 B안 적군 아트와 지역 보스, 전투/밸런스/지도/서버/세이브 계약을 보존한다.

**권장 구현은 첫 단계에서 새 몬스터 전투 엔진이나 중복 보스가 아닌, 기존 몬스터 템플릿을 대상으로 한 장면별 신규 스토리 전용 외형(Presentation Variant)이다.** 실제 게임에서 새 모습은 나타나지만 원래 몬스터의 기초 ID·HP·ATK·DEF·보상·전투 패턴·지역 클리어 권위는 유지한다. 스토리 전용 외형은 일반 필드/반복 사냥에 기본적으로 섞이지 않는다. 이름은 해당 장면에서만 별칭으로 사용하고 기존 도감/보스 이름은 바꾸지 않는다. 별개의 전투 개체, 신규 능력치/패턴, 신규 필드 보스 추가를 원하는 경우 2차 범위로 별도 설계·승인한다.

원본 v2에서는 SC020/030에 추가 전투가 없으므로 이 두 몬스터는 아트 후보 및 향후 확장 슬롯으로 설계한다. v2의 기존 리아/카이 합류 장면에 무조건 싸움을 끼워 넣지 않는다. 실제 별도 아트 활성 장면을 확정할 때 두 파일의 버전 및 장면 데이터 매핑을 맞춘다.

## 2. 원본 아트와 코드 근거
- 기존 [enemies-b-v1 manifest, 0bd1159e1a0a73d212dd2307a487a4b5322e319b](https://github.com/Tomi-Peter/sword-rune/blob/0bd1159e1a0a73d212dd2307a487a4b5322e319b/art/enemies-b-v1/manifest.json): 96종(일반81/보스15), 원본 PNG RGBA. 실제 [이끼 슬라임](https://github.com/Tomi-Peter/sword-rune/blob/0bd1159e1a0a73d212dd2307a487a4b5322e319b/art/enemies-b-v1/sprites/slime.png), [숲의 고대 엔트](https://github.com/Tomi-Peter/sword-rune/blob/0bd1159e1a0a73d212dd2307a487a4b5322e319b/art/enemies-b-v1/sprites/forestBoss.png), [협곡의 룬 거신](https://github.com/Tomi-Peter/sword-rune/blob/0bd1159e1a0a73d212dd2307a487a4b5322e319b/art/enemies-b-v1/sprites/canyonBoss.png) 픽셀 원본을 읽어 시각 기준으로 확인했다. 원본 바이트는 수정·압축·교체하지 않는다.
- 코드 정적 분석 기준: [PR #36 HEAD 3fd5c432775afd9189d4de73baa695ac24d501fc](https://github.com/Tomi-Peter/sword-rune/tree/3fd5c432775afd9189d4de73baa695ac24d501fc/phase1), Draft 기준이며 운영 승인 후보와 동일하다고 가정하지 않는다. 구현 시작 전 최신 승인 SHA 확인 및 main AGENTS/QA preflight.
- [b-assets.ts](https://github.com/Tomi-Peter/sword-rune/blob/3fd5c432775afd9189d4de73baa695ac24d501fc/phase1/src/b-assets.ts), [main.ts](https://github.com/Tomi-Peter/sword-rune/blob/3fd5c432775afd9189d4de73baa695ac24d501fc/phase1/src/main.ts), [data.ts](https://github.com/Tomi-Peter/sword-rune/blob/3fd5c432775afd9189d4de73baa695ac24d501fc/phase1/src/data.ts), [AGENTS.md](https://github.com/Tomi-Peter/sword-rune/blob/main/AGENTS.md), [QA.md](https://github.com/Tomi-Peter/sword-rune/blob/main/docs/development-plan/QA.md).
- 기존 Production Freeze(30698300)와 배포 브랜치/후보를 수정하지 않는다.

## 3. 몬스터 디자인 카드

| 아트 ID(제안) | 디자인 | 실제 서사 매핑 | 기초 템플릿/보존 조건 |
|---|---|---|---|
| story-rift-slime | 이끼가 검게 물든 짙은 녹색 젤, 황금 눈, 균열 보랏빛 속 작은 룬 파편. 귀여움보다 적대적이고 작은 위협. | SC001, 초원 첫 전투 튜토리얼 | `slime` Lv1, 기존 첫 NPC/사냥 카운터/정산 그대로. 정상 이끼 슬라임 그래픽은 유지. |
| story-rune-ent | 뒤틀린 나무뿌리·부러진 수관·흉갑의 금보라 균열 룬, 비대칭 뿌리 주먹. | SC010 실제 숲 보스 첫 전투에서 한정된 연출 | `forestBoss` Lv13, 본래 숲 클리어와 사막 해금만. "룬에 잠식된 엔트"는 스토리 별칭. |
| story-forgotten-knight | 낡은 흑철 갑옷, 주황 룬이 새겨진 손상 방패, 청색 천과 짧은 검, 텅 빈 투구. | Lv20 사막과 룬 흔적 연결용 향후 아트 슬롯 | 사막 유적 해골병 `desertSkeleton` 등 기존 템플릿 후보. SC020 리아 합류에 새 전투 필수화 금지. |
| story-rift-tracker | 날렵한 네 발 그림자 야수, 흑요석과 청보라 룬 각질, 갈라진 뿔. 실제 작은 화면에서도 실루엣 차별. | Lv30 카이의 단서 및 설원 탐험 향후 슬롯 | `snowWolf` 등 후보. SC030 탑/신규 지역/유료 영입 조건 변경 없음. |
| story-rift-watcher | 길쭉하고 중후한 고대 수호자, 검푸른 석갑과 청동 금테, 비대칭 투구·갈라진 가슴 코어. | SC050/post 기존 협곡 보스 첫 실제 승리 직후 서사의 하이라이트 | `canyonBoss` Lv54, "균열의 감시자"는 첫 챕터에서 토미가 보게 되는 모습의 스토리 명칭. 실제 협곡 거신 권한 그대로, 황혼 폐허 Lv60 선행 보존. |

5종 모두 동일한 부서진 룬의 금·보라 계열 포인트를 공유하되, 실루엣·체형·재질은 각각 뚜렷하게 다르게 한다. 기존 게임의 painterly 2.5D RPG 화풍/사선 정면 시점/왜곡된 몬스터 비례 유지. 실제 게임에서 새 스토리 외형을 보는 장면이 확정되기 전 일반 96종을 교체하지 않는다.

## 4. 실제 발견된 코딩 충돌 및 권장 처리

| 이슈 | 고정 후보 근거 | 방어 |
|---|---|---|
| 글로벌 몬스터 목록 오염 | main.ts L1935 일반 필드 자동 생성, L2247 방치 보상 대상 평균, L2401 오프라인 경로, L4117–4121 탑, L4166 보상/도전, L5596–5603 무한 심연 등이 Object.values(MONSTERS) 사용 | 기존 MONSTERS에 5종을 무작정 복제 등록하면 경제/콘텐츠 구성 변화 위험. 별도 story presentation manifest로 관리. 초기 단계의 baseMonsterId만 기존 객체 사용. |
| 신규 보스가 지역 클리어로 처리 | main.ts L6494–6506에서 field boss 및 regionId 조건으로 clearedBosses[regionId]를 true 처리 | SC010/050은 실제 정식 지역 보스 ID 유지. 추가 독립 스토리 보스를 field boss로 스폰 금지. 훗날 별도 전투 도입 시 실제 REGIONS[].bossId 일치 권위 검사/전용 정산 분리 필요. |
| 전투·필드 이미지 키 충돌 | main.ts L1196–1204 makeMonsterChar는 bEnemyTextureKey(def.id) 사용, L1347/L1359 필드 및 전투 스왑 | 별도의 story texture key, encounter-scoped override; 원래 enemy:slime 등의 registry key를 덮어쓰지 않는다. 대상 field sprite와 battle sprite 모두 같은 artRef 사용. 스토리 asset 오류 시 발동 대기/skip 또는 원본 기본 외형으로 기능 유지하고 실패 보고(시각 PASS 금지). |
| 기존 에셋 원본/팩 위반 | b-assets.ts B안 원본 PNG 보존 계약, 기존 B_ASSET_PACKS와 asset fallback | 기존 96장/팩 바이트·경로·해시 불변. 신규 WebP 별도 manifest/고정 SHA와 같은 후보 self-hosting. 원본 PNG 마스터와 승인된 runtime WebP 모두 별도 보존. |
| 텍스처 로더 경쟁 | main.ts L1206–1213 Phaser global COMPLETE/R07, L1435–1450 지역 및 이웃 지연 로딩 | 기존 serialize queue 재사용. 신규 5종을 초기 패키지/HUD 게이트에 포함하지 않음. 장면 대상 1종만 idle 또는 해당 지역에서 필요 시 로딩. 중복 요청 dedupe. 완료 콜백이 현재 씬/전투 세대와 일치할 때만 표시. |
| 메모리 및 애니메이션 팽창 | main.ts L1174–1195 makeChar/playChar, 지연 상태 프레임 생성. L1386–1433 지역 texture eviction은 MONSTERS만 순회 | 신규 키도 별도의 생명주기/ref 등록 필요. 현재 화면·진행 전투 프레임 참조 중 제거 금지; 안전 종료/이탈 후 파생 프레임 포함 해제. 기존 애니메이션 재사용, 별도 스프라이트시트·영상 금지. |
| 저장/중복 보상 | 기존 v2 씬 진행/일회성 튜토리얼·보스 정산 계약 | storyProgress key와 base boss authority 분리; 신규 artRef는 일시 표현값. 저장에는 필요한 scene/receipt만, 이미지 바이트/대규모 JSON 넣지 않음. normal/skip/reload 뒤 스토리 재연출이 일반 보상을 또 주면 FAIL. |
| UI/Phase B 범위 충돌 | AGENTS.md 디자인 계약·QA.md | 기존 HUD/모달/가방/지도/화면 규격 변경 0. 별도 후보 브랜치 및 승인된 SHA, 병렬 같은 파일 편집 금지. 현재 기능 QA와 신규 시각 QA는 분리. |

**정적 결론:** 단순 아트 추가만으로 게임에 전혀 영향이 없다는 의미는 아니다. 전역 목록 등록과 field boss 경로를 그대로 쓰는 경우 실제 위험이 확인되었다. 별도 표시 레지스트리/씬 매핑 방식이면 기존 도메인 계산·전투 엔진을 유지하며 영향 범위를 줄일 수 있으나, 실제 검증 전까지 조건부 PASS다.

## 5. 경량화 제안 (측정 전 목표, 확정 예산 아님)
| 유형 | 원본 마스터 | 런타임 후보 최대 한 변 | 런타임 파일 크기 목표 |
|---|---|---:|---:|
| 균열 슬라임 | 승인된 투명 PNG | 256px | 45KB 이하 |
| 잊힌 룬 기사 | 승인된 투명 PNG | 256px | 45KB 이하 |
| 균열 추적자 | 승인된 투명 PNG | 256px | 45KB 이하 |
| 룬에 잠식된 엔트 | 승인된 투명 PNG | 384px | 80KB 이하 |
| 균열의 감시자 | 승인된 투명 PNG | 384px | 80KB 이하 |

- 다섯 런타임 파일 합계 목표 295KB 이하(대략 300KB). 타이틀/첫 필드 기본 로딩에서 추가 바이트 목표 0; 스토리 상황에서 필요한 1종만 lazy load. 초원 첫 컷에서 슬라임 아트 필요 시 그때 다운로드하므로 신규 장면 착수 이후에는 최대 45KB가 추가될 수 있다.
- 투명 WebP(알파 유지) 후보. 충분히 작은 경우 lossless 우선, 용량이 큰 경우 near-lossless 등 승인 가능한 품질 수준으로 시험; 기존 B안 원본 96장의 압축은 절대 하지 않는다. 승인 신규 원본 파일·런타임 파생 파일 각각 SHA-256/bytes/dimensions/alpha.
- 원본과 실제 CSS 표시 크기에서 텍스처 디테일·알파 경계·룬 시인성 비교. 1x/2x/3x 및 360×674/360×730 실측. 선명도가 부족하면 크기/예산 재검토(임의 품질 저하 금지).
- 네이티브 텍스처 RGBA 상한 단순 계산: (3×256²+2×384²)×4 = 1,966,080 bytes(약 1.875 MiB). 파일 압축 크기와 GPU/RAM 비용은 다르다. 실제 Phaser 애니메이션 파생 프레임·로드 버퍼·mipmap·메모리 오버헤드는 별도 추가되므로 실측 필요.
- 새 5종을 base64로 main JS에 삽입하지 않음. 개별 WebP 또는 기존 로더와 호환되는 별도 작은 story pack, URL/manifest 기반 지역별 캐시. 필요한 장면 하나만 로드하고 사용 후 참조 보호 해제. 네트워크·cold/warm·저사양 성능은 같은 SHA/동일 조건에서 측정.
- 컨셉 이미지는 미승인 검토 자료이며, 아래 개별 투명 WebP 초안을 실제 제작·측정했다. 신규 아트의 인게임 시각·타이밍·성능 승인은 별도다.

## 6. 최소 예상 구현 범위(승인 이후)
- 새 story monster presentation manifest 및 신규 art 폴더(기존 asset root 원본 변경 금지).
- story 씬 러너의 sceneId/encounter artRef 바인딩. 기존 v2 스토리 라인의 기능/조건/보상 의미 보존; 스토리 외형 별칭만 명시적 사용자 승인 후 반영. SC020/030 추가 전투 금지.
- main.ts 기존 필드 POI→battle presentation resolver + 기존 로더 이벤트/정리 호출에 필요한 최소 변경. 별도 전투 엔진/새 스킬/AI/보상/월드 생성 금지.
- 기존 data.ts/domain.ts MONSTERS/REGIONS/일반 드랍 수치 보존. 기존 기존 스토리 v2의 동료 unlock 변경 계약은 별도 적용/검증. 새 몬스터만을 이유로 domain.ts의 기존 규칙을 리팩터링하지 않는다.
- 후보 테스트 추가, 기존 QA 이슈/회귀 기준 유지. 필요 조건을 충족하지 못할 경우 구현 담당이 먼저 차단 사유를 제출한다.

## 7. QA 게이트
1. Asset: 오리지널 96종 해시 전부 불변; 신규 5종 각 마스터/실제 표시 파일 승인 해시·용량·투명도 검증, 실제 currentSrc/texture key 일치.
2. 기능: 스토리 대상 외형 on/off, 일반 사냥·재방문·skip·이미 클리어·다중 레벨업·reload에서 올바른 기본/스토리 외형. 실제 slime 사냥 카운터, forest 및 canyon 최초 클리어/주변 지역 해금 정확, 도전/다른 적에 전용 보상·외형 유출 없음.
3. 회귀: 일반 XP/골드/정수/드랍/방치 보상/타워/무한 심연/보스 스테이터스·HP·패턴·스케일 비교 동일. 기존 v2 승인 동료 변화는 별도 계획에 따라 측정.
4. 모바일: AGENTS 우선 360×674/360×730, 추가 7뷰포트 총 9개, 실제 조작/회전/이동/전투, 적 잘림·가림·콘솔 오류 0. sprite 대비·적 크기·atlas crop 알파 품질. 기존 디자인 Freeze 위반 0.
5. 성능: 동일 후보의 story off vs on, 신규 전용 아트 전송량, 최초 로딩 증가, 지역 최초 사용 순간 decode/프레임 시간/텍스처 수, 지역 이동 반복 메모리 plateau. 기존 성능 예산을 임의 승인하지 않는다. 미실행은 NOT_TESTED.
6. 기존 QA T01~66, 기존 단위 테스트/guard capture/self tests와 독립 QA 절차 유지. 고정 source/package SHA·실행 URL·동일 조건 비교캡처·실기기·콘솔/성능/정산 로그 제출. FAIL이나 필수 NOT_TESTED가 남으면 HOLD. Tomi 승인 전 병합·배포 금지.

## 8. 현재 판정
- 신규 디자인 작업: 5종 컨셉 제작 및 개별 PNG/WebP 초안 분리·용량 측정 완료. 시각 승인·인게임 서빙/실제 표시 해시·프레임 성능 미검증.
- 코드 충돌: 정적 검토 완료. **격리된 표시 변형 설계 조건부 PASS**.
- 실제 전투 개체 추가·새 보스·지역 맵/전직/제작 패턴 등: 미착수/범위 제외.
- 로컬 파일 경량화: 크기 제안 목표 5/5 PASS. 실제 빌드·단위·브라우저·실기기·성능: **NOT_TESTED**. 기존 코딩·PR·Production Freeze·운영 배포는 변경 없음.


## 9. 실제 아트 초안 용량 실측

| 신규 아트 | WebP dimensions | 파일 bytes |
|---|---|---:|
| 균열 슬라임 | 256×235 | 22,700 |
| 룬에 잠식된 엔트 | 384×342 | 56,624 |
| 잊힌 룬 기사 | 256×246 | 23,810 |
| 균열의 추적자 | 256×205 | 23,322 |
| 균열의 감시자 | 377×384 | 54,612 |
| **합계** | 5종 | **181,068 bytes** |

개별 초안은 생성 컨셉 시트에서 실루엣 경계와 여백을 확인해 PNG로 잘라낸 뒤 alpha 보존 WebP(quality 90, alpha-quality 100 요청)로 크기 변환했다. 5/5 제안 파일 용량 기준을 충족했으며 실제 alpha 존재·최대 불투명 영역 여백 및 개별 SHA-256을 로컬 확인했다. 원래 컨셉 시트(1536×1024)와 PNG master는 별도 유지. 실제 파일 합계는 약 181.1KB(176.8KiB), 단순 디코드 RGBA 합계 약 1.72MiB(애니메이션 파생 프레임 및 실제 런타임 오버헤드 미포함). 초안 합성 프리뷰는 인게임 렌더링이나 승인 증거가 아니다. ZIP의 runtime/만 향후 후보 런타임 대상이고, concept-sheet.png/masters/preview.png는 제작·검토 자료다. 신규 에셋의 B안 원본 대비 화풍·실제 표시·시각 품질은 사용자/독립 QA 승인 전 미확정. 일반 원본 96종에는 어떠한 파일 작업도 하지 않았다.
