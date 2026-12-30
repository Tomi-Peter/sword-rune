# 승인 에셋 92개 경로 런타임 연결 대조표 (실측)

- 승인 기준: `asset-references.json` 92경로 (status=`DESIGN_FIXTURE_ONLY`, source=`724b3afe0a6667dd5009dad100beab7580f0fd3a`), 고유 해시 91개 (중복 해시: title/obj-lighthouse.webp = legacy-world/obj-lighthouse.webp)
- 게임: 브랜치 `feature/ui-redesign-phaseb-20261230` HEAD `5d2070c` **작업 트리 기준 실측** (미커밋 변경 7건 포함)
- `repo/assets/` git 추적: **없음 (untracked)** — 로컬 파일·qa asset-packs·dist에만 존재
- 판정 정의: 연결됨=승인 해시 바이트가 런타임 표면에 있고 로딩 코드가 참조 / 존재하나 미연결=바이트만 있음 / 누락=승인 바이트·연결 모두 없음 / 목업 전용=승인 축소 바이트는 디자인 fixture에만 있고 게임은 다른 바이트 사용

## 집계

| 판정 | 개수 |
|---|---:|
| 연결됨 | 88 |
| 존재하나 미연결 | 0 |
| 누락 | 1 |
| 목업 전용 | 3 |
| 합계 | 92 |

| 접두사 | 연결됨 | 존재하나 미연결 | 누락 | 목업 전용 |
|---|---:|---:|---:|---:|
| bag-frame | 4 | 0 | 0 | 0 |
| bag-icon | 12 | 0 | 0 | 0 |
| enemy | 2 | 0 | 0 | 0 |
| hud-component | 4 | 0 | 0 | 0 |
| hud-icon | 14 | 0 | 0 | 0 |
| legacy-character | 7 | 0 | 0 | 0 |
| legacy-world | 14 | 0 | 0 | 0 |
| potion | 3 | 0 | 0 | 0 |
| skill | 25 | 0 | 0 | 0 |
| skill-atlas | 1 | 0 | 0 | 0 |
| title | 1 | 0 | 1 | 3 |
| world-bg | 1 | 0 | 0 | 0 |

## 표면별 승인 해시 존재 (92경로 기준)

- design(SR_ASSETS): 92경로
- qa_pack: 40경로
- src_inline: 26경로
- qa_opt_skill: 25경로
- file_assets: 22경로
- dist_assets: 22경로
- qa_assetpacks: 22경로
- public_pack: 11경로

## 92개 전수 대조표

