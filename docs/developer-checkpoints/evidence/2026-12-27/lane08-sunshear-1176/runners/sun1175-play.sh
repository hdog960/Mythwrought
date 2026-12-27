set -eu
cd /workspace/sun1175-shell
export CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium
export NODE_COMPILE_CACHE=/workspace/sun1175-cache
seal=56e8c37c8d9d176a813e94cd403436db610c0f9da12ceb7a670389ad954e09e8
test "$(sha256sum nonblock-stage-assets.json|cut -d' ' -f1)" = "$seal"
test "$(sha256sum ../sun-evidence/native/pair.json|cut -d' ' -f1)" = f3a9a358769ef043b8191f1dbfdc9eba6aeaf91435753f24ecda3dedcf12646f
test ! -e "$1"
node sun1175-observe.mjs /workspace/sun-evidence/native "$1" "$seal"
