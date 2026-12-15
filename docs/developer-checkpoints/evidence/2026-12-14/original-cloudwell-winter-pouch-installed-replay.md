# Original installed Cloudwell Winter Handling Pouch replay

This mode uses the original seed `27206` Cloudwell Ring profile and extends the stock Wallrunner, Field Vial and Rime Needle Cluster journey first qualified in v892. The earlier runner's Playwright context was disposable, so this replay earns its own exact inputs. The old evidence is retained as route, source and control provenance. It supplies no stock or receipts to the fresh profile. [Original v892 Cloudwell receipts](../2026-12-12/v892-cloudwell-cold-sampler.json)

The new run uses the established grounded Wallrunner and vial inputs, and the original Rime sample stance and hours. It then stages once at the first Frostcrown herb and walks both locally connected legs to the second Tassel and White-lip Lichen. Four distinct original Gleamstep Rush cells supply the Fiber Mat, with a separately staged initial stand and three connected walks. The mounted original terrain matched before and after native surveying. The herb legs passed the native controls in 161/142 and 359/451 forward/reverse frames. The Rush legs passed in 30/47, 32/32 and 33/16 frames. [Exact plant and Rush cells, stances, rays and native courses](original-cloudwell-winter-pouch-route-native.json)

The installed runner verifies separate actual Gathering receipts for all seven original cells. It uses the stock inventory for the original 12-tick Fiber Mat, 26-tick Sleet Lining and 29-tick Winter Handling Pouch. It checks exact inputs, one exact output, earlier receipt preservation, immediate repeat controls, exact terrain during handcraft, the disconnected service-worker reopen and the historical schema-1 save. These checks qualify only gathering, crafting, and cold inventory and terrain recovery. The intended pouch grouping use remains separate. [Native recipe authority and exact timings](original-cloudwell-winter-handling-pouch-native.md)

Use the repository's [portable browser setup](../../../CROSS_CODEX_CONTINUITY.md), exact v1253 preview and a fresh report path.

```powershell
$env:VEILREACH_ORIGIN='http://127.0.0.1:49230/'
$env:FRONTIER_FRAME_EXPECTED_RELEASE='20261214-duneshift-and-cloudwell-rc1'
$env:FRONTIER_FRAME_EXPECTED_MANIFEST_SHA256='a5e8b78785d708c137801f3a6cf5faecefee24ac171c50b74bd2111d58ba4625'
$env:FRONTIER_FRAME_REPORT=(Join-Path $env:TEMP ('cloudwell-winter-pouch-'+[guid]::NewGuid()+'.json'))
node tests/frontier-frame-browser.mjs --cloudwell-winter-pouch
```
