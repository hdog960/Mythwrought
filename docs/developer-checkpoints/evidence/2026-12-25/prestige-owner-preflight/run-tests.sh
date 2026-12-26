#!/usr/bin/env bash
set -eu
node --test --test-concurrency=2 \
  tests/civ-prestige-owner-claims.test.mjs tests/civ-rank-ordinary-hill-parcels.test.mjs \
  tests/civ-road-ready-parcels.test.mjs tests/prestige-lot-supervisor.test.mjs \
  tests/civ-prestige-lot-phase-budget.test.mjs tests/civ-prestige-coarse-parcel-diagnostics.test.mjs \
  tests/prestige-frontage-detour.test.mjs
