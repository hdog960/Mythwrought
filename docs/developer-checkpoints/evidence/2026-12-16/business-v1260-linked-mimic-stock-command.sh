#!/usr/bin/env bash
set -euo pipefail
trial="$(cd "$(dirname "$0")" && pwd)"
root=/dev/shm/mws.vmvXYL
repo=/dev/shm/mythwrought-duneleaf-receiving.AkA2zcPR/canonical-evidence-1326
stage="$root/v1260-linked-mimic-sealed"
evidence="$repo/docs/developer-checkpoints/evidence/2026-12-14"
runner="$repo/tests/world-ascension-ordinary-adventure-browser.mjs"
export TMPDIR="$root/tmp" NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules
export CHROMIUM_EXECUTABLE_PATH="$root/chromium-disk-cap"
export VEILREACH_ORIGIN=http://127.0.0.1:49362/
export ALPHA_WA_DUNGEON_ROUTE="$evidence/original-underworld-30248-v56-lower-stair-native.json.gz"
export ALPHA_WA_SPAWN_ROUTE="$evidence/original-underworld-30248-v56-retained-spawn-native.json.gz"
export ALPHA_WA_MIMIC_COURSE="$evidence/original-underworld-30248-v56-mimic-hub-course-native.json.gz"
export ALPHA_WA_EXPECTED_RELEASE=20261214-return-mark-and-ochrehollow-rc1
export ALPHA_WA_EXPECTED_MANIFEST_SHA256=9fd4d0d802397b4c44fc73967a9c1d9f0bb869d14b0ac016023c291d1de31c56
export ALPHA_WA_ADVENTURE_PROFILE="$trial/profile"
export ALPHA_WA_ADVENTURE_REPORT="$trial/linked-stock-and-cold.json"
printf '%s  %s\n' "$ALPHA_WA_EXPECTED_MANIFEST_SHA256" "$stage/nonblock-stage-assets.json" \
  e60e8998aa8fe4d6e38f9286e98897d80549aa54d2440a6e452a78902821fee0 "$stage/sw-m5.js" \
  610c24f73a98b4ef81ecb5af964ae748d96207fa23a5803e8d943edacbe3c7dc "$stage/index.html" | sha256sum -c -
node "$runner" --rotated-surface-to-hub --linked-mimic-preflight
if [[ ${1:-} == --preflight ]]; then exit 0; fi
test ! -e "$ALPHA_WA_ADVENTURE_PROFILE"
test ! -e "$ALPHA_WA_ADVENTURE_REPORT"
# Comparable retained desktop profiles occupied up to 57 MiB.
test "$(df -B1 --output=avail /dev/shm | tail -1)" -ge $((60 * 1024 * 1024))
probe_origin() {
  python - <<'PY'
import errno,socket
with socket.socket() as stream:
    stream.settimeout(2)
    assert stream.connect_ex(('127.0.0.1',49362))==errno.ECONNREFUSED
    print('ECONNREFUSED')
PY
}
probe_origin > "$trial/origin-before-install.txt"
(cd "$stage" && exec node "$repo/tools/devkit/preview.mjs" 49362) > "$trial/preview.log" 2>&1 &
preview=$!
trap 'kill "$preview" 2>/dev/null || true' EXIT
ready=false
for attempt in {1..24}; do
  if curl -fsS --max-time 2 "${VEILREACH_ORIGIN}nonblock-stage-assets.json" >/dev/null; then ready=true; break; fi
  kill -0 "$preview"
  sleep .25
done
test "$ready" = true
node "$runner" --rotated-surface-to-hub --linked-mimic > "$trial/stock-run.log" 2>&1 &
runner_pid=$!
while kill -0 "$runner_pid" 2>/dev/null; do
  if jq -e --arg release "$ALPHA_WA_EXPECTED_RELEASE" '.release==$release and .linkedStockGenerator=="mythwrought-world-ascension-v56"' "$ALPHA_WA_ADVENTURE_REPORT" >/dev/null 2>&1; then
    kill "$preview"
    wait "$preview" || test "$?" -eq 143
    trap - EXIT
    probe_origin > "$trial/origin-refused-after-stock-creation.txt"
    break
  fi
  sleep 1
done
wait "$runner_pid"
test "$(cat "$trial/origin-refused-after-stock-creation.txt")" = ECONNREFUSED
probe_origin > "$trial/origin-refused-after-cold.txt"
jq -e '.stage=="complete" and .ordinaryCreation and .linkedMimic.terminal.revision==18 and .linkedMimic.exactColdRecovery and .linkedMimic.independentChromiumRestart and (.errors|length)==0' "$ALPHA_WA_ADVENTURE_REPORT" >/dev/null
