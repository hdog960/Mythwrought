# UNVERIFIED original Gatehouse native vertex palette

The verified canonical base is checkpoint 1303 at `ef0272eda156050e833420659de134f3a8067881` on `dev/business/mythwrought-alpha-civilization-20261203` in `hdog960/Mythwrought`. Its recorded implementation is `66244fd6fb1011ba1d716898cfe8e87d8018ae9a`, staged v1276, with Personal session `personal-20261214-alpha-takeover-01`. The tested detached implementation was `426bad6a64545b6eff2aa492181791065d42221a` on runtime `e71b95566203e4e15c3aa57237a3d7c74379762a`. Its five changed files carry forward byte-for-byte at the recovery base. The canonical checkpoint already contains the earlier read-only palette calculation.

- Added standalone final-buffer encoder and reader with no current renderer activation. [Native codec](../../../../src/terrain-section-palette.mjs)
- Added focused tests for unchanged stock index order, exact signed-zero and NaN payload bits, malformed bank and element dimensions, both dictionary overflows and one-byte stage and upload refusals. [Focused tests](../../../../tests/terrain-section-palette.test.mjs)
- Extended the fixed authored Gatehouse assay with a direct-palette mode and its two attached evidence files. [Runner](../../../../tools/civilization/audit-temperate-gatehouse.mjs) · [Scoped notes](../../evidence/2026-12-14/original-mill-function-and-next-gatehouse.md) · [Direct result](../../evidence/2026-12-14/original-temperate-small-gatehouse-direct-palette.json)

The focused suite passed all three tests. The exact original north-facing Temperate small Gatehouse version `012edd5fbbda042dd59aa2451dccf2f231c4b4327cdebbc3b0880caaace6b4f1` used phase `[12,17,12]` and physical section `sky:2,1,0`. The codec wrote 27,492 final 24-byte rows. It retains every bit of 35,298 ordered original triangle rows and the original UInt16 index bytes, with SHA-256 `755c639ea00d35e873cceeb1369bdc9923416f3df4905bb2d1cbd1f8eaf40843`. The RGBA-aligned RGB table uses 784 logical bytes and the material table uses 12. Counting all 5,120 allocated dictionary bytes and the original live inputs gives 2,006,252 staged bytes. The projected upload is 731,200 bytes. The respective headroom is 90,900 and 153,536 bytes. The known refused nine-float output stays outside the direct path. Codec and reconstruction took 57 ms of the 558 ms native probe. The report SHA-256 is `f876180b70859ea58c63a460b6bde2e19c8dcdf4d6568fef939a55d1b5cc51c9`. [Original issued compositor refusal](../../evidence/2026-12-14/original-temperate-small-gatehouse-first-composed-refusal.json)

Fetch the recovery reference recorded in the canonical handoff and inspect only these five carried files in a detached checkout. Use Node 26.15.0 and the authorized frozen Builder checkout at `adcdef7351e4c18a0129c50624cad4f7889e828b`. The repository carries the evidence and commands. Any incoming canonical edits use the existing writer lease.

~~~text
node --test tests/terrain-section-palette.test.mjs
node tools/civilization/audit-temperate-gatehouse.mjs PINNED_BUILDER --direct-palette FRESH_REPORT.json
~~~

The next integration boundary is a private stock compositor and draw path for this exact section. Verify packed attribute and palette upload, bit-exact shader reconstruction, UV/color parity at the existing views, effects on resident and staging totals, fallback, context recovery, retirement and offline reopen. Keep the independent Pack 3 hybrid GPU proposal's scope and evidence intact. Full Gatehouse access and original terrain, WebGL, installed-device qualification, physical iPhone and production admission remain open.
