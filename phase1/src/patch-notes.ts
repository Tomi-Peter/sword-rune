// Single data source for the patch version shown on the title screen and
// the independent patch-notes menu opened from settings.
//
// RELEASE RULE (mandatory QA / deployment condition):
// Every patch deployment MUST prepend a new entry here (version, release
// date, 3-5 headline changes) in the same change that bumps the version.
// vite.config.ts fails the build when PATCH_VERSION is set to a version
// that does not match the newest entry below, and patch-notes.test.ts
// validates ordering/shape, so a release cannot ship with stale notes.
export interface PatchNote {
  version: string; // e.g. 'r137'
  date: string; // release date, YYYY-MM-DD
  changes: string[]; // 3-5 headline changes
}

// Newest first.
export const PATCH_NOTES: PatchNote[] = [
  {
    version: 'r142',
    date: '2026-12-29',
    changes: [
      '실기기에서 게임이 움직이지 않던 오류를 수정했습니다',
      '화면 터치 이동이 주소창 크기 변화 뒤에도 동작하도록 보강했습니다',
      '무거운 에셋 팩을 진입 뒤로 미뤄 첫 화면 멈춤을 없앴습니다',
    ],
  },
  {
    version: 'r141',
    date: '2026-12-29',
    changes: [
      '스킬트리·공통 UI·타이틀 로딩 최적화를 올바른 배포 경로로 복구했습니다',
      '설정 패치 내역 화면을 복구했습니다',
      '타이틀 로딩 중 진행률을 표시하고, 눌러두면 준비 완료 시 자동 시작합니다',
      '앱 설치를 설정 메뉴로 옮겨 화면 겹침을 없앴습니다',
    ],
  },
  {
    version: 'r139',
    date: '2026-12-29',
    changes: [
      'r138에서 HUD와 하단 메뉴가 사라지던 심각한 오류를 수정했습니다',
      '타이틀·프로필·미니맵·퀘스트·하단 6메뉴 표시를 복구했습니다',
      '전투 화면에서도 메뉴와 HUD가 정상 표시되도록 검증했습니다',
    ],
  },
  {
    version: 'r138',
    date: '2026-12-29',
    changes: [
      '스킬트리를 액티브·패시브·각성 30개 통합 상향 성장 구조로 개편했습니다',
      '전 메뉴 높이·위치와 헤더·버튼·탭을 가방 기준 공통 규격으로 통일했습니다',
      '타이틀 로딩을 최적화해 모험 시작까지의 시간을 크게 줄였습니다',
      '설정에 패치 내역 화면을 추가했습니다',
      '앱 설치를 설정 메뉴로 옮겨 화면 겹침을 없앴습니다',
    ],
  },
  {
    version: 'r137',
    date: '2026-12-29',
    changes: [
      '스킬 선행 조건에 필요 탭·스킬·레벨을 표시하고, 눌러서 바로 이동할 수 있습니다',
      '스킬 프리셋을 자동빌드로 바꾸고 하단 고정 버튼으로 정리했습니다',
      '전투 중 안내 문구를 제거해 화면 공간을 넓혔습니다',
      '스킬 포인트(SP) 표시를 스킬트리 상단으로 옮겼습니다',
      '작은 화면(360×674)에서 스킬 목록 스크롤과 하단 버튼을 안정화했습니다',
    ],
  },
  {
    version: 'r136',
    date: '2026-12-28',
    changes: [
      '능력치 화면을 새 콘셉트 레이아웃으로 개편했습니다',
      '직업·전직 화면을 새 콘셉트 레이아웃으로 개편했습니다',
      '스킬 화면을 개편하고 패시브 표시 밀도를 높였습니다',
    ],
  },
  {
    version: 'r135',
    date: '2026-12-28',
    changes: [
      '가방 화면 CSS를 안정화했습니다',
      '가방 에셋 표시를 복구했습니다',
      '운영 빌드 QA 기록을 정비했습니다',
    ],
  },
  {
    version: 'r134',
    date: '2026-12-28',
    changes: [
      '가방 아이템을 누르면 상세 팝업이 열립니다',
      '물약 구매·사용을 가방 팝업에서 바로 할 수 있습니다',
      '자동 장착·잉여 일괄 분해·세트 자세히 버튼을 한 줄로 고정했습니다',
    ],
  },
  {
    version: 'r132',
    date: '2026-12-28',
    changes: [
      '전투·성장 밸런스를 조정하고 캐릭터 외형을 적용했습니다',
      '각성 랭크 상한을 5에서 8로 확장했습니다',
      '사망 패널티와 자동 장착 판정을 개선했습니다',
    ],
  },
];

export const CURRENT_PATCH: PatchNote = PATCH_NOTES[0];

/** Version label shared by the title screen and settings patch notes.
 *  The build-injected __PATCH_VERSION__ wins when the release pipeline
 *  sets it (vite.config.ts guarantees it matches CURRENT_PATCH then);
 *  otherwise the newest patch-note entry is the version. */
export function currentPatchVersion(): string {
  return /^r\d+$/.test(__PATCH_VERSION__) ? __PATCH_VERSION__ : CURRENT_PATCH.version;
}
