# Native shop lot screening

Detached base eb0a334bcf393ca32693d66b8e4fd523f6df1d34 • Node 24.22.3

With KIT pointing at the unpacked directory, run from the clean checkout root.

```sh
git apply --check "$KIT/eb0a334bcf-shop-lot-screen.patch"
git apply "$KIT/eb0a334bcf-shop-lot-screen.patch"
node --test tests/prestige-shop-lot-screen.test.mjs tests/civ-fresh-prestige-lots.test.mjs tests/prestige-workday-observer.test.mjs
node --input-type=module < "$KIT/seat-readback.mjs"
```

No new flags. The fresh-lot runner authenticates its registered shop source and screens the full dry rectangle at its natural elevation. The native audit repeats the screen at the actual pose, including shifted and hill poses, before the four-candidate shortlist. See seatRefusals and firstSeatRefusal in the trial or native row. Counts are local to each stage.

The screen shares the strict planner's body and support sweep, ground-window rule and ten two-step paths with 1/8-block samples. It makes no prediction of future upper selection, fitted doorway shifts or actual support on unbuilt floors. The first mounted workplace checks actual interior support and collision before paving. Seats near the plot edge wait for paving. The original reopened, paved-world check, live workday, owner review, settlement, water, footing and source gates remain mandatory. No recorder change or approval authority.

## Read-only comparisons

seat.jsonl records two archived paired-world inspections on eb0a334bcf, using the checked-in arcane source family. earlyMs measures the lot check after source preparation. mountMs includes drafting the archived banks, opening the in-memory world and mounting the construction for comparison. mountedCheckMs covers the two seat checks. These single observations do not measure browser time or end-to-end speedup.

* Moonfrost 17666723 [2,-4] at [1876,7,-2809] rejected all ten paths at owner 118,-174. Its counter lies in 118,-176.
* Frostglass 1417612859 [6,-7] at [4850,8,-5138] retained eight mounted paths. Two were blocked.
* The reported -560,-76 owner is exercised only by a labeled translation of the real Moonfrost route. Neither private site A nor B was replayed or qualified. No new world, gameplay, paid action or publication.
