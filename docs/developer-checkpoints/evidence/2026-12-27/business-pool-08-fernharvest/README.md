# Lane 08 · Fernharvest Seven-Spur Granary

**One new verified job at one ordinary site.** Use the top-level patch on detached development c69251e29a3eb749c76ca4b6df760cf3f5bbcb16 (#589). The patch also passed on 6dc6d018. The eight existing Town grain rows remain intact. No publication, reservation, queue change or catalog admission. Dot retains live owner review and two-site qualification.

## Installed proof

- **r1:farm-barn:enchanted-forest:large:003**
- Original f41877251d5ec8f585cf61453b4020fbd35ba4cdb27fcfc3bd84c38b1377bfad
- Placement contract a6c64a1e484cfc0a02db090456d7a810669481811ad9bcf11c4ee61eede8915e
- Elderreach · Enchanted Forest Town · civ:surface-v1:1417612859:-277:13 · origin [-212301, 13, 10048] · turn 0
- The barn worker followed the 43-point grain route between the grain hall and cart reception. The original cart bench is 171 at [14,1,9] and the grain table is 172 at [36,1,42]. All 16 furnishings and all 17,125 authored cells matched both stock images. The player started at the grounded visitor cell. No full journey from spawn is claimed.
- The first completed workday restocked one Threshed Grain. The player confirmed a 120-coin purchase. Inventory gained one, the wallet held 880, the merchant held 1,120 and stock returned to zero.
- Settings Save reported “World edits verified and saved”. The origin stopped and the connection probe returned ECONNREFUSED. A fresh Chromium process restored the same worker and all seven owners offline. The workday and paid ledger matched byte for byte. Four original PNGs accompany the receipt.
- The supervisor recorded 46,982 ms of 90,000. The 11-tread approach checks the original seven-column recess. Y13 places the original roof above the surface section. The stock fenced construction writer and version 14 road journal kept both stages within the 2,097,152-character limit. Actual record lengths were 1,739,880 and 962,793. No changes to save formats or caps.

## Verification

The installed session used a71b2a6007e39194718ffb986ae640196685f64f (#588) with the historical patch. The manifest and receipt retain those bytes. The forward check used the saved images and stock readers on #589. No gameplay was repeated. The native summary records the placement step only. The completed gameplay proof is in sites/fernharvest/report.json and job-ready-receipt.json.

1. Apply Lane08-Fernharvest-c69251e2.patch to an isolated checkout at the forward revision. From the extracted bundle run `bash check-forward.sh /path/to/patched-game`. This checks both stock images, exercises single and batch Git receipt readers, rejects altered companions and runs a local pool projection. The 40 focused tests are recorded in checks/current-tests.log.
2. To reproduce the original pins, use a separate checkout at the historical revision with historical/session-a71b2a60.patch alone and run `bash verify.sh /path/to/historical-game`. All 34 historical tests passed. The launcher and custody files are preserved. No browser replay is required.
3. Run `sha256sum -c SHA256SUMS` in the extracted bundle. The historical lot directories contain compact refusal reports for distinct supervised requests. The estimates there are advisory.

## Remaining work

Of 69 originals, 45 were admitted and eight had registered receipts before this delivery. The current review read 589 receipt files and 160 review files. Both prior #587 receipt hashes match development. The supplied queue revision was 1109. No live queue snapshot was available. The historical site screen carries no reservation authority.

The 15 holds and individual next steps are in [remaining-15.csv](holds/remaining-15.csv). The audit checked 159,569 placements. Mosswhorl is the best seed-duty review candidate. Glimmerroot and Sleetgrove have no approved agricultural operation. Twelve greenhouses have no crop or genuine worker. Eleven have passive access declarations only. No separate household farmland original was found in Alpha. Recheck with `node runners/holds.mjs /path/to/patched-game /path/to/pinned-builder [geometry-cache]`.

## Key SHA-256 values

    bf437de1c5c3ef9fb860752df7f5d3748ea017f046439ef9e0e33b7af8e287a9  Lane08-Fernharvest-c69251e2.patch
    7050ed0f3eb2d71c8c305912e3f2332726c4b217dea95bd0ee58b2bc07216bb4  sites/fernharvest/job-ready-receipt.json
    9be4ab1abca74ec2f74629cf87a6bc8a4196ee69da37113568b4fbdfa4d80f70  sites/fernharvest/report.json
    d45d8414020b982461e215cb6311a01bad435c69ff623e7d150c71ae46157605  sites/fernharvest/pair.json
    df7871fe570f68cf427972a8489cd76378f65c99d18b39d5f398159832ce0d83  sites/fernharvest/private-manifest.json
    0c090d225a03e54e1056e963ac3cb0c8ee7734d040ba30c6551730c4bcceee78  sites/fernharvest/native-report.json
    85fd00f5f0353f8b52cd5d2fb7fa584fc8ab9099ce6baee55e57262c0929a268  sites/fernharvest/ledger.json
    2111daa890db06649fc2d6db5d117459515ea78282469429d56dbb0c6226a114  sites/fernharvest/workday.json
    85fd00f5f0353f8b52cd5d2fb7fa584fc8ab9099ce6baee55e57262c0929a268  sites/fernharvest/cold-ledger.json
    2111daa890db06649fc2d6db5d117459515ea78282469429d56dbb0c6226a114  sites/fernharvest/cold-workday.json
