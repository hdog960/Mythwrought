# Session 07 browser evidence — detached commerce panel

Actual local Chromium 144.0.7559.96 via Playwright, Node 22.16.0 syntax check. Git hash-object matched commerce-interface.mjs blob 1c91b50e280d0f1a23c3cb59d2d7eadc932ab538 and adventure-journal.css blob 9bc3a30ef13d51b6d14e1e9a6f208b2e4922dd6c. Browser script injected exact UI source with only the leading export keyword removed and exact CSS in a minimal document; controlled fixture host, no production game, actual merchant, currency, storage or transaction. Headless Chromium mobile/touch emulation.

| Viewport | Passed |
|---|---:|
| 667x375 | 13/13 |
| 844x390 | 13/13 |
| 956x440 | 13/13 |
| Total | 39/39 |

Each viewport: mount; every button min44px width and height; no document horizontal overflow; touch quote preview; first ambiguous submission exactly once; offer removed; duplicate confirm blocked; unverified recovery denied; close removes panel; remount locks on owner pending state; verified recovery unlocks; next successful trade once; no page errors. Fixture stores pending in memory (not durability evidence). UI and CSS source digest authenticated locally. Native Git checkout DNS failed; exact source bytes copied and verified individually. Node syntax check succeeded. No actual native game ESM, WebKit, IndexedDB, installed offline PWA or physical iPhone qualification.

Reproduce with a minimal document with viewport meta, root element, these exact source blobs (import module or remove export only for script injection), and controlled owner ports matching tests/age-of-discovery-trade-recovery.mjs. Use real touch taps at all three viewports and verify status before proceeding. No broad CI dispatched. The host must durably preserve the exact pending attempt before submission and recover its actual canonical result; UI does not guarantee durable locking on its own.
