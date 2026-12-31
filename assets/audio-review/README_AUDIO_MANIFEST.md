# Sword & Rune (검과 룬) — 오리지널 BGM & 효과음 산출물 명세서

- **제작 기준**: 따뜻한 중세 판타지 · 하늘섬 · 룬 마법 · 신비로운 등대 · 동화적 모험과 성장
- **제작 방식**: 오리지널 작곡 (보컬/가사 없음) · 실샘플 오케스트라/어쿠스틱 SoundFont(`FluidSynth` + `TimGM6mb.sf2`) + 하이브리드 DSP 효과음 + 2패스 리버브 테일 심리스 루프 렌더링 + 부드러운 워밍 EQ/소프트 리미터 마스터링
- **게임 코드 적용 여부**: **미적용 (검토·승인 대기)** — `Tomi-Peter/sword-rune` 저장소 코드는 변경하지 않음
- **원본 규격**: `WAV` 44.1kHz · 16-bit · Stereo
- **압축 규격**:
  - `OGG` (**Opus** 코덱, 48kHz, BGM `88kbps` / SFX `64kbps`) — 웹/모바일 기본 적용 권장 (저용량·고음질·갭리스 프리-스킵)
  - `MP3` (**LAME**, 44.1kHz, BGM `128kbps` / SFX `96kbps`) — 구형/iOS 웹 호환 폴백

## 용량 합계
| 구분 | 수량 | WAV 원본 | OGG (Opus) | MP3 (LAME) |
|---|---:|---:|---:|---:|
| BGM | 6곡 | 70.32 MB | 5.04 MB (`5,165.3 KB`) | 6.38 MB (`6,537.8 KB`) |
| SFX | 12종 | 2.59 MB | 156.3 KB | 190.6 KB |
| **합계** | **18개** | **72.92 MB** | **5.20 MB** | **6.57 MB** |

---

## BGM 목록 (6곡 · 65~74초 심리스 루프)
| # | 파일명 (확장자 제외) | 곡명 | 재생 시간 | 조성 · 템포 · 구성 | RMS / Peak | WAV | OGG | MP3 | 적용 상황 |
|---|---|---|---:|---|---|---:|---:|---:|---|
| 1 | `01_title_dawn_lighthouse` | 타이틀 — 새벽의 등대 | 73.85s | D Major · 78 BPM · 24마디 | -18.5 / -2.5 dB | 12.42 MB | 870 KB | 1,154 KB | 타이틀 화면 및 메인 로고 진입 |
| 2 | `02_dawn_meadow_village` | 새벽 초원·마을 | 70.00s | G Major · 96 BPM · 28마디 | -18.0 / -3.7 dB | 11.78 MB | 859 KB | 1,094 KB | 새벽 마을 · 초원 평화 구간 |
| 3 | `03_field_exploration` | 필드 탐험 | 68.57s | F Major · 112 BPM · 32마디 | -17.5 / -1.5 dB | 11.54 MB | 902 KB | 1,072 KB | 안개숲·사막·설원 등 필드 탐험 |
| 4 | `04_battle_normal` | 일반 전투 | 65.45s | E Minor · 132 BPM · 36마디 | -16.2 / -1.4 dB | 11.01 MB | 863 KB | 1,023 KB | 일반·정예 몬스터 전투 |
| 5 | `05_battle_boss` | 보스 전투 | 69.57s | D Minor · 138 BPM · 40마디 | -15.6 / -1.0 dB | 11.70 MB | 794 KB | 1,088 KB | 지역 보스 및 심연 최종 보스전 |
| 6 | `06_story_cutscene` | 스토리 컷씬 | 70.59s | A Minor → C Major · 68 BPM · 20마디 | -18.8 / -4.8 dB | 11.87 MB | 875 KB | 1,104 KB | 주요 스토리 대화·등대 재점화·회상 |

