# Sword & Rune — B안 HUD 및 메뉴 아트 v1
가방 독립 프로토타입에 사용하는 28개 원본 PNG(아이콘 16종, UI 컴포넌트 12종). 별도 아틀라스 2장과 manifest.json 제공. 사용자 승인 및 QA 전 운영 게임 적용 금지.

- nav_*: 모험/캐릭터/가방/동료/퀘스트/설정. 순서와 각 버튼의 실제 기능 유지.
- filter_*: 전체/무기/투구/갑옷/신발/반지/목걸이. 실제 선택 상태와 필터 동작을 연결.
- gold_coin, essence_gem, lock: 기존 재화 및 잠금 기능에 연결.
- portrait_frame: 투명 중앙에 기존 캐릭터 초상화를 별도 레이어로 배치.
- character_nameplate, level_badge, currency_capsule: 실제 캐릭터 정보 및 재화를 DOM 텍스트로 표시.
- meter_track + hp_fill/mp_fill: 실제 비율에 맞춰 클리핑. 숫자와 현재 게이지는 이미지에 굽지 않음.
- nav_selected + nav_bar: 선택 상태와 하단 배경. 포커스·접근성·터치 영역 유지.
- button_gold/cream, panel_cream: 실제 텍스트와 기능을 위에 배치하고 9-slice/테두리 보존 방식 적용.
- PNG 색/명암 재제작 금지, 기하학적 리사이즈·레이어링·클리핑만 허용.
- 시안에서 요구하는 모든 기능 및 Visual QA는 미검증. 기존 캐릭터 초상화는 재사용하며 신규 초상화는 포함하지 않음.
