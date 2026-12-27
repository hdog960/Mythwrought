# Bridgefrost clerk • visual supplement for Root

Start with **west-aisle.png**. The clerk is visible head to foot in front of the west worktable. The stone support is to the left. The second and third views show the same moving clerk from the side and front. The creatures in the last view remain behind the clerk. The three full screenshots are unedited. Each has an authenticated player stance, target, actor and surrounding stock frames in observation.json.

The original source is `r1:greenhouse:snow:large:001` in Glazeway, seed 1417612859, region (116, 111), origin (89567, 11, 85602), zero turns. The original workday, visitor acknowledgment, Settings Save and stopped-origin cold proof remain in the 1163 archive. The unchanged report SHA-256 is `f66c4c34b919168447b4aa2c596fd9fa03966b332ae41a0830bee55e03c94d72`.

## Chain of evidence

1. The original closed profile was present at inv1163-play-bridgefrost-2/profile. Stock custody checks matched its History database, all three original document visits and both Session files to the original report and audit. The read-only 1163 verifier reproduced the archived local-verification.json byte for byte. The original 2,064-asset runtime passed its own manifest check.
2. The local storage log contains both the exact Settings Save workday that the original cold run saw on entry (`f1cf1b2b…`) and a later valid return movement (`975d0b9c…`). Only movement changed. Both records identify the same worker, placement, completed cycle 1, inspection and acknowledgment. The later movement was already on disk. The visual copy read that checkpoint on entry and retained it before and after capture. There was no rollback or replacement Save.
3. Chromium used a separate byte-identical copy of all 2,287 files. The original stayed closed and its complete file digest matched again after capture. The successful copy retained the three original document visits and added one offline launch. The HTTP origin refused connections before and after. The document came from the original service worker. Twelve cached hashes matched, including the exact source, Alpha scope, catalog, main module and worker code. Both the placement ledger and the site-specific registration matched the original IndexedDB bytes.
4. Only the visitor used the stock local camera helper. Each stance was on an authored walkable stone cell, grounded, noncreative, body clear and resident. The original cold actor handle ended in `-i`. The visual session's handle ended in `-j`. The persistent citizen ID, assignment and placement remained the same. The game tracked the restored actor returning along the existing aisle. The completed cycle stayed at one. No workday, acknowledgment, trade or Settings Save was replayed. The stock frame checks cover the local supporting cells for this actor capture. No exterior or whole-building visual qualification is claimed.
5. Three preliminary copy checks stopped before any capture. The first found extra blank tabs. The next two exposed the site-specific registration key and the need for the visitor to arrive before the owner appears. preflight-guards.json records those independent copies and their visits. Each started from the closed original. No preflight copy was reused for the successful observation.

## Verification

Use Node 24.22 and Python 3. From this extracted directory run the following with GAME pointing to a stock #613 checkout (be6c9e21c9441481bcc7a52cbd68af9ee7e0b7e7) and ORIGINAL to the previously delivered Lane08-1163-Inventory.zip.

```sh
sha256sum -c SHA256SUMS
node verify.mjs "$GAME" "$ORIGINAL"
```

This command reads evidence only. Omitting the second argument skips comparing all 23 original archive entries. The copy of the original report and companions, raw session and History files, two gameplay database logs and exact geometry are provided for independent review. The original browser profile and its full cache stay in the workspace. The production capture scripts are retained for source inspection only. Their relative paths refer to the historical workspace. No rerun is needed. The filesystem creation times recorded in the original visit audit were checked on the original profile before copying. ZIP extraction does not preserve creation times.

This is a supplemental actor view only. Root owns acceptance. No admission, publication or credit is claimed.
