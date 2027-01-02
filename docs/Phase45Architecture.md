# Phase 4.5 — Architecture Stabilization & Persistence

기준 문서: `MASTER_PLAN.md` (2026-12-26). Phase 5 코드는 삭제하지 않고 보존한 상태에서
저장/데이터 정합성/인증/무료 인프라를 먼저 안정화하고, 그 뒤 Phase 5를 재개한다.
월 고정 운영비 0원 목표. 유료 자동 활성화 금지 (결제수단 등록·유료 플랜 전환은 사용자 승인 없이 하지 않는다).

## 1. AS-IS (Phase 4.5 착수 시점)
- 클라이언트: TypeScript + Phaser 3 + Vite, GitHub Pages 정적 배포, PWA.
- 오프라인 저장: IndexedDB + LocalStorage 미러. (구) revision 없음, 로드 시 IDB 우선 고정,
  IDB 트랜잭션 완료 미확인, 다중 탭 stale 덮어쓰기로 롤백 재현 (QA-001).
- Phase 5 코드 (보존): `phase1/src/online.ts` (프로토콜, 로컬 권위 시뮬레이션,
  WebSocket 어댑터), `server/` Node REST+WebSocket 권위 서버, `render.yaml`.
  실서버 미배포, 클라이언트 기본값은 로컬 시뮬레이션.
- 인증: 로컬 시뮬레이션 계정 / Node 서버 scrypt+HMAC. 실서비스 인증 없음.

## 2. 충돌 식별
| 충돌 | 내용 | 해소 |
|---|---|---|
| 저장 원본 이중화 | IDB와 LS 중 어느 쪽이 최신인지 판별 불가 | revision/savedAt로 최신 판별, IDB 단일 원본, LS는 복구·탭 간 신호용 |
| 다중 탭 쓰기 | stale 탭 주기 저장이 최신 저장 롤백 | Single Writer (Web Locks 리더 탭만 쓰기) + revision 가드 + storage 이벤트 동기화 |
| 서버/인증 중복 위험 | Node 자체 인증 vs Supabase Auth를 둘 다 운영하면 중복 | 백엔드는 하나로 결정 (아래 4절). Node 코드는 보존하되 동시 배포하지 않는다 |
| Render 무료 한계 | 15분 스핀다운, 임시 디스크로 계정/세이브 소실 | 영속 데이터는 Render 디스크에 두지 않는다 |
| 오프라인/온라인 권위 혼합 | 로컬 세이브를 그대로 온라인 보상에 쓰면 치팅 가능 | 오프라인 캐릭터와 온라인 캐릭터 분리, 온라인 보상은 서버 검증·정산 |

## 3. 무료 서비스 검토 (0원 목표)
가입 시점 정책은 변동 가능하므로 실제 가입 전 무료 한도·일시정지 정책을 다시 확인한다.
결제수단을 등록하지 않으면 유료 전환이 자동 발생하지 않는 구성을 원칙으로 한다.

| 후보 | 무료 범위 (검토 기준) | 장점 | 한계 | 판정 |
|---|---|---|---|---|
| GitHub Pages | 정적 호스팅 무료 | 현재 배포 유지, 비용 0 | 서버 코드 실행 불가 | 채택 (클라이언트) |
| IndexedDB | 브라우저 로컬 저장 | 오프라인 단일 원본, 비용 0 | 기기 간 동기화 없음 | 채택 (오프라인) |
| Supabase Free | Auth, PostgreSQL, Realtime, Edge Functions 무료 티어 | 인증+DB+실시간을 한 계층으로, RLS로 소유권 강제, 서버 운영 불필요 | 무료 프로젝트 비활성 시 일시정지 가능, 협동 판정은 Edge Function으로 분리 필요 | **우선 채택 (온라인 백엔드)** |
| Cloudflare Workers + Durable Objects | Workers 무료 요청 한도, DO로 룸 단위 권위 상태 | 실시간 협동 권위 구조에 가장 적합, 스핀다운 없음 | 인증/DB를 별도로 붙여야 해 계층 증가, DO 무료 한도 확인 필요 | 보류 (협동 동시성 요구가 커지면 재검토) |
| Render Free Web Service | Node 서버 무료, WebSocket 지원 | 기존 Node 코드 그대로 배포 가능 | 15분 스핀다운(~1분 웨이크), 임시 디스크로 데이터 소실 | 보류 (코드 보존, 영속 백엔드로 쓰지 않음) |

