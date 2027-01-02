# Architecture — 검과 룬: 새벽의 등대

## 1. 기술 스택 검토

### 1.1 권장안: TypeScript + Phaser 3 + Vite + PWA
- Phaser 3: 2D 쿼터뷰, 스프라이트 애니메이션, 카메라, 파티클, 입력, 씬 관리가 성숙. WebGL/Canvas 자동 전환.
- TypeScript: 도메인 로직 타입 안전, 데이터 스키마 검증과 궁합.
- Vite: 빠른 개발 서버·빌드, GitHub Pages 정적 배포와 궁합.
- PWA: 홈 화면 설치, 오프라인 캐싱, 모바일 세로/가로.
- 저장: IndexedDB (버전 관리 세이브), JSON 직렬화.

### 1.2 대안 비교
| 대안 | 장점 | 단점 | 판단 |
|---|---|---|---|
| Phaser 3 | 2D 게임 전용, 에셋·애니메이션·카메라 내장 | 번들 크기, 자체 UI는 DOM 병행 필요 | **채택** |
| 순수 Canvas 자체 엔진 | 가볍고 완전 통제 | 애니메이션·충돌·카메라·파티클 전부 직접 구현, 1인 개발 부담 | 기각 |
| PixiJS | 렌더링 빠름, 가벼움 | 게임 프레임워크 아님, 씬/입력/물리 직접 구성 | 차선 |
| Unity WebGL | 에디터·애니메이션 강력 | 모바일 웹 로딩 무겁고 빌드 용량 큼, 배포 마찰 | 기각 |
| React + Canvas | UI 개발 편함 | 게임 루프와 리렌더 충돌 관리 필요 | UI만 DOM 병행으로 흡수 |

- UI는 Phaser 내부 오브젝트와 DOM 오버레이를 병행한다. HUD·패널·텍스트는 DOM이 시인성·반응형·Safe Area 대응에 유리하고, 월드·전투 연출은 Phaser가 담당한다. 단, 상태는 도메인이 소유하고 DOM은 구독만 한다.

### 1.3 향후 백엔드 (Phase 5)
Node.js + WebSocket + REST API + PostgreSQL. 초기에는 구축하지 않는다.

## 2. 레이어 구조

```
Presentation  화면·렌더링·애니메이션·HUD·입력 (Phaser 씬, DOM UI)
Application   사용자 명령, 게임 흐름, 씬 전환, 퀘스트 진행, 시스템 조율
Domain        전투 계산, 스탯, 스킬 효과, 아이템, 경험치, 성장 규칙 (엔진 무의존)
Infrastructure 저장소, 네트워크, 데이터 로딩, 에셋, 오디오, 플랫폼
```

- 의존성 방향: Presentation → Application → Domain ← Infrastructure(어댑터).
- Domain은 Phaser·저장소·네트워크를 모른다. 순수 TypeScript + 단위 테스트 가능.
- 전투 계산과 연출 분리: Domain이 전투 이벤트 로그를 만들고, Presentation이 재생한다.

## 3. 모듈 목록과 책임