## 효과음 목록 (12종)
| # | 파일명 (확장자 제외) | 이름 | 재생 시간 | Peak | WAV | OGG | MP3 | 적용 상황 |
|---|---|---|---:|---:|---:|---:|---:|---|
| 1 | `sfx_sword_slash` | 검 베기 | 0.55s | -4.0 dB | 94 KB | 3 KB | 7 KB | 기본 공격 · 근접 스킬 타격 |
| 2 | `sfx_critical_hit` | 치명타 | 0.95s | -2.8 dB | 163 KB | 8 KB | 11 KB | 치명타 명중 강조 |
| 3 | `sfx_player_hurt` | 피격 | 0.45s | -4.8 dB | 77 KB | 3 KB | 6 KB | 아군/적 피격 충격 |
| 4 | `sfx_magic_attack` | 마법 공격 | 1.15s | -3.8 dB | 198 KB | 12 KB | 14 KB | 룬 마법 및 마법형 스킬 시전 |
| 5 | `sfx_heal` | 회복 | 1.55s | -4.5 dB | 267 KB | 17 KB | 19 KB | 힐 스킬 및 회복 효과 적용 |
| 6 | `sfx_potion_use` | 물약 사용 | 0.95s | -4.8 dB | 163 KB | 11 KB | 11 KB | HP/MP 물약 소비 시 |
| 7 | `sfx_level_up` | 레벨업 | 2.05s | -3.2 dB | 353 KB | 24 KB | 24 KB | 캐릭터 레벨 상승 축하 |
| 8 | `sfx_class_advance` | 전직 | 2.75s | -2.8 dB | 473 KB | 25 KB | 33 KB | 1·2차 전직 및 특화 해금 |
| 9 | `sfx_equip_enhance` | 장비 강화 | 1.25s | -3.8 dB | 215 KB | 14 KB | 15 KB | 장비 강화 성공 연출 |
| 10 | `sfx_item_pickup` | 아이템 획득 | 0.70s | -5.5 dB | 120 KB | 10 KB | 8 KB | 드랍 장비·보물상자·채집 획득 |
| 11 | `sfx_ui_tap` | 버튼 터치 | 0.20s | -10.0 dB | 34 KB | 2 KB | 3 KB | 메뉴 전환·탭·확인/닫기 클릭 |
| 12 | `sfx_boss_appear` | 보스 등장 | 2.85s | -2.0 dB | 491 KB | 22 KB | 34 KB | 보스전 진입 및 강적 등장 예고 |

## 심리스 루프 품질 검사 (WAV 기준)
- `01_title_dawn_lighthouse`: `73.85s` · 경계 점프 `L=0.0009 / R=0.0175` · OGG/MP3 디코드 PASS
- `02_dawn_meadow_village`: `70.00s` · 경계 점프 `L=0.0199 / R=0.0193` · OGG/MP3 디코드 PASS
- `03_field_exploration`: `68.57s` · 경계 점프 `L=0.0009 / R=0.0016` · OGG/MP3 디코드 PASS
- `04_battle_normal`: `65.45s` · 경계 점프 `L=0.0157 / R=0.0086` · OGG/MP3 디코드 PASS
- `05_battle_boss`: `69.57s` · 경계 점프 `L=0.0224 / R=0.0309` · OGG/MP3 디코드 PASS
- `06_story_cutscene`: `70.59s` · 경계 점프 `L=0.0007 / R=0.0014` · OGG/MP3 디코드 PASS

## 향후 게임 적용 시 권장 사항 (승인 후 진행)
1. **기본 로드 포맷**: `OGG (Opus)` 우선, 지원 불가 환경만 `MP3` 폴백 (총 ~5.2 MB, 필요 시 BGM은 장면 진입 시 Lazy Load하여 초기 로딩 부담 0에 근접).
2. **루프 재생**: `AudioBufferSourceNode.loop = true` 또는 `HTMLAudioElement.loop = true` — MP3는 인코더 패딩(약 26ms) 때문에 **정밀 심리스 루프에는 OGG(Opus) 권장**.
3. **모바일 웹 보호(T59 연계)**: `visibilitychange` 시 자동 일시정지/재개, BGM↔SFX 별도 볼륨/음소거, BGM 전환 시 0.6~1.0초 크로스페이드, 동일 SFX 쿨다운(`50~80ms`) 및 동시 재생 제한.
4. **대용량 주의**: `WAV` 원본은 GitHub `gh-pages` 배포 번들에 넣지 않고 별도 아카이브로 보관.
