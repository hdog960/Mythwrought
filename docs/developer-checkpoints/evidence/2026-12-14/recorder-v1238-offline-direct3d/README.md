# Installed v1238 Recorder and Save Video

The exact materialized v1238 stage from `0dbd854c` served the 1,480-entry manifest `892426498026f57b6206e33c17f1f7a504182e08430580023d38df9ecdd36cb5` on loopback. The harness ran from checkpoint `4553d037ca96a2a424df5c5ac51ae2843c88175c` using `node tests/gameplay-recorder-browser.mjs --offline --default-gpu`, Chromium `159.0.8154.58`, Intel Direct3D 11 and the 932 × 430 mobile viewport. It independently decoded every frame of both original H.264 downloads. Both previews played actual moving gameplay after the worker's disconnected reload. The historical schema-1 save stayed byte-identical and the check found no browser or WebGL errors. [Raw execution proof](original-video-proof.json) · [Stock viewport](real-game-932x430.png)

| Original clip | Duration | Bytes | Distinct frames | SHA-256 |
| --- | ---: | ---: | ---: | --- |
| [Manual stop](real-original-game-three-second.mp4) | 3.130667 s | 209,617 | 40 | `6da4124be3b2203e22d558215c71c913a98f88f64fb6aca660fba37fbb429cfc` |
| [Automatic stop](real-original-game-20-second.mp4) | 20.000367 s | 2,501,368 | 479 | `44df70bc7cb26f356e78ca2a3c3366d2e46c1a4b49a3980491ac587e335a3942` |

The separate Linux run and the creator's physical iPhone Home Screen Preview, Save and native Share have their own acceptance requirements.
