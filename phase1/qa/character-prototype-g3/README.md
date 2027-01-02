# 캐릭터 G3 독립 프로토타입

- 목적: G2 승인 캐릭터 11종(아트 커밋 `36c11f9f3a360a4f4ac2588634fefc1703b782a2`)을
  기존 43프레임 런타임 베이크 애니메이션 시스템에 얹어 독립 검증한다.
- 범위 밖: 정식 남녀 외형 선택 기능, SaveState 변경, 기존 게임 통합(G4), 운영 배포(G5),
  전투 QA/쿨다운 작업. 이 폴더는 운영 게임 코드와 분리된 프로토타입이다.
- 원본 무변경: WebP는 핀 고정 커밋 raw URL(또는 로컬 `sprites/` 동일 파일)에서 로드하고
  브라우저에서 SHA-256/bytes를 검증한다. 재제작·틴트·크롭·대체 없음.
  표시 스케일과 렌더링 앵커만 조정한다.
- 애니메이션: `phase1/src/main.ts`의 `ANIM_FRAMES`(10상태 43프레임)·`ANIM_RATE`·
  `ensureAnims` 베이크 수식(scale 0.75, padX 0.34cw, padTop 0.30ch, padBot 0.06ch)·
  `fitChar`(targetH/(height·frac))·origin(0.5,1)·flip 규칙(솜이 좌향 예외 포함)을 그대로 재현.
- 표시 크기: 주인공 70px, 동료 전투 62px, 솜이 전투 40px (필드 동료 56px, 필드 솜이 34px).

## 실행

```bash
cd phase1/qa/character-prototype-g3
python3 -m http.server 8000
# http://127.0.0.1:8000/index.html
```

## QA

```bash
python3 qa_character_g3.py   # 결과 qa-results.json, 증거 evidence/*.png|webm (바이너리, 로컬 보관)
```

상세 결과·매핑/해시표·NOT_TESTED는 main `docs/development-plan/CHARACTER_PROTOTYPE_QA.md` 참조.
G3 승인 전 통합·배포 금지.
