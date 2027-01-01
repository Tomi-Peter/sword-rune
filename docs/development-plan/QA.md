# QA — 현재 이슈 레지스트리 및 검증 진입점
기준: 2026-12-27, main 문서 정리 시점. 새로운 상태를 판정하지 않고 이전 QA 기록을 정리한 인덱스다. **구현 상태·담당·우선순위의 단일 기준은 [BACKLOG.md](./BACKLOG.md)**; [PROGRESS.md](./PROGRESS.md)는 작업/배포 이력. QA의 실제 근거·테스트 조건·PASS/FAIL/NOT_TESTED는 링크한 원문에서 유지한다. 구현자 자체 테스트와 독립 실제 플레이/실기기 검증을 구별한다. Phase 7 출시 판정은 기존대로 BLOCKED이며 정리 자체로 완료 상태를 변경하지 않는다.

## 1. 상세 QA 근거 및 테스트 문서
| 문서 | 범위 |
|---|---|
| [QA_HISTORY_20261227.md](./qa/reports/QA_HISTORY_20261227.md) | 이전 QA.md 전체 기록(RUN-001~008, Muse·ChatGPT·Antigravity 등), 최초 QA-001~021, T01~38, 후속 검증·수정 이력 |
| [QA_MOBILE_PLAYTEST_20261227.md](./qa/reports/QA_MOBILE_PLAYTEST_20261227.md) | QA-022~031, T39~54: 초기화·전투/펫·자동 이동·지역 이동·모바일·방치·HUD |
| [QA_MOBILE_REGRESSION_20261227.md](./qa/reports/QA_MOBILE_REGRESSION_20261227.md) | QA-032~035, T55~61: 팝업/가방·UI/UX·파티 상태·콜백·라이프사이클·PWA |
| [QA_CLASS_ADVANCEMENT_20261227.md](./qa/reports/QA_CLASS_ADVANCEMENT_20261227.md) | QA-036~040, T62~66: 직업·전직 및 상세 A~G 구현 범위 |
| [QA_REPEAT_PLAYTEST_20261227.md](./qa/reports/QA_REPEAT_PLAYTEST_20261227.md) | 버드의 반복 부분 기능 실플레이 및 관찰; 전체 독립 완주/실기기는 미검증 |
| [QA_GAMEPLAY_BALANCE_20261227.md](./qa/reports/QA_GAMEPLAY_BALANCE_20261227.md) | QA-041: Lv.40 전직 이후 한 방 처치, 성장·난이도 QA(T30/T31 확장) |
| [QA_FULL_AUDIT_20261227_R105.md](./qa/reports/QA_FULL_AUDIT_20261227_R105.md) | r104→r107 독립 전체 감사: ISS-01(QA-042)·ISS-03~05, A/B/D/E표 |
| [QA_FIELD_BATTLE_RENDERING_20261228.md](./qa/reports/QA_FIELD_BATTLE_RENDERING_20261228.md) | 2026-12-28 별바다 해구 필드·전투·HUD 사용자 캡처 관찰, 기존 QA-023/002/008/009/019~021/029/032~035 연결, R01~R11·5단계 구현·완료 수용 기준·실행 매트릭스; 최신 런타임 재현 NOT_TESTED |
| [QA034_R137_CHARACTER_MOBILE_STABILIZATION_20261229.md](./qa/QA034_R137_CHARACTER_MOBILE_STABILIZATION_20261229.md) | 2026-12-29 r137 실기기 캡처 후속: 캐릭터 메뉴 모바일 안정화 C-01~09, 선행 조건 UX 및 148개 이동 회귀; 사용자 실제 viewport 360×674 / 360×730 우선 필수, 390×844 회귀; 구현·검증 전 TODO / NOT_TESTED |
| [SKILL_TREE_REFERENCE_20261227.md](./SKILL_TREE_REFERENCE_20261227.md) | 스킬·스킬트리 진단 D-01~D-16, 아이콘/프레임, 대안 5종·결정 항목 |
| [MOBILE_UI_UX_REFERENCE.md](./MOBILE_UI_UX_REFERENCE.md) | 모바일 디자인 규격·수치 기준·전체 화면 수용 조건 |
| [ROADMAP.md](./ROADMAP.md) | Phase별 실행 순서·소유권·출시 단계 |