| 모듈 | 레이어 | 책임 |
|---|---|---|
| GameCore | Application | 부트, 고정 틱 루프, 시스템 등록 |
| GameStateManager | Application | 전역 상태 소유, 직렬화 경계 |
| SceneManager | Presentation | 씬 전환 (탐험/전투/마을/패널) |
| InputSystem | Presentation | 터치/마우스/키보드 → Command 변환 |
| CameraSystem | Presentation | 추적, 줌, 경계, 연출 이동 |
| RenderingSystem | Presentation | 깊이 정렬, 컬링, 아틀라스 |
| WorldSystem | Domain/App | 지역, Fog of War, POI, 이벤트 |
| MovementSystem | Domain | 이동, 속도, 방향 |
| PathfindingSystem | Domain | 그리드 A* 자동 이동 |
| CollisionSystem | Domain | 장애물 충돌, 상호작용 반경 |
| EntitySystem | Domain | 엔티티 ID, 컴포넌트 경량 관리 |
| CharacterSystem | Domain | 캐릭터·직업·전직 |
| StatSystem | Domain | 능력치 공식 중앙 관리 |
| CombatSystem | Domain | ATB 게이지, 행동 해결, 승패 |
| SkillSystem | Domain | 스킬 장착, 쿨타임, 자원 |
| EffectSystem | Domain | 버프/디버프/상태이상 재사용 효과 |
| AISystem | Domain | 동료·몬스터 행동 우선순위 |
| PartySystem | Domain | 파티 구성, 배치, 시너지 |
| InventorySystem | Domain | 아이템 보유, 스택 |
| EquipmentSystem | Domain | 장착, 강화, 세트, 비교 |
| LootSystem | Domain | 드롭 테이블, 보상 |
| QuestSystem | Domain/App | 퀘스트 상태 전이, 보상 |
| DungeonSystem | Domain/App | 던전 구성, 난이도, 클리어 |
| ProgressionSystem | Domain | 레벨, 경험치, 해금 |
| IdleRewardSystem | Domain | 오프라인 보상 계산 |
| SaveSystem | Infrastructure | IndexedDB, 버전 마이그레이션, 백업 |
| NetworkSystem | Infrastructure | (Phase 5) WebSocket 어댑터 자리 |
| AudioSystem | Infrastructure | BGM/효과음/환경음 채널 |
| AnimationSystem | Presentation | 스프라이트 애니메이션 재생 |
| ParticleSystem | Presentation | 전투·환경 파티클, 풀링 |
| UISystem | Presentation | HUD, 패널, 토스트, 모달 |

- 과도한 추상화 금지: 모듈은 실제 책임이 생길 때 분리한다. MVP는 GameCore/State/World/Movement/Combat/Stat/Skill/Quest/Idle/Save/UI부터.

## 4. 프로젝트 구조

```
src/
  core/            부트, 루프, 이벤트 버스
  domain/
    character/ combat/ skill/ inventory/ equipment/ quest/ progression/
  application/
    commands/ services/ events/
  game/
    scenes/ systems/ entities/ animation/ effects/ world/
  infrastructure/
    storage/ network/ assets/ audio/
  ui/
    components/ hud/ screens/ panels/
  data/
    classes/ skills/ items/ monsters/ maps/ quests/ balance/
  tests/
public/
  assets/ characters/ monsters/ environments/ tilesets/ effects/ icons/ audio/
docs/
  GDD.md Architecture.md ArtStyleGuide.md GameRules.md DataSchema.md
  UIUX.md Roadmap.md Validation.md MultiplayerStrategy.md DecisionLog.md
```

## 5. 데이터 흐름

```
입력(터치/키) → InputSystem → Command → Application 서비스
  → Domain 상태 변경 → Domain Event 발행
  → Presentation 구독: 애니메이션/이펙트/HUD 갱신
  → SaveSystem: 변경분 자동 저장 (디바운스)
```

- 모든 사용자 입력은 Command 객체로 표현 (멀티 확장 시 서버 전송 단위).
- 게임 상태는 직렬화 가능한 순수 데이터. 렌더링 객체는 상태에 넣지 않는다.
- 시드 기반 난수(RNG 서비스 주입)로 전투 재현성 확보.
- 고정 Simulation Tick(예: 20Hz 도메인, 렌더링은 보간)으로 로컬/온라인 공통 구조.

## 6. 성능
- 60 FPS 목표, 화면 밖 오브젝트 컬링, Texture Atlas, Object Pooling(파티클·피해 숫자), 지연 로딩(지역 단위), 에셋 캐싱, 백그라운드 시 루프 감속.
- 최적화는 프로파일링 결과 기반. 저사양 그래픽 설정(파티클 수, 그림자) 제공.

## 7. 저장·보안
- 자동 저장, 세이브 버전 + 마이그레이션, 유효성 검사, 백업 슬롯, 손상 시 복구 경로.
- API 키·민감 정보 하드코딩 금지. 로컬 세이브는 신뢰 수준 낮음을 전제 (온라인 전환 시 서버 권위).

## 8. 개발 규칙 연결
- 파티션 단위 개발·게이트 검증은 RULES.md, 단계 계획은 Roadmap.md를 따른다.
- 설계 변경은 DecisionLog.md에 근거 기록.
