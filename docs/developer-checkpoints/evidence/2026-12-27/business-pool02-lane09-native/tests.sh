set -eu
cd l9-game
export MYTHWROUGHT_PINNED_BUILDER_DIR=/workspace/builder
export BUILDER=/workspace/builder
node --test tests/civ-reviewed-paired-general-store.test.mjs tests/civ-arcane-retail.test.mjs tests/civ-arcane-fixtures.test.mjs tests/civ-reviewed-jeweler.test.mjs tests/manual14-expanded-store.test.mjs
