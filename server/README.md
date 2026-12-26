# 검과 룬 서버 (Phase 5)

권위 서버: 계정, 서버 캐릭터 저장, 친구, 파티, 공유 월드 presence,
협동 던전 전투 결과·보상 정산을 서버가 결정한다. 클라이언트는 명령만 보낸다.

## 구성 (무의존성 Node.js >= 20)
- `src/index.js` — REST + WebSocket 서버, 명령 처리, 세션 동기화 스냅샷 푸시(2초)
- `src/game.js` — 캐릭터 검증(치팅 방지), 협동 던전 ATB 판정 (클라이언트 로컬 시뮬레이션과 동일 규칙)
- `src/auth.js` — scrypt 비밀번호 해시, HMAC 세션 토큰
- `src/ws.js` — RFC 6455 WebSocket (텍스트 프레임/핑/종료)
- `src/store.js` — 저장 어댑터 (기본 JSON 파일, 운영 시 PostgreSQL로 교체)
- `schema.sql` — PostgreSQL 스키마
- `test/` — `node --test` 통합 테스트 (REST + 실제 WebSocket)

## API
- `POST /api/auth/register|login|guest` `{name, password}` → `{ok, token, accountId, friendCode, character}`
- `GET /api/character` (Bearer 토큰) / `POST /api/character` `{character}` — 서버 검증 후 버전 증가
- `GET /health`
- WebSocket `/ws`: `{id, token, command}` → `{id, result}`, 이후 `{type:'snapshot', snapshot}` 푸시
  - command: `addFriend, createParty, joinParty, inviteToParty, leaveParty, move, startCoopDungeon, snapshot, saveCharacter, loadCharacter`

## 로컬 실행
```bash
SERVER_SECRET=$(openssl rand -hex 32) npm start   # :8787
npm test
```

## 배포에 필요한 것
1. **서버 호스트 1대** (Node 20+ 실행 가능: VPS, Fly.io, Render, Railway, Cloud Run 등).
   GitHub Pages는 정적 호스팅이라 서버를 올릴 수 없다.
2. **환경변수**: `SERVER_SECRET`(필수, 긴 무작위 문자열), `PORT`, `CORS_ORIGIN=https://tomi-peter.github.io`
3. **HTTPS/WSS**: 브라우저가 https 페이지에서 ws:// 연결을 차단하므로, 리버스 프록시
   (Caddy/Nginx/Cloudflare)나 플랫폼 기본 HTTPS로 `wss://`를 제공해야 한다.
4. **영속 저장**: 단일 인스턴스는 `DATA_FILE` JSON 파일 + 볼륨으로 충분.
   다중 인스턴스/규모 확장 시 `schema.sql`로 PostgreSQL을 만들고 `store.js`
   인터페이스를 구현해 교체한다.
5. **클라이언트 연결**: 게임 온라인 화면에서 실서버 주소(https://…)를 입력하면
   로컬 시뮬레이션 대신 실서버 어댑터로 전환된다. 주소가 없으면 로컬 시뮬레이션
   서버(같은 규칙, 시뮬레이션 플레이어 포함)로 동작한다.

Docker:
```bash
docker build -t sword-rune-server .
docker run -e SERVER_SECRET=... -p 8787:8787 -v sword-rune-data:/data sword-rune-server
```

## Render 무료 배포 (권장)
루트 `render.yaml` 블루프린트 포함. Render 대시보드에서 New > Blueprint로
이 저장소를 연결하면 `sword-rune-server` 무료 웹서비스가 생성된다
(rootDir `server`, healthCheck `/health`, `SERVER_SECRET` 자동 생성).
- WebSocket 지원. 15분 무접속 시 스핀다운, 깨는 데 약 1분 걸린다.
  클라이언트는 깨우는 중 토스트를 띄우고, 연결 실패 시 로컬 모드로 폴백한다.
- 무료 디스크는 임시(ephemeral)라 재배포/재시작 시 JSON 저장 데이터가 사라진다.
  계정·세이브 영속이 필요하면 PostgreSQL을 붙이고 `schema.sql` + store 어댑터를 교체한다.
- 배포 후 서비스 URL(https://sword-rune-server.onrender.com 형태)을 게임 온라인
  화면의 실서버 주소에 입력하면 실서버 모드로 전환된다.
- 실제 배포에는 Render 계정 가입과 저장소 연결이 필요하다 (사용자 계정 작업).