## 4. TO-BE 결정
- 클라이언트: GitHub Pages + PWA (현행 유지).
- 오프라인: IndexedDB 단일 원본. LocalStorage는 복구 사본 + 탭 간 revision 신호로만 사용.
  revision/savedAt/writerId, IDB 트랜잭션 완료 확인, Single Writer 리더 탭, 백업 내보내기.
- 온라인 백엔드는 **Supabase 하나로 통일**한다 (중복 서버/인증 금지).
  - Auth: Supabase Auth (게스트/익명 포함 검토)
  - DB: PostgreSQL + RLS (본인 행만 읽기/쓰기), `server/schema.sql`을 Supabase 스키마로 이식
  - 실시간: Realtime Presence/Broadcast (파티·공유 월드 위치)
  - 권위 판정: Edge Function에서 협동 던전 판정·보상 정산 (클라이언트 보상 결정 금지)
  - 기존 Node 서버(`server/`)와 Render 설정은 보존하되, Supabase와 동시 운영하지 않는다.
    Supabase 무료 한도를 넘는 경우의 이전 후보로만 둔다.
- 클라이언트 어댑터 경계(`NetworkAdapter`)는 유지한다. Supabase 어댑터를 추가할 때
  로컬 시뮬레이션은 오프라인 폴백으로 남긴다.

## 5. 데이터 소유권 / 권위 분리
| 데이터 | 원본 | 권위 | 비고 |
|---|---|---|---|
| 오프라인 캐릭터 | IndexedDB (기기) | 클라이언트 | 백업 JSON 내보내기/복원 |
| 온라인 계정 | Supabase Auth | 서버 | 비밀번호는 Supabase가 관리, 자체 인증 만들지 않음 |
| 온라인 캐릭터 | PostgreSQL 행 (RLS) | 서버 검증 | 업로드 시 범위 검증, 버전 증가 |
| 협동 전투 결과·보상 | Edge Function 판정 기록 | 서버 | 시드·이벤트 로그 보관, 클라이언트는 표시만 |
| 파티/presence | Realtime 채널 | 서버 중계 | 영속 아님, 재접속 시 스냅샷 재동기화 |
| 로컬→온라인 이관 | 검증 후 1회 복사 | 서버 | 오프라인 데이터를 온라인 권위 데이터로 직접 승격하지 않음 (검증·상한 적용) |

## 6. 마이그레이션 / 롤백
- 세이브 스키마 버전(`v`) + revision 유지. 구버전 세이브는 `migrateSave`로 전방 마이그레이션.
- 초기화는 확인 팝업 + 백업 다운로드 + IDB 삭제 완료 검증 후에만 진행 (QA-006).
  초기화도 revision을 단조 증가시켜 다른 탭이 구 세이브를 되살리지 못하게 한다.
- 온라인 이관 실패 시 오프라인 세이브는 건드리지 않는다 (복사 방식). 롤백은 백업 JSON 복원.
- 백엔드 교체 시에도 프로토콜(Command/Result)과 어댑터 경계를 유지해 클라이언트 롤백이 가능하게 한다.

## 7. Phase 4.5 완료 기준 / 상태
- [x] QA-001 P0: revision/timestamp, IDB 트랜잭션 확인, 최신 판별, Single Writer, 다중 탭 롤백 방지 검증
- [x] QA-003~006 P1, QA-007 P2 (초기 체력) 수정·검증
- [x] QA-002 가로 전투 화면 밖 적 수정 (협동 검증 방해 요소라 Phase 5 재개 전 처리)
- [ ] Supabase 프로젝트 생성 (사용자 계정 필요) → URL/anon key 연결, 스키마·RLS 적용
- [ ] Supabase 어댑터 구현 후 Phase 5 재개 (파티/공유 월드/협동 실서비스 검증)

실제 Supabase 가입/프로젝트 생성은 사용자 계정 작업이라 자동 진행하지 않는다.
필요한 것: Supabase 계정, 프로젝트 1개(무료), Project URL과 anon public key.
그 전까지 온라인 모드는 로컬 시뮬레이션으로 동작하고, 실서버 주소 입력 시 WebSocket 어댑터로 전환된다.
