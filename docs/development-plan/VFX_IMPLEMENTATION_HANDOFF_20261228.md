# 검과 룬 — B안 전체 디자인 통합 인계 / Muse (2026-12-28)

## 1. 작업 목표와 기준

기존 B안 그래픽을 통일하고, 필드 탐험·사방향 이동·동일 필드 조우·전투·메뉴를 유지한다. 저장소 https://github.com/Tomi-Peter/sword-rune 의 최신 main 관리 문서(AGENTS.md, DESIGN_SYSTEM.md, PROGRESS.md, BACKLOG.md, QA.md), develop, gh-pages 각각의 HEAD와 실제 빌드를 확인하고 작업 시작 SHA/버전을 기록한다. ChatGPT는 디자인 원본 제작·독립 QA, Muse는 현행 코드 분석·구현·개발자 QA, Tomi는 각 단계 승인권자다. 기존 진행 이력과 다른 에이전트의 동시 변경을 덮어쓰지 않는다.

## 2. 지금까지의 전체 디자인 원본과 상태

| 범위 | 원본 기준 | 다음 작업 |
|---|---|---|
| 가방 25 장비 아이콘+6 슬롯, HUD/메뉴 16 아이콘+12 컴포넌트 | r128 승인 원본: 538baca / c83c844, `art/b-bag-assets-v1` | 배포 적용 유지; 겹침/잘림/레이아웃만 QA |
| 적군 96 | 0bd1159, `art/b-enemy-assets-v1` | 기존 ID·원본·적 크기 유지 |
| 13지역 배경 + 114 오브젝트 | be0e544, `art/world-b-v1` | r129 적용 유지, 실제 13지역 회귀 |
| 물약 4 | [원본](https://github.com/Tomi-Peter/sword-rune/tree/b38b442e78d26873432bd8c6436cdaac2173f48d/art/potions-b-v1) | 기존 ID/쿨다운/사용·구매 및 원본 해시 유지 |
| 캐릭터 11 | [승인 원본](https://github.com/Tomi-Peter/sword-rune/tree/36c11f9f3a360a4f4ac2588634fefc1703b782a2/art/characters-b-v1) | G3·G4 구현 보고 및 현재 r132 배포본 반영 여부 확인; 남녀 외형 선택 별도 승인 |
| VFX 50 | [VFX_REFERENCE_20261228.md](VFX_REFERENCE_20261228.md), 6장 콘셉트 | G1 외형·기술 규격 승인 필요; 실제 투명 에셋 미제작 |

가방, HUD, 적, 필드, 물약 및 캐릭터 승인 원본은 재생성/재색상/크롭/대체/원본 압축 금지. 기존 manifest의 해시 대조, 기존 로딩·fallback·원본 표시 크기/레이어 계약 보존. 13개 지역, 96종 적군, 실제 ID, 114 오브젝트, 장비/경제/퀘스트/전직/저장/온라인 변경 금지. 캐릭터 11종(4직업×남녀+리아/카이/솜이), 420px 원본, 43프레임 런타임 베이크, 인간형/솜이 pivot 및 flip, 70/62/40px 표시 기준은 CHARACTER_ASSET_SPEC.md와 CHARACTER_PROTOTYPE_GATE3.md의 기존 승인 사항을 보존한다. 정식 외형 선택 UI와 저장 스키마는 APPEARANCE_SELECTION_PLAN.md 별도 승인 전 금지.

## 3. VFX 50종 구현 범위

- 검사: whirl, heavy, heal, dawnblade, chargeblade, swordwave, bloodoath, heavensword.
- 마법사: firering, frostbolt, manashield, meteor, chainlightning, icespear, manaspring, meteorshower.
- 수호자: shieldbash, tauntwall, holylight, judgement, earthslam, wallcharge, dawnprayer, lighthousejudge.
- 궁수: multishot, pierce, windstep, arrowrain, rapidshot, poisonarrow, snaretrap, starsnipe.
- 동료 6: 리아 회복·원거리 기본공격, 카이 단일·광역, 솜이 공격 강화·근접 기본공격.
- 공통 12: 검사/마법사/수호자/궁수 기본 공격 4, 일반 적중, 실제 치명타, 보스 공격 예고, 보스 강공격 충격, 아군 피격, 회피, 적 처치, 보호막 흡수.

기존 실제 이벤트와만 매핑한다. 32개 skill ID를 수정하지 않고 공통/동료 ID는 시각 전용으로 정의한다. `manaspring`과 `tauntwall`은 기존 보호막, `bloodoath`, `windstep`, `snaretrap`은 기존 체력 회복, `poisonarrow`는 현행 단일 피해(새 DoT 금지). 룬·광원·투사체 개수는 그림일 뿐 타격 횟수나 범위 변경 아님. 치명타는 실제 crit인 경우만, 보스 예고는 원래 위치/반경/시간 그대로, 회피에 피해 표현 금지, 실제 흡수량 양수 때 보호막 흡수, 적 처치 한 번. 동료 기존 조건·수치·최적 대상 선정 유지. 새 스킬/전투 로직/타격/보상/사운드 중복/타이밍 변경 금지.

## 4. 단계별 승인 게이트 (한 번에 승인하지 않는다)

1. **G1 분석 및 규격 승인 요청 — 지금 착수할 작업.** 최신 `phase1/src/data.ts`와 `main.ts`의 SKILLS, heroAct, compAct, foeAct, damageFoe, killFoe, projectile, slashFx, sparkle, burst, shockwave 및 현재 renderer/quality를 분석한다. 50종 기존 트리거/대상/이벤트 매핑, frame·크기·알파·blend·anchor·layer·duration·배속·리소스 예산·fallback을 설계한다. VFX_EFFECT_INVENTORY.md, VFX_ASSET_SPEC.md, VFX_EVENT_MAPPING.json 작성. 정적 콘셉트 외형/기술 규격 Tomi 승인 전 실제 에셋 제작 및 런타임 수정 금지.
2. **G2 실제 원본 제작·승인.** ChatGPT가 승인 규격에 맞춘 개별 투명 PNG/WebP 또는 승인 atlas/프레임, 원본 및 프리뷰, manifest(시각 ID·기존 트리거·파일·프레임·시간·앵커·blend·SHA-256·bytes)를 제작한다. 아트 브랜치 제안 art/b-vfx-assets-v1, README·정적 QA. 어두운 배경 포함 보드를 크롭하여 인게임 에셋으로 직접 사용 금지. Tomi 승인 전 Muse의 적용 금지.
3. **G3 독립 프로토타입.** 승인된 원본 잠금(50/50 매핑), 권장 prototype/b-vfx-v1 또는 격리 테스트 경로. 실제 전투 이벤트로 재생, 기존 데이터·저장 분리, 코드/원본 해시와 전후 화면·영상·자동 테스트 JSON·VFX_PROTOTYPE_QA.md 제출 후 승인 요청. 승인 전 운영 코드 통합 금지.
4. **G4 통합 후보.** 별도 Tomi 승인 후 develop 후보에서 렌더링에만 반영. 기존 이벤트 순서, await/projectile 타이밍, 피해·회복·보호막·MP·쿨다운·ATB·타깃·드롭·경제·세이브를 원본과 비교. VFX 종료·도망·지역 전환/승리/패배 시 모든 객체/타이머 해제, 저사양/prefetch/fallback 유지. 따로 승인한 UI 수정이나 캐릭터 후보와 구분해서 변경·회귀 QA. VFX_INTEGRATION_QA.md, 변경 파일, 후보 commit, 증거 제출. 운영 배포 전 승인 요청.
5. **G5 운영 배포·독립 실기기 재검증.** Tomi가 해당 후보 SHA에 명시적 승인한 경우에만 gh-pages 및 SW 변경, 롤백 SHA, 운영 URL·버전·해시 일치와 캐시 교체 확인. ChatGPT 독립 QA + Tomi 실제 모바일 검증 후만 VERIFIED. 미실행 NOT_TESTED.

## 5. 현재 별도 QA (선행 결함 및 회귀, VFX 단계와 독립)

- gh-pages r132 실제 커밋 0120869a9cbb0f2c0d8fd54afecc7661998d79b9, 당시 develop 헤드 2aece0c84ff797f6aee03db26034438608fe6a67. 최신 헤드 및 Muse 로컬 후보와의 일치 여부 다시 확인하고 승인 카드 만료로 미푸시된 작업은 재승인/재푸시 후 SHA 제출. 실제 배포가 된 부분을 재배포하지 않는다.
- 기존 r131 개발자 배경/HUD/스킬 회귀 PASS 보고, 독립 검증 미완료. R01 긴 직업명 재화 겹침·잘림, R07 13지역(특히 storm/temple) 원본 로딩 및 종횡비를 최신 후보에서 냉시작·캐시로 재검증. 이전 실패를 은폐하거나 해소된 항목을 근거 없이 재오픈하지 않는다.
- 사용자 r132 후보 캡처의 캐릭터 이름표 얼굴 가림, 왼쪽 공백/장착 장비 우측 집중, 경험치(1,224,374/702,993) 과다 표기, 검사 캐릭터 새싹 지팡이 장착은 원인 조사한다. 이름표를 얼굴 밖으로 이동·모바일 장비 그리드 공간 활용, 기존 원본/장비·스탯·직업 유지. 경험치·장비 정책은 게임 공식/허용 규칙 확인 후 결함인 경우에만 별도 승인·수정. 캡처에 없는 문제 추정 금지.
- HUD와 버튼 가독성: 재화·이름·HP/MP·레벨·미니맵·턴 순서·스킬·물약·하단 탐험 버튼 겹침, 우측/상단 잘림 0. MP 부족 및 쿨다운 표시/실제 클릭 차단 일치. 전투 가방 및 메뉴 포함.

## 6. 필수 검증 및 완료 기준

- VFX 32/32 + 동료 6/6 + 공통 12/12 = 50/50 검증표(이벤트/발동 조건/대상/시각/재생·종료/실제 결과/해시). 모든 승인 원본 100% 일치, 누락/잘못된 매핑/중복 재생 0.
- 320·360·390·412·430px 세로 및 가로, 13지역, 일반·복수·정예·보스, 0~3 동료, 4직업, 1×·3× 자동/수동, 고·저품질. 모든 조작 정상, 실기기 및 모바일 캡처·영상 포함. HUD/이름표/HP/피해수치/터치영역 가림·잘림·가로 overflow 없는지 증거 확인. 실제 정상 HP 전투 30회 이상, 자동 1×/3× 각각 10분 목표(규격 단계에서 합의), 약화 테스트는 별도 스모크로 표기.
- 피해·회복·MP·확률·타깃·쿨다운·전투/이동·보상·저장 전후 회귀 0. 성능 기준 빌드 대비 FPS, 메모리/텍스처·객체 수·로딩/요청 측정; 지속 누수/실패/콘솔 오류 0. Visual QA 85점 이상 및 미해결 P0/P1 0. 미검증 항목을 PASS로 기록하지 않는다.
- 원본/manifest/문서/테스트 코드/결과 JSON/전후 스크린샷과 영상은 GitHub에 등록. 바이너리 직접 등록이 막히면 파일 해시·위치·대체 접근 링크와 사유를 명시하고 등록완료로 표시하지 않는다. main PROGRESS에 기준·승인 범위·변경 파일·커밋·상태(PASS/FAIL/BLOCKED/NOT_TESTED)·누락·다음 단계 기록. QA/BACKLOG 기존 ID 보존.

**현재 작업 지시: VFX G1 인벤토리와 기술 규격 분석만 진행하고 사용자 승인 요청. 기존 r132/캐릭터/별도 모바일 UI 후보는 신규 VFX와 분리해 상태·증거만 확인. 이 프롬프트는 새 에셋 적용·게임 코드 통합·운영 배포 승인 아니다.**
