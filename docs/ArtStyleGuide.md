# Art Style Guide — 검과 룬: 새벽의 등대

## 1. 스타일 정의
- Hand-painted fantasy, stylized 2.5D quarter-view, anime-inspired chibi (2.5~3등신 SD).
- 동화책 풍경 + 애니메이션풍 RPG. 따뜻함·귀여움·웅장함 동시 표현.
- Soft ambient lighting, rich environmental detail, vibrant but balanced palette, cozy medieval fantasy.
- 금지: 픽셀 아트, 단순 벡터, 이모지, 기하 도형, 네모 박스 대체, 두꺼운 검정 벡터 외곽선, 기존 게임 자산 재사용/복제.

## 2. 카메라·월드
- 쿼터뷰 (약 45~55도 내려다봄), 캐릭터 중심 부드러운 추적.
- 깊이 정렬: Y좌표 기준 정렬로 나무·건물 뒤 통과.
- 그림자: 발밑 타원 반투명 + 오브젝트 방향 그림자, 광원 좌상단 고정.
- 전경(풀·꽃), 중경(캐릭터·오브젝트), 배경(산·하늘·안개) 분리. 줌 인/아웃 지원.

## 3. 캐릭터 비율·규격
- SD 2.5~3등신, 큰 머리, 표현력 있는 얼굴, 직업별 명확한 실루엣.
- 표시 크기 기준: 모바일 세로 390px 너비에서 캐릭터 높이 약 64~76px. 원본 스프라이트는 표시 크기의 3배 이상 (예: 256px 캔버스).
- 앵커: 발밑 중앙. 프레임 캔버스 크기 고정.
- 머리카락·망토·장신구 움직임, 장비·전직 외형 변화.
- 필수 애니메이션: Idle, Walk, Run, Attack, Cast, Skill, Hit, Dodge, Victory, Defeat.
  - 프레임 규칙: Walk 6~8프레임, Idle 4프레임, Attack 5~6프레임. 방향은 4방향(상/하/좌/우) 기본, 좌우는 반전 재사용 가능하면 재사용.

## 4. 색상 팔레트
- 전체: 따뜻한 채도, 명도 대비로 캐릭터가 배경에서 분리.
- 지역 팔레트:
  - 초원: 밝은 녹색 #7EC850 계열, 야생화 보라/노랑/분홍, 따뜻한 햇살
  - 숲: 짙은 녹색 #2E5D3A, 신비로운 청록 빛
  - 마을: 목재 갈색, 테라코타 지붕, 석조 회색, 따뜻한 조명
  - 사막: 황금 모래 #E3B96B, 고대 유적 베이지, 오아시스 청록
  - 설원: 푸른 그림자 #A8C8E8, 흰 눈, 얼음 청록
  - 던전: 어두운 석조 #3A3F4A, 수정 보라/청록, 횃불 주황
  - 화산: 검은 암석, 용암 붉은 주황
- 적/아군 구분: 색만이 아니라 형태·실루엣으로 구분. 적 체력바 빨강, 아군 초록/파랑.

## 5. 외곽선·명암
- 외곽선: 얇은 갈색/짙은 색, 내부선 최소화.
- 명암: 기본색 + 그림자 1단계 + 하이라이트 1단계 (셀+페인터리 혼합).
- 그림자 강도: 발밑 그림자 불투명도 25~35%.

## 6. 타일·오브젝트 크기 기준
- 월드 타일 기준 64px (표시 기준), 지형은 타일 반복이 눈에 띄지 않게 변형·장식 오브젝트로 깨뜨린다. 바둑판 금지.
- 소나무 90~140px, 덤불 40~64px, 바위 48~160px, 건물 200~320px, 보스 캐릭터의 2~3배.
- 환경 애니메이션: 나무·풀 흔들림, 물 반사, 구름·안개 이동, 새·나비, 횃불, 날씨, 낮/밤. 단계 도입.

## 7. 몬스터·보스
- 지역 생태계에 맞는 독창 디자인, 크기·실루엣·색 차별화.
- 일반/정예/보스 구분. 보스는 압도적 크기와 존재감, 고유 공격 모션·패턴, 등장 시 카메라·조명 연출.
- 실루엣만으로 종 구분 가능해야 한다. 실제 표시 크기에서 판독 불가 자산은 불합격.

