# Original Wallrunner physical residency and retry preparation

The [first stock installed Cloudwell run](duplicative-cloudwell-v1276-installed-first-attempt.md) reached the original western stance. The day-active Wallrunner was absent while its exact physical section repeatedly refused renderer retirement admission. The raw run remains unchanged.

The portable native probe uses the exact seed `27206` v92 source and six poses from the first installed run. At actual route index 13, the player stood at `[576.510573255745,151.99999021606448,523.4815072562911]`, about 2.215 m from the authored perch. Both player body and `[577.5,152,521.5]` map to `sky:36,32,8`. The original perch has source block `401` below it and valid grounded body volume. The exact fauna owner accepted the perch when the native diagnostic published every physical section. Suppressing only the perch section yielded unknown body volume and refused its admission. The native control holds terrain, observer and daytime fixed. It does not stage an installed actor.

The cold renderer plans requested the true perch in all six original poses. Its native incoming terrain used 36,288 bytes. The other 24 planned resident sections included seven nonempty upper owners, so the existing limits admitted it as the eighth upper owner in the cold model. The first installed scene was warm after the continuous runway and spans. Its journal preserves retry keys but does not include the full warm resident map. The base `36,32` and perch `sky:36,32,8` both failed the retirement gate at attempt 7 while stationary, with retry timestamps 200.2 ms apart. A section-zero replacement adds no upper owner or bytes. Under a valid 25-owner ledger, a wanted section-zero replacement fails the old planner’s proposed extra slot if every current owner is still wanted. The canonical planner correction now accounts for the outgoing copy when it replaces the same key. It preserves old buffers through verified atomic upload and publication. [Native diagnostic data](duplicative-cloudwell-v1276-native-residency.json)

The browser continuation checks the exact signed `main`, retirement planner, world budget, fauna, mob, Gathering and temporal world modules. It still starts through the original New World menu in a fresh profile. It saves the originally reached Terrace on the normal stock menu before entering the guard area so the achieved movement can be recovered through the same profile. If the guard is absent at the already proved same-section observation stop, the harness briefly holds on that original grounded station inside the authored 2–19 m spawn annulus while awaiting the exact actor. It then reaches the western stance through the remaining original stops and holds to the existing four-damage, climb, melee, one Pad Scale receipt and disconnected exact cold checks. The added bounded wait uses no clock change, actor injection or terrain edits. The revision here leaves installed corrected-package combat and cold recovery pending.

```powershell
node tests/duplicative-rpg-cloudwell-wallrunner-residency.mjs $env:TEMP/cloudwell-v1276-native-residency.json
```

For the corrected package, set `VEILREACH_ORIGIN`, `DUPLICATIVE_WALLRUNNER_RELEASE` and `DUPLICATIVE_WALLRUNNER_MANIFEST` to the immutable package values recorded by the integrator. Run package preflight without a browser before reserving an installed lane. Use the existing Playwright and Chromium setup, a new report and a new short profile path.

```powershell
node tests/duplicative-rpg-cloudwell-wallrunner-browser.mjs $env:TEMP/cloudwell-corrected-package-01.json --verify-stage
$env:DUPLICATIVE_WALLRUNNER_PROFILE = "$env:TEMP/mw-cloudwell-corrected-p01"
node tests/duplicative-rpg-cloudwell-wallrunner-browser.mjs $env:TEMP/cloudwell-corrected-first-attempt.json
```
