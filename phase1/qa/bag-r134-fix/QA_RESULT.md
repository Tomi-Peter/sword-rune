# BAG-R134-01/02 fix candidate QA

- Report: `QA_BAG_R134_XBTN_20261228.md` (main e59a771)
- Scope: `phase1/index.html` CSS only (scoped final block), QA script/result.
  No game logic, data, save, balance, asset, or other-menu change.
- BAG-R134-01: `.popcard #itemSheetClose` isolates the popup close from the
  legacy `#itemSheetClose` ID rules. Gold radial circle (30px), dark brown
  `#5a3d08` X, 44x44px touch box, relative in-header position. Worst
  gradient-stop contrast 4.57:1 (edge `#d9a83e`), mid stop 5.46:1.
  Header `.bag2Head .bagX` and other modals unchanged.
- BAG-R134-02: `#modal:has(.bag2)` anchored top 52px / bottom 82px
  (landscape bottom 68px), transform none; `#modalBody:has(.bag2)` padding
  2/6/4px; `.bag2` frame 12px, gap 3px, bottom padding 0; landscape grid
  columns 52px so one full row fits.

## Measured (headless Chromium, Android UA, real touch taps)

| viewport | HUD Lv gap | bottom gap | full rows |
|---|---|---|---|
| 320x568 | +3.06px | 19px | 3 |
| 360x740 | +1.91px | 19px | 4 |
| 390x720 | +0.75px | 19px | 4 |
| 390x844 | +0.75px | 19px | 5 |
| 412x915 | +0.75px | 19px | 5 |
| 430x932 | +0.75px | 19px | 5 |
| 844x390 | +0.75px | 19px | 1 (10 cols) |

Before: HUD gap -7.94..-10.25px, bottom gap 37..39px inside the modal
(plus the gap below the centered modal), popup X white 34px, contrast
1.20:1 worst stop.

Checks: popup X color/size/contrast, X tap closes, decompose confirm above
popup with cancel no-change, bottom buttons >=44px, overflow 0, broken
images 0, console errors 0, battle-notice bag at 390x844.
Unit tests 104/104 PASS, `tsc --noEmit` + vite build PASS.

NOT_TESTED: real-device Android Chrome address bar/rotation, Design Freeze
independent verifier (security block), original asset hash re-audit.
Live r134 unchanged; candidate only, no deploy.