| 경로 | 판정 | 런타임 존재 표면 | 코드 참조 근거 |
|---|---|---|---|
| `bag-frame/blue.webp` | 연결됨 | qa_pack(lite-menu-1.js:bag-frame:blue) | 프레임값 'blue' (GRADE_B_FRAME/물약) + bBagFrameUrl(frame) |
| `bag-frame/green.webp` | 연결됨 | qa_pack(lite-menu-1.js:bag-frame:green) | 프레임값 'green' (GRADE_B_FRAME/물약) + bBagFrameUrl(frame) |
| `bag-frame/purple.webp` | 연결됨 | qa_pack(lite-menu-1.js:bag-frame:purple) | 프레임값 'purple' (GRADE_B_FRAME/물약) + bBagFrameUrl(frame) |
| `bag-frame/slate.webp` | 연결됨 | qa_pack(lite-menu-1.js:bag-frame:slate) | 프레임값 'slate' (GRADE_B_FRAME/물약) + bBagFrameUrl(frame) |
| `bag-icon/armor_cobalt_plate.webp` | 연결됨 | qa_pack(lite-menu-1.js:bag-icon:armor_cobalt_plate) | b-assets.ts 매핑값 'armor_cobalt_plate' + main bBagIconUrl/bAssetUrl 경유 |
| `bag-icon/armor_red_leather.webp` | 연결됨 | qa_pack(lite-menu-2.js:bag-icon:armor_red_leather) | b-assets.ts 매핑값 'armor_red_leather' + main bBagIconUrl/bAssetUrl 경유 |
| `bag-icon/boots_forest.webp` | 연결됨 | qa_pack(lite-menu-2.js:bag-icon:boots_forest) | b-assets.ts 매핑값 'boots_forest' + main bBagIconUrl/bAssetUrl 경유 |
| `bag-icon/boots_tan_leather.webp` | 연결됨 | qa_pack(lite-menu-2.js:bag-icon:boots_tan_leather) | b-assets.ts 매핑값 'boots_tan_leather' + main bBagIconUrl/bAssetUrl 경유 |
| `bag-icon/helmet_blue_hood.webp` | 연결됨 | qa_pack(lite-menu-2.js:bag-icon:helmet_blue_hood) | b-assets.ts 매핑값 'helmet_blue_hood' + main bBagIconUrl/bAssetUrl 경유 |
| `bag-icon/helmet_steel_round.webp` | 연결됨 | public_pack(hud-essential-lite.js:bag-icon:helmet_steel_round); qa_pack(hud-essential-lite.js:bag-icon:helmet_steel_round, lite-menu-2.js:bag-icon:helmet_steel_round) | 키 직접 참조 phase1/index.html:111 |
| `bag-icon/pendant_cyan.webp` | 연결됨 | qa_pack(lite-menu-2.js:bag-icon:pendant_cyan) | b-assets.ts 매핑값 'pendant_cyan' + main bBagIconUrl/bAssetUrl 경유 |
| `bag-icon/pendant_violet.webp` | 연결됨 | qa_pack(lite-menu-2.js:bag-icon:pendant_violet) | b-assets.ts 매핑값 'pendant_violet' + main bBagIconUrl/bAssetUrl 경유 |
| `bag-icon/ring_sapphire.webp` | 연결됨 | qa_pack(lite-menu-2.js:bag-icon:ring_sapphire) | b-assets.ts 매핑값 'ring_sapphire' + main bBagIconUrl/bAssetUrl 경유 |
| `bag-icon/weapon_ice_sword.webp` | 연결됨 | qa_pack(lite-menu-2.js:bag-icon:weapon_ice_sword) | b-assets.ts 매핑값 'weapon_ice_sword' + main bBagIconUrl/bAssetUrl 경유 |
| `bag-icon/weapon_sprout_staff.webp` | 연결됨 | qa_pack(lite-menu-3.js:bag-icon:weapon_sprout_staff) | b-assets.ts 매핑값 'weapon_sprout_staff' + main bBagIconUrl/bAssetUrl 경유 |
| `bag-icon/weapon_wind_bow.webp` | 연결됨 | qa_pack(lite-menu-3.js:bag-icon:weapon_wind_bow) | b-assets.ts 매핑값 'weapon_wind_bow' + main bBagIconUrl/bAssetUrl 경유 |
| `enemy/boss.webp` | 연결됨 | qa_pack(lite-enemies-meadow.js:enemy:boss) | 동적 키 phase1/src/main.ts:807, data.ts id 'boss' |
| `enemy/forestBoss.webp` | 연결됨 | qa_pack(lite-enemies-forest.js:enemy:forestBoss) | 동적 키 phase1/src/main.ts:807, data.ts id 'forestBoss' |
| `hud-component/character_nameplate.webp` | 연결됨 | public_pack(hud-essential-lite.js:hud-component:character_nameplate); qa_pack(hud-essential-lite.js:hud-component:character_nameplate) | 키 직접 참조 phase1/index.html:65 |
| `hud-component/nav_bar.webp` | 연결됨 | public_pack(hud-essential-lite.js:hud-component:nav_bar); qa_pack(hud-essential-lite.js:hud-component:nav_bar) | 키 직접 참조 phase1/src/b-assets.ts:41 |
| `hud-component/panel_cream.webp` | 연결됨 | qa_pack(lite-menu-1.js:hud-component:panel_cream) | 키 직접 참조 phase1/src/b-assets.ts:209 |
| `hud-component/portrait_frame.webp` | 연결됨 | public_pack(hud-essential-lite.js:hud-component:portrait_frame); qa_pack(hud-essential-lite.js:hud-component:portrait_frame) | 키 직접 참조 phase1/index.html:63 |
| `hud-icon/essence_gem.webp` | 연결됨 | public_pack(hud-essential-lite.js:hud-icon:essence_gem); qa_pack(hud-essential-lite.js:hud-icon:essence_gem) | 키 직접 참조 phase1/src/main.ts:2555 |
| `hud-icon/filter_all.webp` | 연결됨 | qa_pack(lite-menu-1.js:hud-icon:filter_all) | FILTER_B_ICON 'filter_all' + main.ts bHudIconUrl(FILTER_B_ICON[id]) |
| `hud-icon/filter_armor.webp` | 연결됨 | qa_pack(lite-menu-1.js:hud-icon:filter_armor) | FILTER_B_ICON 'filter_armor' + main.ts bHudIconUrl(FILTER_B_ICON[id]) |
| `hud-icon/filter_boots.webp` | 연결됨 | qa_pack(lite-menu-1.js:hud-icon:filter_boots) | FILTER_B_ICON 'filter_boots' + main.ts bHudIconUrl(FILTER_B_ICON[id]) |
| `hud-icon/filter_helmet.webp` | 연결됨 | qa_pack(lite-menu-1.js:hud-icon:filter_helmet) | FILTER_B_ICON 'filter_helmet' + main.ts bHudIconUrl(FILTER_B_ICON[id]) |
| `hud-icon/filter_necklace.webp` | 연결됨 | qa_pack(lite-menu-1.js:hud-icon:filter_necklace) | FILTER_B_ICON 'filter_necklace' + main.ts bHudIconUrl(FILTER_B_ICON[id]) |
| `hud-icon/filter_ring.webp` | 연결됨 | qa_pack(lite-menu-1.js:hud-icon:filter_ring) | FILTER_B_ICON 'filter_ring' + main.ts bHudIconUrl(FILTER_B_ICON[id]) |
| `hud-icon/filter_weapon.webp` | 연결됨 | qa_pack(lite-menu-1.js:hud-icon:filter_weapon) | FILTER_B_ICON 'filter_weapon' + main.ts bHudIconUrl(FILTER_B_ICON[id]) |
| `hud-icon/gold_coin.webp` | 연결됨 | public_pack(hud-essential-lite.js:hud-icon:gold_coin); qa_pack(hud-essential-lite.js:hud-icon:gold_coin) | 키 직접 참조 phase1/src/main.ts:2555 |
| `hud-icon/nav_adventure.webp` | 연결됨 | public_pack(hud-essential-lite.js:hud-icon:nav_adventure); qa_pack(hud-essential-lite.js:hud-icon:nav_adventure) | 키 직접 참조 phase1/index.html:110 |
| `hud-icon/nav_bag.webp` | 연결됨 | public_pack(hud-essential-lite.js:hud-icon:nav_bag); qa_pack(hud-essential-lite.js:hud-icon:nav_bag) | 키 직접 참조 phase1/index.html:112 |
| `hud-icon/nav_companions.webp` | 연결됨 | public_pack(hud-essential-lite.js:hud-icon:nav_companions); qa_pack(hud-essential-lite.js:hud-icon:nav_companions) | 키 직접 참조 phase1/index.html:113 |
| `hud-icon/nav_quests.webp` | 연결됨 | public_pack(hud-essential-lite.js:hud-icon:nav_quests); qa_pack(hud-essential-lite.js:hud-icon:nav_quests) | 키 직접 참조 phase1/index.html:114 |
| `hud-icon/nav_settings.webp` | 연결됨 | public_pack(hud-essential-lite.js:hud-icon:nav_settings); qa_pack(hud-essential-lite.js:hud-icon:nav_settings) | 키 직접 참조 phase1/index.html:115 |
| `legacy-character/comp-kai.webp` | 연결됨 | file_assets(comp-kai.webp); dist_assets(comp-kai-0ei-MyCf.webp); qa_assetpacks(pack3.txt:comp-kai-0ei-MyCf.webp) | Vite import phase1/src/main.ts:60 |
| `legacy-character/comp-ria.webp` | 연결됨 | file_assets(comp-ria.webp); dist_assets(comp-ria-g9kLHiKR.webp); qa_assetpacks(pack1.txt:comp-ria-g9kLHiKR.webp) | Vite import phase1/src/main.ts:59 |
| `legacy-character/comp-somi.webp` | 연결됨 | file_assets(comp-somi.webp); dist_assets(comp-somi-Vx7LSxT-.webp); qa_assetpacks(pack0.txt:comp-somi-Vx7LSxT-.webp) | Vite import phase1/src/main.ts:62 |
| `legacy-character/hero-archer-f.webp` | 연결됨 | file_assets(hero-archer-f.webp); dist_assets(hero-archer-f-BoWJBR1z.webp); qa_assetpacks(pack1.txt:hero-archer-f-BoWJBR1z.webp) | Vite import phase1/src/main.ts:58 |
| `legacy-character/hero-guardian-f.webp` | 연결됨 | file_assets(hero-guardian-f.webp); dist_assets(hero-guardian-f-Dg3KiHA-.webp); qa_assetpacks(pack1.txt:hero-guardian-f-Dg3KiHA-.webp) | Vite import phase1/src/main.ts:57 |
| `legacy-character/hero-knight-f.webp` | 연결됨 | file_assets(hero-knight-f.webp); dist_assets(hero-knight-f-v3RRuPIz.webp); qa_assetpacks(pack0.txt:hero-knight-f-v3RRuPIz.webp) | Vite import phase1/src/main.ts:55 |
| `legacy-character/hero-mage-f.webp` | 연결됨 | file_assets(hero-mage-f.webp); dist_assets(hero-mage-f-Cv273a9c.webp); qa_assetpacks(pack1.txt:hero-mage-f-Cv273a9c.webp) | Vite import phase1/src/main.ts:56 |
| `legacy-world/obj-anvil.webp` | 연결됨 | file_assets(obj-anvil.webp); dist_assets(obj-anvil-BfyVLAw8.webp); qa_assetpacks(pack3.txt:obj-anvil-BfyVLAw8.webp) | Vite import phase1/src/main.ts:202 |
| `legacy-world/obj-coral-pearl.webp` | 연결됨 | file_assets(obj-coral-pearl.webp); dist_assets(obj-coral-pearl-i_vBh9-0.webp); qa_assetpacks(pack3.txt:obj-coral-pearl-i_vBh9-0.webp) | Vite import phase1/src/main.ts:201 |
| `legacy-world/obj-cottage.webp` | 연결됨 | file_assets(obj-cottage.webp); dist_assets(obj-cottage-D6HbXdkc.webp); qa_assetpacks(pack3.txt:obj-cottage-D6HbXdkc.webp) | Vite import phase1/src/main.ts:177 |
| `legacy-world/obj-lighthouse.webp` | 연결됨 | file_assets(obj-lighthouse.webp); dist_assets(obj-lighthouse-D8FZAzCZ.webp); qa_assetpacks(pack0.txt:obj-lighthouse-D8FZAzCZ.webp) | Vite import phase1/src/main.ts:178 |
| `legacy-world/obj-moon-crystal.webp` | 연결됨 | file_assets(obj-moon-crystal.webp); dist_assets(obj-moon-crystal-IFSonNZN.webp); qa_assetpacks(pack3.txt:obj-moon-crystal-IFSonNZN.webp) | Vite import phase1/src/main.ts:200 |
| `legacy-world/obj-pine.webp` | 연결됨 | file_assets(obj-pine.webp); dist_assets(obj-pine-BVKS1t9h.webp); qa_assetpacks(pack3.txt:obj-pine-BVKS1t9h.webp) | Vite import phase1/src/main.ts:181 |
| `legacy-world/obj-rock.webp` | 연결됨 | file_assets(obj-rock.webp); dist_assets(obj-rock-Q6JvF4Yn.webp); qa_assetpacks(pack3.txt:obj-rock-Q6JvF4Yn.webp) | Vite import phase1/src/main.ts:184 |
| `legacy-world/obj-storm-rod.webp` | 연결됨 | file_assets(obj-storm-rod.webp); dist_assets(obj-storm-rod-DRBt0SJq.webp); qa_assetpacks(pack3.txt:obj-storm-rod-DRBt0SJq.webp) | Vite import phase1/src/main.ts:203 |
| `legacy-world/obj-temple-pillar.webp` | 연결됨 | file_assets(obj-temple-pillar.webp); dist_assets(obj-temple-pillar-CdxvQ0hN.webp); qa_assetpacks(pack3.txt:obj-temple-pillar-CdxvQ0hN.webp) | Vite import phase1/src/main.ts:204 |
| `legacy-world/obj-tree.webp` | 연결됨 | file_assets(obj-tree.webp); dist_assets(obj-tree-B5rTsIYJ.webp); qa_assetpacks(pack3.txt:obj-tree-B5rTsIYJ.webp) | Vite import phase1/src/main.ts:182 |
| `legacy-world/obj-well.webp` | 연결됨 | file_assets(obj-well.webp); dist_assets(obj-well-CIoGp8C7.webp); qa_assetpacks(pack3.txt:obj-well-CIoGp8C7.webp) | Vite import phase1/src/main.ts:179 |
| `legacy-world/prop-chest-moon.webp` | 연결됨 | file_assets(prop-chest-moon.webp); dist_assets(prop-chest-moon-C-P4fjIH.webp); qa_assetpacks(pack4.txt:prop-chest-moon-C-P4fjIH.webp) | Vite import phase1/src/main.ts:205 |
| `legacy-world/prop-portal.webp` | 연결됨 | file_assets(prop-portal.webp); dist_assets(prop-portal-Cq8G45WO.webp); qa_assetpacks(pack4.txt:prop-portal-Cq8G45WO.webp) | Vite import phase1/src/main.ts:190 |
| `legacy-world/prop-statue.webp` | 연결됨 | file_assets(prop-statue.webp); dist_assets(prop-statue-CYueystl.webp); qa_assetpacks(pack4.txt:prop-statue-CYueystl.webp) | Vite import phase1/src/main.ts:189 |
| `potion/hpPotion.webp` | 연결됨 | qa_pack(lite-menu-3.js:potion:hpPotion) | POTION_B_IDS 'hpPotion' + bPotionIconUrl(id) |
| `potion/hpPotionL.webp` | 연결됨 | qa_pack(lite-menu-3.js:potion:hpPotionL) | POTION_B_IDS 'hpPotionL' + bPotionIconUrl(id) |
| `potion/mpPotion.webp` | 연결됨 | qa_pack(lite-menu-3.js:potion:mpPotion) | POTION_B_IDS 'mpPotion' + bPotionIconUrl(id) |
| `skill-atlas/atlas.webp` | 연결됨 | src_inline(skill-atlas.ts:skillAtlas) | skillAtlas 변수 사용 phase1/src/main.ts:42 (src/skill-atlas.ts 인라인) |
| `skill/1.webp` | 연결됨 | src_inline(skill-icons.ts:1); qa_opt_skill(skill1.txt:1, skill*.txt(연결본):1) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 1번) |
| `skill/10.webp` | 연결됨 | src_inline(skill-icons.ts:10); qa_opt_skill(skill1.txt:10, skill*.txt(연결본):10) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 10번) |
| `skill/11.webp` | 연결됨 | src_inline(skill-icons.ts:11); qa_opt_skill(skill1.txt:11, skill*.txt(연결본):11) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 11번) |
| `skill/12.webp` | 연결됨 | src_inline(skill-icons.ts:12); qa_opt_skill(skill1.txt:12, skill*.txt(연결본):12) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 12번) |
| `skill/13.webp` | 연결됨 | src_inline(skill-icons.ts:13); qa_opt_skill(skill1.txt:13, skill*.txt(연결본):13) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 13번) |
| `skill/14.webp` | 연결됨 | src_inline(skill-icons.ts:14); qa_opt_skill(skill1.txt:14, skill*.txt(연결본):14) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 14번) |
| `skill/15.webp` | 연결됨 | src_inline(skill-icons.ts:15); qa_opt_skill(skill1.txt:15, skill*.txt(연결본):15) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 15번) |
| `skill/16.webp` | 연결됨 | src_inline(skill-icons.ts:16); qa_opt_skill(skill*.txt(연결본):16) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 16번) |
| `skill/17.webp` | 연결됨 | src_inline(skill-icons.ts:17); qa_opt_skill(skill2.txt:17, skill*.txt(연결본):17) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 17번) |
| `skill/18.webp` | 연결됨 | src_inline(skill-icons.ts:18); qa_opt_skill(skill2.txt:18, skill*.txt(연결본):18) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 18번) |
| `skill/19.webp` | 연결됨 | src_inline(skill-icons.ts:19); qa_opt_skill(skill2.txt:19, skill*.txt(연결본):19) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 19번) |
| `skill/2.webp` | 연결됨 | src_inline(skill-icons.ts:2); qa_opt_skill(skill1.txt:2, skill*.txt(연결본):2) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 2번) |
| `skill/20.webp` | 연결됨 | src_inline(skill-icons.ts:20); qa_opt_skill(skill2.txt:20, skill*.txt(연결본):20) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 20번) |
| `skill/21.webp` | 연결됨 | src_inline(skill-icons.ts:21); qa_opt_skill(skill2.txt:21, skill*.txt(연결본):21) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 21번) |
| `skill/22.webp` | 연결됨 | src_inline(skill-icons.ts:22); qa_opt_skill(skill2.txt:22, skill*.txt(연결본):22) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 22번) |
| `skill/23.webp` | 연결됨 | src_inline(skill-icons.ts:23); qa_opt_skill(skill2.txt:23, skill*.txt(연결본):23) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 23번) |
| `skill/24.webp` | 연결됨 | src_inline(skill-icons.ts:24); qa_opt_skill(skill2.txt:24, skill*.txt(연결본):24) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 24번) |
| `skill/25.webp` | 연결됨 | src_inline(skill-icons.ts:25); qa_opt_skill(skill2.txt:25, skill*.txt(연결본):25) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 25번) |
| `skill/3.webp` | 연결됨 | src_inline(skill-icons.ts:3); qa_opt_skill(skill1.txt:3, skill*.txt(연결본):3) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 3번) |
| `skill/4.webp` | 연결됨 | src_inline(skill-icons.ts:4); qa_opt_skill(skill1.txt:4, skill*.txt(연결본):4) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 4번) |
| `skill/5.webp` | 연결됨 | src_inline(skill-icons.ts:5); qa_opt_skill(skill1.txt:5, skill*.txt(연결본):5) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 5번) |
| `skill/6.webp` | 연결됨 | src_inline(skill-icons.ts:6); qa_opt_skill(skill1.txt:6, skill*.txt(연결본):6) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 6번) |
| `skill/7.webp` | 연결됨 | src_inline(skill-icons.ts:7); qa_opt_skill(skill1.txt:7, skill*.txt(연결본):7) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 7번) |
| `skill/8.webp` | 연결됨 | src_inline(skill-icons.ts:8); qa_opt_skill(skill1.txt:8, skill*.txt(연결본):8) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 8번) |
| `skill/9.webp` | 연결됨 | src_inline(skill-icons.ts:9); qa_opt_skill(skill1.txt:9, skill*.txt(연결본):9) | skillIconPng 동적 인덱스 phase1/src/main.ts:4154 (src/skill-icons.ts 인라인 9번) |
| `title/bg-field-hd.webp` | 목업 전용 | — | 타이틀 아트 매핑 phase1/src/main.ts:211 (단, repo/assets/bg-field-hd.webp 전신 원본 바이트) |
| `title/comp-somi.webp` | 목업 전용 | — | 타이틀 아트 매핑 phase1/src/main.ts:212 (단, repo/assets/comp-somi.webp 전신 원본 바이트) |
| `title/hero-knight-f.webp` | 목업 전용 | — | 타이틀 아트 매핑 phase1/src/main.ts:211 (단, repo/assets/hero-knight-f.webp 전신 원본 바이트) |
| `title/obj-lighthouse.webp` | 연결됨 | file_assets(obj-lighthouse.webp); dist_assets(obj-lighthouse-D8FZAzCZ.webp); qa_assetpacks(pack0.txt:obj-lighthouse-D8FZAzCZ.webp) | 타이틀 아트 매핑 phase1/src/main.ts:212 (단, repo/assets/obj-lighthouse.webp 전신 원본 바이트) |
| `title/sword-rune-logo.webp` | 누락 | — | 로고 이미지 참조 없음 — index.html #titleLogo 텍스트(h1) 대체 |
| `world-bg/meadow.webp` | 연결됨 | qa_pack(lite-world-meadow.js:world-bg:meadow) | 동적 키 phase1/src/b-assets.ts:317 (regionId='meadow') |

