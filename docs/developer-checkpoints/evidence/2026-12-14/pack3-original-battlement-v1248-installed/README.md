# Installed exact Sunward battlement render and cold recovery

The first v1248 run passed on release `20261214-battlement-and-halflight-rc1`, immutable manifest `e07d82a1f6dd883847be1fcfe08f8868e771115c092c344de9b9fbcf9ebd388c`, and exact candidate Pack 3 runtime `db9525253a0563740af0f8096d8eff3bdec0cd346c2dc829e35a024d40091a11`. The preserved raw report has SHA-256 `be1cd42d4858fc468775c7e1b119ae46a18614e6debf49e83fc3ecab767ea422`. [Raw first result](report.json) · [Source-authenticated native selection](../pack3-original-battlement-gates-v1245-native/README.md)

The fixture preserves 50 original Desert Small Gatehouse `pack3:070` pieces and their original relative cells and turns. It translates that exact section to the untouched seed 180 Veilreach owner `sky:4,4,7` for the stock renderer and save check. The released installed runtime drew 29,394 composed indices and used 546,444 bytes in the loaded owner. A second cold offline reload recovered the same verified overlay and both GPU buffers. The installed over-cap control used 57 identical authored pieces for 24,282 ordered inputs and refused without changing the control save. No GL errors, lost context, browser errors or GPU retries were observed.

Strict installed source-height and sky-art comparisons independently rendered the same exact source attributes and the candidate literal mesh. All four views matched the reference silhouette and stayed within one RGB value per channel. The above-detail and beneath sky views exercised 116,343 and 3,688 art-active pixels. The corresponding source-height views exercised 130,449 and 20,690. The two grounded captures were reviewed individually. They reproduce the original visible corner profile, repeating crenels and art on the exposed lintel. This isolated view omits the rest of the gatehouse and any proof of its full bearing structure. [Grounded draw](mw-v1248-pack3-battlement-installed-first-optical.json.grounded.png) · [Cold grounded draw](mw-v1248-pack3-battlement-installed-first-optical.json.grounded-cold.png)

Run the witness from the repository root with the pinned Builder checkout and a fresh report path. Set `VEILREACH_ORIGIN`, `CIV_BATTLEMENT_RELEASE`, and `CIV_BATTLEMENT_MANIFEST_SHA256` to the exact immutable stage. Use the existing Playwright installation and the external Chromium path if needed.

```text
node tests/civ-pack3-battlement-optical-browser.mjs <pinned-builder-root> <new-report.json>
```

Use `--native-only` to reproduce the natural owner and the over-cap control without launching Chromium. This installed pass qualifies only the original battlement section and the tested strict material sampling paths. The complete original layouts, natural gatehouse mounting, staffed defense workdays, production catalog decisions, measured device performance, and physical iPhone acceptance remain open.
