# Floating Fix iPhone acceptance

Run this focused check before activating Celestial Frontier. The renderer test build is `20261211-floating-fix-device-candidate-rc1`. The current checkpoint records the source revision and desktop evidence. Use the isolated HTTPS candidate for this check. The existing Mythwrought icon remains the reference for the final Alpha update and save migration.

## On the target iPhone

1. Open the candidate in Safari and add it to the Home Screen as **Mythwrought Renderer Check**. Launch that icon in landscape. Under **Menu → Advanced → Game Updates**, confirm the displayed Build. Keep **3D pixel workload** on **Balanced** for the first run. Record the iPhone model and iOS version.
2. In **Menu → Test Code / Seed**, enter `180`, tap **GO**, and confirm if prompted. Tap **Set Day**. Open **Advanced → Device Check**, tap **Start Flight Capture**, then return to play. Enable **Creative flight** and double-tap **Jump**. In flight, hold **Up** or **Down** for altitude and use the normal movement and look pads.
3. Inspect the wide island from below and at close range. Look across the underside, cliff faces and seams while moving. Fly around the rim, cross several regions, pause over the crown, then double-tap **Land ×2** over solid ground. Continue normal flight, landing and ground play for about 10 minutes. Note any curved light or dark strips, holes, missed terrain transitions, flicker, freezes, touch dropouts or unexpected reloads. Take a screenshot if a visual defect appears.
4. Near the end of the route, open **Advanced → Device Check**, tap **Run Device Check**, and **Copy Report**. The flight capture reports finished foreground frame intervals, frame-time percentiles, the worst observed stall, native allocation and staging peaks, successful upload bytes, and physical streaming counts. Capture a second report at the underside if a defect appears there.
5. Place or mine one recognizable block in the test world and tap **Save**. Close the test app, turn on Airplane Mode, reopen the test icon and check the edit. Send the report, the offline result, your observations, and whether you accept the Floating Fix appearance and flight performance.

## Delivery and evidence

The candidate uses the normal Home Screen manifest and service worker on a separate origin. If you want to test a copy of an existing world on the phone, export from the existing installation and import only that copy in the test icon. The exact prior-release installation upgrade is rehearsed separately in WebKit. Final Alpha still requires the update on the existing icon, with the installed save, touch, performance and REC/Share checks for the finished build.

Use the actual target-device report and creator acceptance for the Floating Fix gate. A desktop rehearsal validates the candidate and its test route. [Floating Fix acceptance requirements](../civilization/UNIFIED_ALPHA_ROADMAP.md#d5--final-renderer-acceptance) · [Latest checkpoint](world-ascension.json)
