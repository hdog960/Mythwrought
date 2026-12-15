# First installed v1255 staged reconnect attempt

The isolated test used exact v1255 implementation `566e712df00e521aabd8217fc4bd58469c463b22` from checkpoint 1287 `dfb2723571317a5e26d8184c2aa5cdbe618db8f5`, plus the three harness-only changes as `e87a5da1b5c4157edb1a75795229773f96c4b6f7`. Chromium 159.0.8154.58 and Playwright 1.58.2 ran with new temp state and an ephemeral loopback port. The preflight verified all 1,490 staged assets.

The runner passed both expected candidate refusals and the previous-good offline screenshot and schema-1 save checks. The reconnect verified repaired network source `70069b97a76c7d434de1ce4e96a1f3d9f12465edbe96b2a724f9bf90f504e253`. A real candidate reached `installing` then `redundant` after the update request resolved while waiting for synthetic v1257. The candidate identity was unverified. This was the first terminal result after 31.201 seconds. The run ended before repaired cold recovery. The earlier native witness remains separate.

The production stage manifest digest was `d54b8cd9547f4e91d88808366bd35433953c24859914202099cb9422f4e6d144`. The worker digest was `3a0d521c704d147ac7b6fa438b152f50107525790b691851ded000ba169ad692`. The screenshot digest was `f8041b42c3543a2768950da3904be9742cc4d0db84e5c2147576ec0fe69695b6`. The exact failure, shell log, timing and offline capture are preserved in this directory.
