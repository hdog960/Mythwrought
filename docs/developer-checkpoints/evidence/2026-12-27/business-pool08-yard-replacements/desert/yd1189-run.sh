set -eu
cd /workspace/yd1189-shell
k=$1
case "$k" in forest|desert);; *) exit 2;; esac
base=/workspace/yd1189-input-$k
seal=4f4a1111b42b7816380529fd0d51ae64b5138a093d0acbae2e5653982465aa9e
export CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium NODE_COMPILE_CACHE=/workspace/yd1189-cache MW_PRESTIGE_PROFILE_ROOT=/workspace/yd1189-profiles MW_PRESTIGE_QUALIFICATION=1
test "$(sha256sum nonblock-stage-assets.json|cut -d' ' -f1)" = "$seal"
test ! -e "/workspace/yd1189-live-$k"
test "$(git -C ../yd1189 rev-parse HEAD)" = 0152ac06de78999c377b9f9a6475b3424453b458
if test "$k" = desert && test "$#" = 1;then test -s /workspace/Lane08-1189-Forest-Installed.zip;fi
node tests/yd1189-actual.mjs "$seal" "$base/native.json" "$base/pair.json" "/workspace/yd1189-live-$k" ${2+"$2"}