## 같은 키·다른 바이트 (덮어쓰기 위험)

- `bag-frame/blue.webp` 승인 30722B sha256=`8c2597852ed6…` vs public_pack/hud-menu-extra.js:bag-frame:blue png 65550B sha256=2fb523e64485…; qa_pack/hud-menu-extra.js:bag-frame:blue png 65550B sha256=2fb523e64485…
- `bag-icon/weapon_sprout_staff.webp` 승인 23280B sha256=`dca7d2066e1b…` vs qa_pack/core-11.js:bag-icon:weapon_sprout_staff png 418698B sha256=371f2971694f…
- `bag-icon/weapon_wind_bow.webp` 승인 36214B sha256=`b08312940c2d…` vs qa_pack/core-12.js:bag-icon:weapon_wind_bow png 580572B sha256=72846f80beae…
- `hud-component/panel_cream.webp` 승인 76362B sha256=`eed408e5bc12…` vs public_pack/hud-menu-extra.js:hud-component:panel_cream png 116783B sha256=b17ba05f7852…; qa_pack/hud-menu-extra.js:hud-component:panel_cream png 116783B sha256=b17ba05f7852…
- `hud-icon/filter_all.webp` 승인 28058B sha256=`d29a112534a8…` vs public_pack/hud-menu-extra.js:hud-icon:filter_all png 84343B sha256=9ea15bf395af…; qa_pack/hud-menu-extra.js:hud-icon:filter_all png 84343B sha256=9ea15bf395af…
- `hud-icon/filter_armor.webp` 승인 28048B sha256=`dffc4a8ec53f…` vs public_pack/hud-menu-extra.js:hud-icon:filter_armor png 85145B sha256=8fabcf0e65e1…; qa_pack/hud-menu-extra.js:hud-icon:filter_armor png 85145B sha256=8fabcf0e65e1…
- `hud-icon/filter_boots.webp` 승인 22434B sha256=`b8a55aca5031…` vs public_pack/hud-menu-extra.js:hud-icon:filter_boots png 71097B sha256=773e1b2cffb8…; qa_pack/hud-menu-extra.js:hud-icon:filter_boots png 71097B sha256=773e1b2cffb8…
- `hud-icon/filter_helmet.webp` 승인 22828B sha256=`a0094a67ad67…` vs public_pack/hud-menu-extra.js:hud-icon:filter_helmet png 76060B sha256=b864f86de42d…; qa_pack/hud-menu-extra.js:hud-icon:filter_helmet png 76060B sha256=b864f86de42d…
- `hud-icon/filter_necklace.webp` 승인 21404B sha256=`132e2e13da4b…` vs public_pack/hud-menu-extra.js:hud-icon:filter_necklace png 59087B sha256=a565ad0cafae…; qa_pack/hud-menu-extra.js:hud-icon:filter_necklace png 59087B sha256=a565ad0cafae…
- `hud-icon/filter_ring.webp` 승인 28426B sha256=`aec0aeee22a9…` vs public_pack/hud-menu-extra.js:hud-icon:filter_ring png 84950B sha256=cbc81af6b3bc…; qa_pack/hud-menu-extra.js:hud-icon:filter_ring png 84950B sha256=cbc81af6b3bc…
- `hud-icon/filter_weapon.webp` 승인 18768B sha256=`33e2ecc188bd…` vs public_pack/hud-menu-extra.js:hud-icon:filter_weapon png 53697B sha256=750aac2de6d6…; qa_pack/hud-menu-extra.js:hud-icon:filter_weapon png 53697B sha256=750aac2de6d6…
- `hud-menu-extra.js`(public+qa)는 로더가 참조하지 않아 현재 휴면 상태. 로드되면 `panel_cream`·`filter_*`·`bag-frame:blue`가 LITE_KEYS 보호 대상이 아니어서 승인 lite WebP를 PNG 원본이 덮어쓸 수 있다. `core-11/12.js`도 B_ASSET_PACKS에 없어 미로드 (staff/bow 승인 바이트는 lite-menu-3에서 공급).