## 2. QA 이슈 목록(동일 ID는 한 행만 유지)
아래는 기존 및 신규 42개 ID의 탐색용 요약이다. 완료 상태/담당·우선순위 판단은 BACKLOG 및 연결 보고서의 최신 실행 근거를 따른다. 이전 빌드 발견을 최신 FAIL로 단정하지 않는다. 표의 근거 그룹 H=QA_HISTORY, M=QA_MOBILE_PLAYTEST, R=QA_MOBILE_REGRESSION, C=QA_CLASS_ADVANCEMENT(위 문서 링크).
| QA ID | 이슈 범위 | 상세 근거 |
|---|---|---|
| QA-001 | 저장 롤백/최신 저장 경합 | H |
| QA-002 | 전투 카메라/화면 밖 적 | H  / [2026-12-28 필드·전투 재검증](./qa/reports/QA_FIELD_BATTLE_RENDERING_20261228.md) |
| QA-003 | 일반 승리 팝업으로 자동 사냥 중단 | H |
| QA-004 | 방치 보상 산정/화면·저장 불일치 | H |
| QA-005 | 개발자 기능 노출 | H |
| QA-006 | 초기화 위험 표시/확인 | H, RUN-008 추가 관찰 |
| QA-007 | 초기 HP 값 불일치 | H |
| QA-008 | 텍스처 흐림 | H |
| QA-009 | 스프라이트 잔상/발·그림자 | H |
| QA-010 | 긴 메뉴, 잠금·내비 상태 | H |
| QA-011 | 퀘스트 HUD 클릭/자동 이동 | H |
| QA-012 | 프리셋 포인트 소비 확인 | H, C |
| QA-013 | 심연 던전 반복 재입장/마무리 | H |
| QA-014 | 수동 플레이와 전략적 선택 | H |
| QA-015 | 협동 입장/파티 조건 | H |
| QA-016 | 시뮬레이션 보상 및 성장 우회 | H |
| QA-017 | 실제 온라인 협동과 시뮬레이션 구분 | H |
| QA-018 | Escape/모달 접근성 | H, RUN-008 회귀 |
| QA-019 | 탐험 이름표·스프라이트 겹침 | H, RUN-008·R(원격 아바타) 추가 관찰 |
| QA-020 | 세로 캔버스 비율 | H, R; RUN-008 부분 PASS |
| QA-021 | 버튼 대비·크기·접근성 | H, RUN-008 잔여 |
| QA-022 | 초기화 후 던전 잔류 | M |
| QA-023 | 전투 HP·이름표·텍스트·버튼 가림 | M, H RUN-008 회귀, R 사용자 심연 전투 캡처; **r81 IMPLEMENTED** 공격 순서 축소·투명, 전투 토스트 하단 이동, 배너 축소, 스킬 버튼 텍스트 잘림 수정, 재검증 대기; [버드 독립 관찰](./qa/reports/QA_BROWSER_PLAYTEST_20261227_BIRD.md): 황혼 폐허 전투 이름·HP 가림 1회/1회, S3/P2 제안, 스크린샷 없음·원인 미확인. 기존 구현 기록과 별도, 추가 재검증 필요  / **2026-12-28 별바다 해구 Lv124 사용자 캡처 Visual QA FAIL; 재현/수정/독립 실제 기기 QA 대기**: [필드·전투 상세 수용 기준](./qa/reports/QA_FIELD_BATTLE_RENDERING_20261228.md) R01~R11, 기존 기록 보존. / **2026-12-29 전투 HUD·지역 레벨 후속 H01~H07**: [상세 QA](./qa/reports/QA_FIELD_BATTLE_RENDERING_20261228.md), H01 사용자 캡처 FAIL; 최신 재현/수정/검증 NOT_TESTED. |
| QA-024 | 펫/동료 이동 방향 | M |
| QA-025 | 펫 실제 전투 참여 및 역할 | M |
| QA-026 | 목적지 도착 후 대기/입력권 | M |
| QA-027 | 이동 퀘스트 중 강제 전투 | M |
| QA-028 | 지도·지역 이동과 퀘스트 분리, 월드/지역/미니맵 디자인·조작성 | M; **P1 IMPLEMENTED r75, 재검증 대기** — 실폰 지도 색띠/장식원·목적지 식별·이동 CTA 미노출, [규격 제4.1절](./MOBILE_UI_UX_REFERENCE.md) T49/T50 확장 / **2026-12-29 전투 HUD·지역 레벨 후속 H01~H07**: [상세 QA](./qa/reports/QA_FIELD_BATTLE_RENDERING_20261228.md), H01 사용자 캡처 FAIL; 최신 재현/수정/검증 NOT_TESTED. |
| QA-029 | 전체 모바일 UI 크기·정보 밀도 | M  / [2026-12-28 필드·전투 재검증](./qa/reports/QA_FIELD_BATTLE_RENDERING_20261228.md) / **2026-12-29 전투 HUD·지역 레벨 후속 H01~H07**: [상세 QA](./qa/reports/QA_FIELD_BATTLE_RENDERING_20261228.md), H01 사용자 캡처 FAIL; 최신 재현/수정/검증 NOT_TESTED. |
| QA-030 | 방치 보상 수령 응답 및 중복 처리 | M |
| QA-031 | 골드 HUD/가방 표시 불일치 | M |
| QA-032 | 과도한 승리 모달 높이 | R, H RUN-008 부분 PASS |
| QA-033 | 메뉴/가방 정보 밀도·스크롤·빈 목록·아이템 식별성 | R, H RUN-008 PARTIAL PASS; **P1 IMPLEMENTED r75, 재검증 대기** — 55개 실폰 가로 잘림/혼잡/아이콘 구별 FAIL, T56 확장 ([규격 제3.1/8.3절](./MOBILE_UI_UX_REFERENCE.md))  / **2026-12-28 사용자 최신 가방 캡처: Visual QA FAIL** (빌드 미확인; 기존 아이콘·두꺼운 프레임/그림자·장비명 대비 저하), [DESIGN_SYSTEM §0.2](DESIGN_SYSTEM.md) 가방 독립 프로토타입 85점 이상 및 핵심 위반 0, Tomi 승인 전 통합/배포 BLOCKED. 독립 프로토타입 NOT_TESTED. **r128 후속:** Tomi 승인 후 원본 가방 31+HUD/메뉴 28+적군 96 운영 통합/배포 IMPLEMENTED, qa_r128 5개 해상도 FAIL 0; 독립 QA/실기기 재검증 대기. **r129 후속:** Tomi 승인 후 B안 지역 배경 13+오브젝트 114 운영 통합/배포 IMPLEMENTED, qa_r129 13지역 이동·배경/장식/POI 교체 FAIL 0; 독립 QA/실기기 재검증 대기. **물약 4종 후속:** 등록 원본 SHA 4/4 일치, 가방/필터/상세/퀵슬롯 동일 에셋, qa_potions_b 전후 4개 해상도 FAIL 0, develop 7bd245c4 후보·배포 금지·승인 대기. **추가 사용자 캡처 2026-12-28:** 목록과 상·하단 조작 영역 분리 필요, Visual QA FAIL/재현 NOT_TESTED. [가방 스크롤 수정 인계](./qa/reports/QA_BAG_SCROLL_20261228.md) |
| QA-034 | 전투 중 상태 변경/중복 스프라이트 및 버튼 잠금 | R, H RUN-008 PARTIAL PASS; 사용자 모바일 심연 3층 토미 Lv.41/Lv.1 동시 표시 회귀(P1)  / [2026-12-28 필드·전투 재검증](./qa/reports/QA_FIELD_BATTLE_RENDERING_20261228.md)  / [r137 캐릭터 메뉴 후속 C-01~09](./qa/QA034_R137_CHARACTER_MOBILE_STABILIZATION_20261229.md) (TODO / NOT_TESTED; 이전 이력 유지) |
| QA-035 | 전투 종료 지연 콜백/상태 경쟁 | R |
| QA-036 | 직업·전직·프리셋 과밀 및 스크롤 | C; **r81 IMPLEMENTED** 텍스트 간결화·패널 내용 높이·전투 안내 정책 문구 수정, 재검증 대기 |
| QA-037 | 전직/특화 잠금 UI와 실제 가드 | C |
| QA-038 | 직업 전환 및 SP·패시브 정합성 후보 | C |
| QA-039 | 2차 전직 이름 표시 소스 후보 | C |
| QA-040 | 전직/프리셋 예상 소비·변경 상세 | C |
| QA-041 | Lv.40 전직 후 한 방 처치·도전 난이도 부족; Lv.42 강화 후 전투력 27,110 및 전직 과속·숫자 중심 성장 보고 (r74 기존 계산 보존, r76 경험치 보정 IMPLEMENTED·독립 재검증 대기, 성장 페이싱 추가 검증 TODO / Phase 8 신규 전직 최소 Lv50·100 사용자 지정; r77 전직 레퍼런스 검토로 기존 Lv5/10 유지+Lv50/100 각성 티어 분리 결정, 각성 예고 UI IMPLEMENTED·독립 재검증 대기; r78 사용자 지정 지역 권장 레벨 10/20/30/40/50/60 허들+몬스터/보스/경험치/장비 스케일링 IMPLEMENTED·독립 재검증 대기) | [밸런스 보고서](./qa/reports/QA_GAMEPLAY_BALANCE_20261227.md) |
| QA-042 | 오프라인 자동사냥 정산 창을 닫기(✕)로 닫으면 보상 영구 소실 (ISS-01, S2/P1, 재현 4/4) — 보류 스냅샷으로 IMPLEMENTED(develop 06b73a7, 미배포), 동일 조건 ✕→자동저장→재접속 재제시→수령 1회 재검증 PASS, 독립 QA 전 VERIFIED 아님 | [전체 감사 보고서](./qa/reports/QA_FULL_AUDIT_20261227_R105.md) §6 ISS-01; 연계 QA-004·QA-030 |