## 8. 전투 이펙트
- 검격 잔상·충격파, 마법진·속성 파티클(화염/얼음/번개/신성/암흑), 치명타 강조, 피해량별 시각 차이, 짧은 히트 스톱·화면 진동, 광역 범위 표시, 궁극기 연출, 보스 공격 예고.
- 이펙트가 캐릭터·공격 패턴을 가리면 안 된다. 동시 이펙트 수 상한을 둔다.

## 9. UI 아이콘·프레임
- 목재+황동 프레임, 양피지 패널, 보석 장식, 원형 스킬 버튼.
- 아이콘: 굵은 실루엣, 44~56px 표시에서 판독, 일관된 광원·외곽선.
- 텍스트: 시인성 우선, 외곽선/그림자, 한 줄 상태 문구 원칙.

## 10. 에셋 파이프라인
- 분류: sprites/characters, sprites/monsters, environments, tilesets, effects, icons, audio. Texture Atlas로 묶어 로딩.
- 파일명: 종류_이름_상태_방향 (예: hero_swordsman_walk_down).
- assets.json에 크기/앵커/충돌 기록.
- 투명 배경 PNG/WebP, 흰 테두리·배경 잔여물 금지, 깨진 이미지 금지.

## 11. 이미지 생성 공통 프롬프트

### 11.1 공통 스타일 접미사 (모든 에셋)
```
hand-painted fantasy game art, stylized 2.5D quarter-view, anime-inspired chibi proportions,
soft ambient lighting from upper left, vibrant but balanced colors, cozy medieval fantasy,
clean thin brown outlines, storybook illustration, polished commercial mobile RPG quality,
no text, no logo, no watermark
```

### 11.2 캐릭터 스프라이트
```
single chibi hero character, 2.5 head proportions, large expressive eyes, detailed armor and weapon,
full body standing pose, transparent background, centered, feet at bottom center,
[직업 묘사: silver hair swordsman with teal cloak and rune-engraved sword],
+ 공통 접미사
```

### 11.3 몬스터 스프라이트
```
single original fantasy monster, cute but distinct silhouette, full body, transparent background,
[몬스터 묘사: round mossy slime with sprout on head],
+ 공통 접미사
```

### 11.4 환경 오브젝트
```
single environment prop for quarter-view RPG map, transparent background, ground shadow ellipse,
[오브젝트 묘사: lush pine tree with layered branches],
+ 공통 접미사
```

### 11.5 배경/지역 콘셉트
```
quarter-view fantasy landscape, [지역 묘사: green meadow village with rune lighthouse, waterfall, pine forest],
layered depth, morning fog, no characters, no UI,
+ 공통 접미사
```

### 11.6 UI 아이콘
```
single game UI icon in circular brass frame, bold readable silhouette at small size,
[아이콘 묘사: flaming sword skill icon],
dark teal background inside frame, no text,
+ 공통 접미사
```

### 11.7 화면 콘셉트 (검증 완료 예시)
- 메인 탐험: `concepts/main-explore-concept.webp`
- 전투: `concepts/battle-concept.webp`
- 생성 시 세로 832×1472, HUD 요소(초상/미니맵/퀘스트/하단 내비)를 명시하고 텍스트는 넣지 않는다.

## 12. 검수 기준
- 실제 표시 크기 스크린샷에서 캐릭터·몬스터·오브젝트 구분 가능.
- 실루엣 테스트 통과, 팔레트 지역 규칙 준수, 광원 방향 일치.
- 스크린샷 증거 없이 자산 통과 처리 금지 (RULES.md).

## 13. Phase 6 확정 규격 (2026-12-26)
- 캐릭터 표시 높이: 탐험 주인공 82px, 동료 66px, 솜이(비숑) 40~46px, 보스 138px. 앵커 발밑 중앙, 접촉 그림자 타원(너비=높이 52%, 불투명도 28%).
- 베이크 프레임 텍스처 스케일 0.75 (기존 0.5에서 상향, QA-008 선명도).
- UI: 황동(#c9a24d)+양피지(#f7ecd2)+청록(#1d4049) 프레임, SVG 라인 아이콘(스트로크 #ffe9b0), 이모지 아이콘 금지.
- 메뉴: 고정 헤더/닫기, 내부 스크롤만, 탭·그리드·좌우 분할(가로). 등급 테두리 일반/희귀/영웅/전설/신화 색상 구분.
- 솜이: 흰 비숑 프리제, 둥근 곱슬털, 청록 망토+룬 방울 목걸이 (`assets/comp-somi-bichon.webp`).
- 타이틀/지역 배너: 로고 타이포 + 지역 진입 배너, 보스 출현 배너+플래시.