## 승인 로고

- `title/sword-rune-logo.webp` 640×563, 111,868B, sha256=`3604a37f46faef5dd146c754c73558913b74e32913ffa76fc93da21e4c16d520`
- 런타임 연결: **없음 (누락)**. 모든 런타임 표면(public/qa 팩, src 인라인, repo/assets, dist, qa asset-packs/opt-parts)에 해당 해시 부재, 코드에 `sword-rune-logo` 참조 0건. 타이틀 로고는 `phase1/index.html` `#titleLogo` 텍스트(SWORD & RUNE / h1 검과 룬 / 새벽의 등대)로 대체 중. 디자인 preview.js:14만 `title/sword-rune-logo.webp` 사용.

## 운영 fallback 발생 지점

| 지점 | 코드 | 동작 | 현재 영향 |
|---|---|---|---|
| QA 팩 후보 | `phase1/src/b-assets.ts:68-78` `bPackCandidates()` | `/qa/` 경로에서 `lite-*`/`hud-*` 팩은 후보 로컬(`qa/integrated/assets-b`)만, 그 외 팩은 **운영 `../assets-b/` 먼저** → 실패 시 로컬 | 현재 B_ASSET_PACKS는 전부 lite라 운영 fallback 휴면. non-lite 팩(core-11/12류) 요청 시 운영 바이트가 후보를 가림 |
| 실행 로더 base | `phase1/qa/integrated/execution.html:4` `<base href="https://tomi-peter.github.io/sword-rune/">` | 가로채지 않은 상대 URL은 운영 origin으로 해석. 로더는 `SR_BASE=new URL('./',location.href)`와 `sr-asset.invalid` 플레이스홀더 가로채기로 후보 파일을 강제 | 가로채기 누락 상대 경로가 생기면 조용히 운영 바이트 사용 (검증 시 운영 origin 요청 0건 단언 필요) |
| public 팩 부족 | `phase1/public/assets-b/`에는 hud-essential-lite+hud-menu-extra 2개뿐 | Vite 빌드(dist)만으로는 lite-menu/enemies/world 팩 29개 승인 키가 없음. 그 키들은 qa/integrated/assets-b에만 존재 | 운영 배포본이 lite 팩을 별도 공급하지 않으면 해당 에셋은 placeholder(투명 gif+opacity:0)로 남음 |
| placeholder/SVG | `b-assets.ts:54` `bAssetUrl` PLACEHOLDER, `main.ts` potionIconSvg·SPRITE_FALLBACK | 팩 미로드 시 투명 gif, 물약 SVG, 레거시 스프라이트로 대체 | 실패가 화면상 조용히 숨겨짐 — 해시 검증 없이는 연결로 오인 가능 |
| SW 캐시 | `phase1/public/sw.js`(운영, /qa/ 제외), `public/qa-sw.js`(immutable 캐시 우선) | 운영 SW는 navigate 실패 시 캐시 index, QA SW는 assets-b/opt-parts/asset-packs 캐시 우선 | 구 캐시가 후보 바이트를 가릴 수 있음 — 검증 시 SW 비활성/캐시 버스팅 필요 |
| raw GitHub 베이스 | `b-assets.ts:10-19` `B_*_ASSET_BASE` (raw.githubusercontent 고정 커밋) | export만 되고 런타임 사용처 없음 (테스트만 참조). `character-g3.css:457` 스킬 아틀라스 PNG는 raw URL 직접 참조 | 아틀라스는 인라인 WebP와 별개로 외부 PNG도 로드될 수 있음 |