## 3. 최신 확인/잔여 검증 인계(원본 근거 링크)
- Muse: r71/gh-pages 0a2af07d, develop 36b914ce의 가방·팝업·비율 자동 검증은 H 참고. 최신 r72/gh-pages 905d0e92, develop 9c060b49에서 QA-036~040 직업·전직 UI 및 GP-004 수정 IMPLEMENTED(구현자 단위 32/32·Playwright·회귀 PASS 기록). 정확한 조건/측정/결과는 C 마지막 Muse 실행 기록. 실제 폰·ChatGPT 독립 검증 및 릴리스 승인 대기.
- ChatGPT RUN-007: C의 실제 직업 메뉴/잠금/프리셋 취소 관찰과 소스 후보를 기존 UI-002/004/006 및 GP-004에 연결. 성공 비용 차감/실제 모바일 미검증.
- Antigravity RUN-008: H의 마지막 RUN-008 원문. 이전 096c002f 실제 브라우저 부분 PASS와 P1 빈 가방 안내·Escape·토스트/공격순서·전투 이름/HP 가림 등 잔여, 캐릭터 전투 중 버튼 비활성/아이콘/지도/설정 위험 표시/토큰 P2 및 동일 증상 연계. r73(cdb3490d)에서 빈 가방·Escape·토스트·disabled·아이콘·위험 버튼·sw v5 수정 IMPLEMENTED(구현자 Playwright 검증), 독립 재검증 대기.
- 버드 반복 시험: 반복 보고서 원문. 부분 기능 16개 시험, 독립 전체 완주 0회; 던전 5층 진입까지 확인, 결과 미확인. 이름/HP 겹침은 QA-023과 통합.
- 실제 휴대폰·200% 글꼴·생명주기(T59)/날짜(T60)/PWA(T61), 2클라이언트 실온라인/Auth RLS, 최신 세이브/전투/장비 회귀 등 기존 출시 전 잔여 검증은 BACKLOG/PROGRESS에서 추적. 신규 오류가 발견되면 기존 증상과 먼저 대조한다.

