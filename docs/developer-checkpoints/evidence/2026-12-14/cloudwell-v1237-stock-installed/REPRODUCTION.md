# Cloudwell Rim Circuit installed v1237 qualification

The fresh Chrome 159.0.8154.58 mobile-layout installation used implementation `3afef1d13f30d26254f42cfb506f0d40dbfbe2be`, release `20261214-native-ground-granary-rc1` and manifest SHA-256 `6a1638b40497f2a29f28c6947f1a1b4add73656653404c9b84a9e902d49d1378`. Source seed 27206, generator `mythwrought-world-ascension-v85-cloudwell-ring` and route identity `celestial-frontier-cloudwell-ring-v1` match the original course. The test started at the stock spawn and reached all 503 approach stops within the existing 0.14m limit. The [native orthogonal plan](../cloudwell-v85-rim-circuit-orthogonal-approach-native.json.gz) retains both original endpoints and the 286 stops recorded by the [first v1232 attempt](../cloudwell-v1232-first-installed-refusal/REPRODUCTION.md).

Ordinary Willowfield loaded and reopened its original site while the player was walking. The exact grounded pose `[284.6786045159904,4.999990730727186,286.48882705195666]` and yaw were preserved. After the verified owner became active with a current save lease, the scenario re-pressed its held W once using stock keyboard input. The earlier [v1232 installed displacement](../cloudwell-v1232-orthogonal-replay-refusal/REPRODUCTION.md) and [native collision diagnosis](../willowfield-v1232-pose-collision-native/REPRODUCTION.md) remain separate evidence.

The stock touch jump started the original ground updraft and reached the shelf. The four directed spans earned their original receipts at revisions 2–5, preceded by the ordinary journal start at revision 1. With the origin disconnected, the installed service worker reopened the byte-identical earned state, the journal completed the circuit at revision 6, and a second offline reopen retained the completed ledger byte for byte. The representative preexisting seed-179 schema-1 fixture bytes were preserved. Browser errors were zero. Physical iPhone qualification remains open.

The process completed in 396.575s with exit 0. Node 26.15.0 and Playwright 1.58.2 ran in a fresh temporary profile during a concurrent independent renderer run. The [raw report](report.json.gz) decompresses to 173,038 bytes with SHA-256 `dd2e05f17019c5a46e93b225400756793feadf6c558a7644f07157720c5a40d1`. The [run provenance](run-provenance.json) records the exact harness and native witness hashes. The browser closed and its temporary profile root was empty.

## Repeat on the private stage

Materialize the exact implementation from its verified checkout with `node tools/devkit/materialize-stage.mjs STAGE_DIRECTORY`, serve it on a private loopback port using the repository preview workflow, and use a fresh browser profile. From the checkout containing the harness commit `6187cf50bd6ac54aeb3c93709ce44c49507ccb93`, use Node, Playwright 1.58.2, and the installed Chromium executable. Set the actual loopback port and executable path for the local environment.

```powershell
$env:VEILREACH_ORIGIN = 'http://127.0.0.1:49202/'
$env:CLOUDWELL_RIM_RELEASE = '20261214-native-ground-granary-rc1'
$env:CLOUDWELL_RIM_MANIFEST_SHA256 = '6a1638b40497f2a29f28c6947f1a1b4add73656653404c9b84a9e902d49d1378'
node tests/frontier-cloudwell-rim-circuit-browser.mjs docs/developer-checkpoints/evidence/2026-12-14/cloudwell-v85-rim-circuit-orthogonal-approach-native.json.gz FRESH_REPORT.json
```
