# 844×390 본체·이름표 소실 — WebGL 컨텍스트 로스트 규명과 복원 검증

## 결론
- PR #36 `b1ce0327` 제출 캡처의 844×390 필드 본체·이름표 소실은 **게임 렌더 코드 결함이 아니라 구 캡처 세션(한 Chromium 프로세스에서 5뷰포트 연속 촬영)에서 발생한 WebGL 컨텍스트 로스트 프레임**이다.
- 새 캡처는 뷰포트마다 새 Chromium 프로세스를 띄워 컨텍스트 로스트 **0** (9뷰포트 전부). 같은 구 패키지 `b1ce0327` 도 새 브라우저에서는 정상 표시된다.
- 의도적으로 `WEBGL_lose_context` 로 컨텍스트 로스트→복원을 발생시켜 확인한 결과, 복원 후 필드(토미·리아·솜이 본체, 이름표 텍스트, HP 바)와 전투(보스·동료·스킬 5아이콘·기본공격/물약 클릭)가 정상 표시·동작 → **런타임 복원 결함 없음**.

## 재현·계측 (구 캡처 세션)
| 항목 | 값 |
|---|---|
| 시나리오 | `capture_verified4.py` 와 동일: 한 브라우저에서 320×568 → 360×674 → 360×730 → 390×844 → 844×390 연속 |
| 이벤트 | 844×390 페이지 `webglcontextlost@12261ms` → `webglcontextrestored@13264ms` |
| Phaser 로그 | `WebGL Context lost. Renderer disabled` → `WebGL Context restored. Renderer running again.` |
| 실패 프레임 상태 | `heroSprite.visible/alpha=1`, 텍스처 `hero-knight-idle-fN` glTexture 311×429, `gl.isContextLost()=false`, `gl.getError()=0` |
| 사라진 것 | CanvasTexture 기반: 캐릭터 애니메이션 프레임(토미·NPC·동료·보스), Phaser Text 이름표 글자 |
| 남은 것 | 이미지 텍스처(배경·소품·몬스터) 와 Graphics(그림자·HP 바·이름표 배경) |
| 단일 844×390 세션 22초 유지 | 컨텍스트 로스트 0회, 캡처 전부 정상 |
| 구 패키지 `b1ce0327` + 새 브라우저 | 정상 (본체·이름표 표시) |

## 의도적 로스트·복원 테스트 (`stage2-context-loss-test.json`, 신규 패키지 `23bde846`, 390×844)
1. 1.2s 대기 후 `gl.getExtension('WEBGL_lose_context').loseContext()`
2. `LOST@8917` → `ext.restoreContext()` → `RESTORED@9823`
3. 복원 1.5s 후 필드 캡처: 토미·리아 본체, 이름표 "토미"·"리아", HP 바, 솜이 정상 (`stage2-ctxrestore-field.png`)
4. 복원 후 보스전 진입: 보스·토미·리아·솜이 본체, 이름표, HP 바, 스킬 5아이콘(`skill-basic`/`potionBtn` b-loaded·opacity 1) 정상 (`stage2-ctxrestore-battle.png`)
5. 실제 클릭: `#skill-basic` ok, `#potionBtn` ok → HP 231→340, 물약 4→3, `inBattle=true` (`stage2-ctxrestore-battle-after-clicks.png`)
6. 콘솔: 컨텍스트 로스트/복원 경고 2건 외 오류 0

## 캡처 환경 수정
- 뷰포트마다 `pw.chromium.launch()` → `new_context` → 캡처 → `close()` (프로세스 분리)
- `webglcontextlost` / `webglcontextrestored` 이벤트 리스너로 로스트 0 단언 (`stage2-capture-9vp.json` 의 `lost=[]`)
- 연속 녹화 2종도 단일 브라우저·단일 컨텍스트로 진행해 로스트 없음(이벤트 로그 0)
