set -eu
tag=$1
shift
manifest=$(python "$R/config.py" "$tag")
run=$W/$tag
case "$tag" in c0) site=$C/sites/c0 ;; mv5) site=$M/sites/mv5 ;; *) exit 1 ;; esac
identity=$(sha256sum "$run/exact-identity.json" | cut -d' ' -f1)
export MW_PRESTIGE_QUALIFICATION=1 LP_NUM_THREADS=3
export CHROMIUM_ARGS="--remote-debugging-address=127.0.0.1 --remote-debugging-port=0 --use-gl=angle --use-angle=gl-egl --ignore-gpu-blocklist --enable-unsafe-swiftshader --disable-dev-shm-usage --disable-vulkan --disable-gpu-watchdog --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows"
cd "$S"
node scripts/ci/build-stage-cache-manifest.mjs --check
tool=tools/civilization/prestige-installed-dispatch.mjs
node --experimental-vm-modules "$tool" probe "$W/dispatch.json" >"$run/deps.json"
node --experimental-vm-modules "$tool" run "$W/dispatch.json" "$manifest" "$site/native-pair.json" "$site/native-report.json" "$run/actual" "--exact-identity=$run/exact-identity.json#$identity" "--exterior-plan=$run/exterior-plan.json" "$@"