## 4. 전체 테스트 범위
| 테스트 | 기준 |
|---|---|
| T01~38 | H의 원문 체크리스트(저장·보상·전직·전투·던전·온라인·성능·UI), [T30/T31 고레벨 확장](./qa/reports/QA_GAMEPLAY_BALANCE_20261227.md) |
| T39~54 | M |
| T55~61 | R |
| T62~66 | C |
모든 테스트의 원래 ID와 실행 기록을 보존했다. 개별 테스트 결과는 특정 빌드·기기·초기 상태에 적용되며 전체 PASS로 확대하지 않는다. 실제 검증 없이 VERIFIED 금지.

### ART-002 오디오 통합 필수 검증

기존 T28/29 및 T59~61의 하위 검증으로 연결하며 독립 신규 백로그 ID를 만들지 않는다. [Stage 9.5 실행 범위](./ROADMAP.md#95-오디오-시스템-통합-art-002-필수), 승인 음원/청취/후보 SHA 기준. 현재 모두 **NOT_TESTED** (문서 등록만). 기존 T01~66/Design Freeze/저장·성능·출시 게이트를 대체하지 않는다.

| 검증 | 합격 조건 |
|---|---|
| A01 음원/패키지 | 승인 ID·SHA-256·용량·MIME·권리 근거, 실제 OGG/MP3 디코드 및 루프, 배포 파일/시연본 혼용 0; 미승인/WAV/시연본 운영 제외; 404/깨진 음원 시 무음 폴백 및 게임 정상. |
| A02 BGM 장면 | 타이틀→마을→필드→일반/정예→실제 보스→승리/패배/퇴각→실제 지역, 주요 컷씬; 메뉴/일반 대화·동일 트랙 재진입·연속전투에서 불필요한 재시작 0; 정상 1곡/전환 최대 2곡, 기존 합성 타이머 중첩 0. |
| A03 SFX 이벤트 | 실제 공격/치명/피격/힐/물약/전직/강화/획득/조작/보스 및 승인 P1 음원별 긍정·부정 조건. 1액션/AoE·실패·회피·재오픈·중복 보상·자동 물약 검증. 게임 결과·데이터 불변. |
| A04 반복·배속 | 1/2/3배속, 보스 연속전투·자동사냥·도감/보상 연타, BGM 배속 불변, SFX 과다 재생/voice 누적·메모리 누수 0, 쿨다운/동시 제한과 중복 이벤트 로그. |
| A05 설정·저장 (T28) | master OFF/ON 및 BGM/SFX 독립 볼륨·음소거, 구세이브 OFF/ON·기본/0/최대·새로고침/import/export·다중 탭·서버 적용 호환, 기존 저장/UID 및 승인 설정 화면 유지. |
| A06 생명주기 (T59) | 첫 제스처·잠금/전화·배경 5초/1분/10분·회전/탭/복귀/재접속; hidden 소리·복귀 중복 0, 이전 전투음 replay 0, 현재 장면만 복귀. 저장/방치 정산 불변. |
| A07 날짜·PWA (T60~61) | KST 보상/실제 수령 1회, cold/warm/offline PWA·캐시 버전·리다이렉트·Range/206·오류/용량 초과·MP3 폴백. QA/운영 저장·캐시 격리. |
| A08 성능 (T29) | 동일 모바일/네트워크 OFF vs ON 각 3회 이상 cold/warm 로딩·첫 조작·FPS·메모리/장시간 자동사냥 측정, 30FPS 저사양 목표 및 기존 승인 성능 예산. BGM 최대 2곡 유지. |
| A09 UI·기능 회귀 | 기존 Design Freeze 및 모든 필수 해상도, 설정 UI 승인 원본 대조·실조작/터치/overflow, 전체 단위/빌드/기능·세이브 회귀. |
| A10 실제 청취 | 실제 배포 OGG/MP3 각각 반복 루프 3회 및 장면 전환/볼륨/타격/자동사냥; Android Chrome·iOS Safari 및 설치 PWA 실기기, 미확보 기기는 NOT_TESTED. |

후속 10~15 콘텐츠 연결 시 해당 A02/A03/A04/A05/A07 재검증, 16 성능 A08, 17 전체 A01~A10 최종 통합 QA. 변이(중복/잘못된 매핑/OFF 중 재생/깨진 음원/저장 호환 실패)를 실제로 실패시키는 증거와 고정 소스/패키지 SHA, URL, 로그, 음원 청취 승인·성능 실측, PASS/FAIL/NOT_TESTED 제출. 구현자가 테스트를 완화하거나 이전 PASS를 최신 후보에 재사용하지 않는다. 필수 미검증/실패는 HOLD 및 출시 불가.

### Phase 7.1 및 Phase 7 통합 수용 게이트
- **최신 가방 시각 선행 게이트:** [DESIGN_SYSTEM §0.2](DESIGN_SYSTEM.md) 규격에 따라 시안/기존/실제 독립 프로토타입 캡처·항목별 점수·실측 및 기능 회귀를 구별한다. 승인 전 기존 게임 통합/확산·배포 금지 원칙은 유지하되, 2026-12-28 Tomi의 가방·적군 통합/배포 승인으로 r128 범위는 해제됨. 다른 화면 확산은 별도 승인 필요. 독립 QA와 Tomi 최종 승인 전 VERIFIED 금지. 기존 T56 가방 조건 유지.
- Phase 7.1은 [MOBILE_UI_UX_REFERENCE.md](./MOBILE_UI_UX_REFERENCE.md) 제3~8절의 전 메뉴 디자인/수치/측정 및 [직업·전직 상세 QA](./qa/reports/QA_CLASS_ADVANCEMENT_20261227.md) 제6절 A~G 계약을 충족해야 한다. 모든 화면의 변경 전후 스크린샷을 동일 모바일 해상도로 나란히 비교하고 실제 가시 영역, 버튼 히트 영역, 가방 노출 수·스크롤, 오브젝트 가림/잘림, 공통 토큰을 실측한다.
- 사람의 실제 모바일 조작 기준: 한 손/엄지 접근, 읽기·판단·누르기/취소, 메뉴 왕복, 전투·던전 종료, 목적지 도착 후 5~30초 대기, 글꼴 확대, 주소창 변화/가로·세로 전환, 백그라운드→복귀, 저장·초기화·불러오기, 온라인 연결·싱글 복귀. 단순 DOM 검사나 자동화만으로 독립 실폰 검증을 대신하지 않는다. 미실행은 NOT_TESTED. 수치 충족이어도 실제 터치 불편·가림·기능 손실이 남으면 FAIL.
- Phase 7 최종 게이트는 T01~66 전체 회귀, 기존 세이브/UID·보상·온라인 권위 보존, 필수 실제 기기 및 독립 검증, 미해결 P0/P1 및 필수 디자인 검증 실패 0건, Tomi 승인. 기존 승인된 예외·기기별 접근성 예외는 근거를 제출하고 승인받는다. 구현 완료는 독립 VERIFIED/출시 승인과 구분한다. 기존 BLOCKED 상태가 문서 통합만으로 변경되지는 않는다.

## 5. 문서 갱신/신규 보고 원칙 (필수)
1. 신규 QA 전에 본 목록과 기존 상세 보고서 및 BACKLOG를 검색. 동일 증상이면 **기존 QA ID의 해당 행/상세 문서 갱신**, 새 ID 또는 같은 요구사항 중복 추가 금지.
2. 본 QA.md는 **현재 인덱스**. 이슈 1개 1행, 검증 결과 요약은 해당 항목/섹션을 갱신. 세부 재현·테스트 로그·스크린샷은 `qa/reports/` 아래 해당 주제/실행 보고서에 보관. 기존 오류의 추가 재현은 해당 보고서에 기록하거나 새 독립 실행에 연결하되 같은 요구사항을 여러 파일에 복제하지 않는다.
3. BACKLOG.md가 구현 상태의 단일 기준. 기존 작업 ID에 최신 상태/근거 링크를 갱신. 새 개발 Phase/작업 중복 금지. 사용자가 요구사항을 변경하면 MASTER_PROMPT/ROADMAP 또는 해당 세부 규격의 기존 항목을 업데이트한다. 별도 Phase 실행 프롬프트를 만들지 않는다.
4. PROGRESS.md만 시간순 변경 이력/인계를 남긴다. 역사적 QA 원문 및 Git 커밋은 증거 보존. 수정前 최신 main을 확인하여 타 에이전트의 기록을 잃지 않게 한다.
5. 보고서 실행 양식: 담당/일자/배포 및 SHA/기기·브라우저/뷰포트/DPR/초기 세이브/테스트 ID/재현·기대·실제/결과(PASS·FAIL·BLOCKED·NOT_TESTED)/증거/연계 기존 ID/재검증. 실제 실행되지 않았다면 NOT_TESTED. 사용자 승인 및 기존 Phase 7 게이트를 따른다.

 r79 GP-007 동료 해금 검증(신규 Lv1 잠금·펫 미표시, Lv30 영입 가능, 기존 영입 유지) IMPLEMENTED;

- 2026-12-28 사용자 동료·파티 캡처: [가방 B안 스타일 동료 UI 및 강화 비용 별도 QA](./qa/reports/QA_PARTY_B_DESIGN_20261228.md). QA-010/029/033 및 QA-041 연계. Visual QA FAIL, 실제 실행/밸런스 원인 NOT_TESTED, 기존 이력 보존. 2026-12-30 [v5 수정 시안 및 브라우저 실측](https://github.com/Tomi-Peter/sword-rune/blob/efcd1d312c1b6439587780e07106bce06ae665ec/docs/development-plan/UI_REDESIGN_EXECUTION_PLAN_20261229.md) 등록: 시안 9해상도 무스크롤 확인, 디자인 승인 및 실제 구현/실기기/회귀 NOT_TESTED 유지.

- 2026-12-28 사용자 캐릭터 능력치 캡처: [캐릭터 B안 전체 너비 레이아웃 및 모바일 QA](./qa/reports/QA_CHARACTER_B_LAYOUT_20261228.md). QA-010/029/033 및 전직 QA-036/037/039/040 연계, 사용자 시각 QA FAIL; 최신 후보 실제 재현/수정 NOT_TESTED. 기존 상태 보존. 2026-12-30 [v5 수정 시안 및 브라우저 실측](https://github.com/Tomi-Peter/sword-rune/blob/efcd1d312c1b6439587780e07106bce06ae665ec/docs/development-plan/UI_REDESIGN_EXECUTION_PLAN_20261229.md) 등록: 시안 9해상도 무스크롤 확인, 디자인 승인 및 실제 구현/실기기/회귀 NOT_TESTED 유지.

- 2026-12-28 B안 가방·동료·캐릭터 추가 시각 회귀 및 사용자 제출 동료 목업 재검토: [공통 UI 안정화 우선](./qa/reports/QA_B_UI_STABILIZATION_20261228.md). QA-033/QA-010/029 연계; 사용자 캡처 FAIL/목업 미승인 권고, 실제 재현 NOT_TESTED. 기존 구현자 PASS/실패 기록 보존.

- 2026-12-29 PR #22 사용자 실기기 보스전 캡처 후속: [원본 캡처 및 전체 수정 기준](./qa/reports/QA_FIELD_BATTLE_RENDERING_20261228.md#2026-12-29-pr-22-실기기-보스전-후속-qa). QA-021/023/029 및 기존 H02/H03/H05/H06 정렬·공통 CSS 후속. Visual FAIL/개선 TODO, 실제 재수정·전수 검증 NOT_TESTED.

- 2026-12-29 PR #22 추가 실기기 [보스 조우 캡처 및 독립 재검증](./qa/reports/QA_FIELD_BATTLE_RENDERING_20261228.md#2026-12-29-pr-22-보스-조우-후속-실기기-캡처-및-독립-재검증): QA-023/H05 필드에서 보스 이름표가 토미 몸을 가림 Visual FAIL; QA-023/H02 독립 일반전 ATB 배지·다음 차례 세로 영역 3px 중첩 FAIL; QA-029/H03 제목 상단 여백 재확인. 46×46px 및 중심축은 독립 일반전 관찰 PASS, 실기기 필수 viewport·보스전 전수 회귀 NOT_TESTED. HOLD.

- PR #22 추가 사용자 지적: [하단 6메뉴 활성 금색 포커스 프레임](./qa/reports/QA_FIELD_BATTLE_RENDERING_20261228.md#추가-사용자-지적--하단-6메뉴-활성-금색-포커스-프레임-qa-021029-ui-005006)이 공통 내비 프레임 상단으로 돌출된 상태. QA-021/029, UI-005/006 재사용. 사용자 실기기 Visual FAIL; 6탭 각각 활성 시 외곽·중심축·아이콘/글자/터치 정렬과 공통 CSS 검증 필요. 수정·전수 검증 NOT_TESTED, 승인 HOLD.

- 2026-12-30 v6 사용자 수정(기존 QA-010/029/033 및 동료 QA 연계): [공통 시안 규격 §11](https://github.com/Tomi-Peter/sword-rune/blob/984bda3e7ad75d6b278edfd2750313bd07b5b80a/docs/development-plan/UI_REDESIGN_EXECUTION_PLAN_20261229.md). 파티 상태 6종×9/가방 9/도전 9=72 시안 조합 검증, 최종 10개 일반 모달 원본 border-image/중복 spread 제거 검증. 시안 PASS와 실제 기능·실기기·117 회귀 NOT_TESTED 구분. 실제 후보 승인 전 병합·배포 금지.

- 2026-12-30 사용자 v6 가방/모달·팝업 재지적 Visual FAIL → [v7 시안 수정 및 실측 §12](https://github.com/Tomi-Peter/sword-rune/blob/99bed466b4510856a7844e6307d95d910a6397df/docs/development-plan/UI_REDESIGN_EXECUTION_PLAN_20261229.md); 가방 9뷰포트, 모달 10종·팝업 4종 단일 프레임 확인. 기존 QA-010/029/033 연계, 실제 기능/실기기/117회귀 NOT_TESTED.

- 2026-12-30 — v8 최다 항목 시안 및 공통 scroll rail: [규격 §13](./UI_REDESIGN_EXECUTION_PLAN_20261229.md#13-2026-12-30-최다-항목-검토-및-공통-스크롤-규격-v8), [고정 시안](https://raw.githack.com/Tomi-Peter/sword-rune/8728c8d12abcb7550a11345e98499999c2fc7994/docs/development-plan/references/ui-redesign-v1/review.html), SHA `8728c8d12abcb7550a11345e98499999c2fc7994`. 가방 107장비·퀘스트 48·지도 13·동료 전원·전체 설정/패치/긴 팝업. 4006c60 지도·설정 9×2, 퀘스트 36조합, 가방/퀘스트/지도 마지막 항목 터치 검증. 최종 가로 필터 8옵션 scroll 0/outer 0/footer 6px, 분해 팝업 92대상 본문 scroll 검사. 시안 승인 대기, 실제 구현·실기기·117회귀 NOT_TESTED.

- 2026-12-30 — v9 (UI-002/004/006, QA-010/029/033 연계): [규격 §14](./UI_REDESIGN_EXECUTION_PLAN_20261229.md), [고정 시안](https://raw.githack.com/Tomi-Peter/sword-rune/5e7dbe631a67c74483e2490204f6f15a716e74cf/docs/development-plan/references/ui-redesign-v1/review.html), SHA `5e7dbe631a67c74483e2490204f6f15a716e74cf`. 방치 보상 원형 HUD, 퀘스트 수령 가능/보상 버튼 중복 제거, 사용자 FPS 표시 삭제, 패치 내역 하단 닫기 고정 및 설정 복귀. 중간 시안 HUD/퀘스트 확인, 최종 시안 4뷰포트 패치 닫기 hit/복귀 및 설정 overflow 0. DESIGN_REVIEW_PENDING, 실제 구현·실기기·117 회귀 NOT_TESTED. PR22/25 및 운영 변경 없음.

- 2026-12-30 — v10 UI-002/004/006, QA-010/029/033: [규격 §15](./UI_REDESIGN_EXECUTION_PLAN_20261229.md), [고정 시안](https://raw.githack.com/Tomi-Peter/sword-rune/9fe7af109aa6eb3aad60ccf81c558d462fd0104a/docs/development-plan/references/ui-redesign-v1/review.html), SHA `9fe7af109aa6eb3aad60ccf81c558d462fd0104a`. 직업·전직 탭 폭 305→326px(360px viewport), 세 화면 모달/헤더/body/탭/footer 동일 격자, 직업 독립 스크롤. 9×3=27 시안 브라우저 조합 rect 일치, 외부 overflow 0, hit true, 실제 탭 전환 확인. DESIGN_REVIEW_PENDING, 실게임·실기기·117 회귀 NOT_TESTED. 운영/PR22·25 변경 없음.

- 2026-12-30 — v11 UI-002/004/006, QA-010/029/033: [규격 §16](./UI_REDESIGN_EXECUTION_PLAN_20261229.md), [고정 시안](https://raw.githack.com/Tomi-Peter/sword-rune/93dff117b7fea96c56c02a17e78b89ad02dd02fd/docs/development-plan/references/ui-redesign-v1/review.html), SHA `93dff117b7fea96c56c02a17e78b89ad02dd02fd`. 일괄 분해 92개→12종 집계, 세로 332px/가로 272px, 9해상도 outer/body/list scroll 0·합계92·버튼 hit 확인. 실제 기능/실기기/117회귀 NOT_TESTED, 시안 승인 대기.

## 6. 승인 디자인 준수 및 회귀 방지 원칙 (Tomi 지시, 2026-12-31)

### 최우선 원칙
- 승인 디자인 SHA `468b2222`(`docs/development-plan/references/ui-redesign-v1/`)를 구현·QA의 절대 기준으로 사용한다.
- 승인 디자인과 실제 구현이 다르면 기능이 정상이어도 해당 단계는 PASS가 아니며, 구현 결과에 맞춰 기준을 임의로 변경·완화하지 않는다.

### 구현 전 필수 확인
- 화면 구성·요소 배치, 캐릭터·아이콘·버튼 크기, 스크롤 유무 및 스크롤 영역, 팝업 구조, 고정 헤더 및 하단 버튼, 기존 기능과 승인 디자인의 충돌 여부를 구현 전에 확인한다.
- 충돌 발견 시 임의 구현하지 않고 먼저 해결 방안을 제시하여 승인받는다.

### 임의 변경 금지
- 승인 시안에 없는 스크롤·버튼·영역·카드 임의 추가 금지
- 추가 기능 배치를 위한 기존 콘텐츠 크기 축소 금지
- 기존 기능 삭제 금지
- 신규 UI 필요 시 별도 승인 필수
- 승인 화면 구조·에셋 임의 변경 금지

### QA 순서 (필수)
① 승인 시안과 동일 해상도 비교 → ② 화면 구조 및 스크롤 일치 확인 → ③ 요소 크기·배치·가독성 확인 → ④ 모바일 세로·가로 조작 검증 → ⑤ 기능·데이터·세이브 회귀 검증.
자동화 테스트 통과·에셋 해시 일치·콘솔 오류 0만으로 디자인 PASS를 선언하지 않으며 실제 화면을 반드시 육안 비교한다.

### QA 판정 회귀 방지 규칙 (구현 담당자·ChatGPT 독립 QA 공통 적용)
- 최초 승인된 디자인과 검수 기준을 고정한다.
- 이후 단계에서 기존 승인 기준을 임의 변경하거나 완화하지 않는다.
- 동일한 조건에 상반된 QA 판정을 내리지 않는다.
- 기존 승인 화면을 변경할 경우 영향 범위와 회귀 여부를 검증한다.
- 구현자가 제출한 PASS 결과만으로 독립 QA를 통과시키지 않는다.
- QA 판정 오류가 발견되면 이전 판정의 오류와 근거를 명시하고 해당 범위만 정정한다.
- 새 요구사항, 기존 요구사항 미충족, 실제 기능 회귀를 명확하게 구분한다.
- 승인된 단계는 새로운 결함 증거가 없는 한 재검수를 반복하지 않는다.

### 운영 규칙
- 이미 정상인 기능 재구현·불필요한 전체 QA 반복 금지
- ChatGPT 독립 QA 승인 후 다음 단계 진행
- 임의 병합·운영 배포·Production Freeze 변경 금지

## DESIGN FREEZE — 강제 운영 규칙 (Tomi 지시, 2026-12-31)

Sword & Rune의 최종 승인 디자인 SHA를 영구 고정한다.

`468b2222d69953c22df6fbd8d3ad9e19941a87f3`

- 지도 제외 모든 승인 화면에 적용한다.
- 승인 원본과 화면 구조·크기·배치·스크롤 유무·에셋이 일치하지 않으면 FAIL 처리한다.
- 기능 정상이나 자동화 테스트 PASS를 이유로 디자인 불일치를 승인하지 않는다.
- 기존 기능과 승인 디자인이 충돌하면 구현 전에 보고하고 해결 방안을 승인받는다.
- Tomi의 명시적 승인 없이는 디자인 기준을 변경할 수 없다.
- 일정 지연이나 수정 횟수를 이유로 승인 조건을 완화하지 않는다.
- Pickle뿐 아니라 ChatGPT 독립 QA에도 동일한 기준을 적용한다.

기존 운영 계약과 Production Freeze는 유지한다.
