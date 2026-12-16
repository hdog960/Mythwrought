# Duplicative RPG historical outcomes on exact v1303

The stock Settings updater carried the closed Kite revision 7 and Needlewatch revision 182 into the exact v1303 package, `20261216-original-receiving-rc1`. Receiving code was `8b4dd0dd7c0c5ba4adda3f3990500feb9ab73b7e` at verified canonical checkpoint `ead88fbdcb681e1fb18feb7eaedca0a8f76a1beb`. Manifest SHA-256 `2740538fc58f11d2be9211ed7df3658e68796f3e8252d2006ac3af8e6b82c68c`, worker SHA-256 `ca7298ca1e716aa08e859e11f7f29065c5f1a481e8c8ad1b8892db3fd4e55bed`, and shell SHA-256 `d54792e931458b42bba8d577d1d23e16a30f835acd7588391291c048b324c29a`. The existing 1,512 worker-cache URLs were verified. The original saved profiles and the balanced rendering preset were preserved. [Original Kite stock save](business-v1272-kite-exact-cold.json) · [Original Needlewatch award receipt](business-temporal-quest-achievements-v1298.md)

## Kite historical acquisition and independent recovery

An original Goblin exercised normal stock combat health and ended the first life after 58.545 seconds of encounter time. The completed archive preserved the exact revision 7 prefix and both verbatim quill receipts, then ended at canonical time 206.050 seconds. Life two returned to the original world at full health with all 1,858 discoveries. Its ordinary inventory remained empty. The past actor received one quill at the recorded 176.690-second action and its second at 177.950 seconds. The browser observed those transitions at 176.700 and 178.000 seconds. The Settings Save committed revision 23 at 178.130 seconds. The first-life archive has 16,514 rows, 331,955 bytes and SHA-256 `d55ae6e4ef2e4d91b529072571ed47df1106318d99f45d5eb7a05f1122763f61`. [Warm stock evidence](business-v1303-kite-history-warm.json)

A separate Chromium process opened the same saved clone with the origin stopped, TCP refused and the worker-bypassed network reporting `net::ERR_INTERNET_DISCONNECTED`. It recovered revision 23 and matched the complete archive and exact owner data. Both quills projected to the historical actor before its recorded death. No quills appeared in the current actor or stock inventory. All 1,512 installed asset digests matched and no browser errors were recorded. [Independent cold evidence](business-v1303-kite-history-cold.json)

The successful warm session took 344.870 seconds and the verified independent cold took 25.173 seconds. The first independent cold also recovered both quills. Its verification stopped on an empty-tape JSON field representation. The retained refusal lasted 13.496 seconds and its report SHA-256 is `f39d8a4a11f1bdec17a67b8e13fbfb51be8b1742fc16aff803264b101e35c4be`. The follow-up normalized the field and reopened the identical stock Save. First substantive stock update through closed verified recovery took 668.173 seconds, including coordination and diagnostics. Overall elapsed from the first harness start was 733.330 seconds. Warm and passing cold reports have SHA-256 `b1c432230a474fbfe7a1ed39a9740d4eeb93e6838fe5215da5c5f5e5917a431e` and `570afa643846e158c83388a28f126b3475fc72b654bfc3b3ffe4957e00285e7f` respectively.

## Needlewatch death and archive recovery

The current stock Journal displayed Both Directions and A Steady Reading before death. The controlled Goblin encounter triggered an observed wound to 93 health and ordinary death at canonical time 1,808.270 seconds. Life two recovered at 100 health with the original identity and 4,731 discoveries. Its new Journal showed neither award. The normal Settings Save reached revision 198. Its sealed archive contains 161,565 rows and 2,935,782 bytes, SHA-256 `5d5a375519dc8093c1d6bc6c11769f431f1d374acd6b3696e3782d3bf47ed678`. The original revision 182 prefix, both exact award receipts, original owner ledgers and seven separate historical saves matched.

The independent disconnected process reopened revision 198 from the v1303 worker cache. Raw TCP and an independent HTTP request both returned `ECONNREFUSED`, and Chromium reported offline. The earlier CDP transport probe stalled before recovery and its raw failure is retained by digest in the archive report. The recovery reused the actual saved revision without repeating the death or writing a new checkpoint. The archived awards are due at canonical 1,768.640 seconds. Installed projection at that timestamp and subsequent cold recovery remain pending when this archive evidence was captured. [Independent archive recovery](business-v1303-needlewatch-history-archive.json)

The current Civilization totals are 207 of 3,030 original buildings and 20 strict settlements. The latter comprise 16 villages, three towns and one city across seven of 15 biome and class combinations and 11 independent seeds. [Terrain qualification correction and blocked bathhouse opening](business-terrain-material-audit-vertical-phase.md)

## Reproduce the Kite qualification

Run from the repository root with Node 24 or newer and Playwright 1.58.2. Set `KITE_ORIGINAL_PROFILE` to the authenticated original closed v1272 r7 profile, `KITE_STAGE_DIRECTORY` to exact sealed v1303, `KITE_RUN_DIRECTORY` to a new private directory, and `CHROMIUM_EXECUTABLE_PATH` to the pinned Chromium executable. Use `NODE_PATH` if Playwright is installed outside the repository. Keep the original loopback port 49259 free. The portable runner passed syntax and exact pin preflight. The earlier pinned working variants produced the installed reports above.

```sh
node tests/duplicative-rpg-kite-history-browser.mjs --preflight
node tests/duplicative-rpg-kite-history-browser.mjs --warm
node tests/duplicative-rpg-kite-history-browser.mjs --cold
```

The cold command uses the verified warm run directory after the warm Chromium process closes. [Reproduction runner](../../../../tests/duplicative-rpg-kite-history-browser.mjs)