## 런타임 전수 로딩 자동 검증 제안

1. **정적 게이트 (이 스크립트)**: 승인 92경로 해시 vs 전 표면 해시 + 코드 참조 + 로드 팩 목록을 CI에서 단언. 판정이 연결됨이 아닌 항목은 허용 목록(로고/타이틀 축소 3종) 외 FAIL.
2. **요청 로그 단언 (Playwright)**: 후보 URL 로드 시 모든 요청을 기록해 (a) 운영 origin(`tomi-peter.github.io/sword-rune/` 루트, raw.githubusercontent) 요청 0건, (b) `assets-b/*.js`·`asset-packs/*.txt`·`opt-parts/skill*.txt` 요청이 후보 경로인지, (c) 404 0건을 단언. SW는 `serviceWorkers:'block'`으로 끄고 캐시 비활성 컨텍스트 사용.
3. **레지스트리 해시 대조**: 각 화면 진입 후 `window.__SR_B_ASSETS__`/`__SR_B_LITE__`를 덤프해 data URI를 디코딩, `crypto.subtle.digest('SHA-256')`로 승인 해시와 전수 비교. 같은 키 PNG 덮어쓰기(hud-menu-extra류)는 이 단계에서 검출.
4. **화면 강제 순회**: 타이틀→필드(meadow/forest 보스)→가방(필터 7종·등급 프레임·물약)→캐릭터 스킬탭(skill 1~25+아틀라스)→동료/퀘스트/설정을 자동 순회하며 `img[data-b-asset]` 중 placeholder(naturalWidth≤1 또는 `.b-loaded` 없음) 0건, Phaser 텍스처 존재(`textures.exists`)를 단언. 지연 로드 팩(core 8초 idle, 지역 팩)은 순회로 강제 트리거하거나 로더 Promise를 직접 await.
5. **바이트 단위 응답 검증**: 팩 파일 응답 본문을 가로채(route.fulfill 전 `response.body()`) 키별 해시를 승인표와 비교 — 화면에 안 뜨는 키(미사용 등급 등)까지 전수 검증 가능.
6. **결과 기록**: 실행 SHA·후보 URL·요청 로그·해시 대조 JSON을 증거로 남기고 PASS/FAIL/NOT_TESTED를 항목별로 기록. 실기기·운영 배포본은 별도 NOT_TESTED로 분리.
