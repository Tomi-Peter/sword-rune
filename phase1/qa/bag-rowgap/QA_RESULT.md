# Bag item row-gap candidate QA

- Base: develop `5ab63d681ae93b9147e87061d47d00d1c032c632` (r135 production `ed71654`)
- Change: `phase1/index.html` bag grid `gap:6px 5px` -> `gap:3px 5px` only. Column gap, art, frame, buttons, logic, save unchanged.
- Fixture: equipment 64, potions 28, level 14.

## Measurements

| Viewport | Before row-gap / pitch / full | After row-gap / pitch / full |
|---|---|---|
| 390x844 | 6px / 101px / 25 cells 5 rows | 3px / 98px / 25 cells 5 rows |
| 320x568 | 6px / 84px / 15 cells 3 rows | 3px / 81px / 15 cells 3 rows |
| 844x390 | 6px / 86px / 10 cells 1 row | 3px / 83px / 10 cells 1 row |

Column gap stays 5px. Overflow X 0, broken images 0, console errors 0.

## Regression (390x844 real touch)

- Sort: 전투력순 -> 등급순 PASS
- Filter: 전체 68 cells -> 무기 25 cells PASS
- Popup open PASS
- Enhance: gold 6,361,474 -> 6,361,364, essence 39,366 -> 39,360 PASS
- Equip: uid applied to equipped PASS
- Decompose: items 64 -> 63 PASS
- Unit tests 104/104 PASS, `tsc --noEmit` + Vite build PASS

## NOT_TESTED

- Real device address bar / rotation / touch feel
- Design Freeze independent verifier
- ChatGPT independent QA
- GitHub Actions result is reported on the PR (not claimed here)
