# P0 렌더링 결함 규명 — 「토미·보스 본체 소실」은 게임 결함이 아닌 headless WebGL 캡처 아티팩트

## 결론

이전 제출 캡처(360×730 전투, 844×390 필드 등)에서 토미·보스 본체와 이름표 텍스트가 사라진 것은
**게임 상태/렌더 로직의 결함이 아니라 Playwright headless Chromium(SwiftShader WebGL, `preserveDrawingBuffer:false`)의
`page.screenshot()` 캡처 프레임 레이스**다. 같은 게임 코드·같은 상태에서 재촬영하면 본체·이름표가 정상 표시된다.

## 증거

1. **실패 프레임 직후 라이브 상태 덤프**: `heroSprite.visible=true, alpha=1, texture=hero-knight-idle-fN 존재`, `foe.sprite visible/alpha=1, texture=enemy-b-boss-idle-fN 존재`, `NamePlate Text visible=1·alpha=1·text 존재`, `renderer.gl.isContextLost()=false`, `gl.getError()=0`. → 상태 완전 정상.
2. **소실 대상의 성질**: 실패 프레임에서 사라지는 것은 `CanvasTexture` 기반 객체(Phaser Text 이름표, CanvasTexture 로 구운 캐릭터 애니메이션 프레임)뿐이고, 이미지 로더 배경·decor·Graphics(그림자·HP바·이름표 배경)는 남는다 — WebGL 텍스처 업로드/캡처 타이밍 문제의 전형.
3. **재현 조건**: 한 브라우저에서 9뷰포트를 연속으로 돌리는 스크립트에서 간헐 발생(뷰포트 무관). 단일 뷰포트 독립 실행 8/8 정상, in-page `canvas.toDataURL()` 캔버스 캡처는 항상 정상.
4. **회귀 아님**: 수정 전 빌드 `3fd5c432` 에서도 동일 아티팩트 존재.
5. **`evictFarEnemyTextures`/`loadEnemyTextures` 무관**: 대상은 MONSTERS B/legacy 스프라이트 키(`enemy-b-*`)뿐으로 hero-knight/comp-*/npc-*/이름표 Text 키는 절대 대상이 아님(월드 키 `worldRegionTextureKeys` 와 충돌 없음). 실패 프레임에서도 텍스처 존재.
6. 이번 최종 캡처(`final-*.png`, matched 10장)는 토스트/모달 대기·동결 프레임·연속 캡처 안정성 확인 후 촬영해 전부 본체·이름표가 보인다.

## 게임 코드 변경 여부

렌더 코드는 변경하지 않았다(원인은 QA 캡처 도구). 이번 라운드 main.ts 변경은 전투 아이콘 5종과 ATB↔본체 HUD 회피(실제 결함)만이다.
실기기(Android Chrome)에서의 표시는 이번 라운드에서도 직접 검증하지 못해 **NOT_TESTED** 로 둔다.
