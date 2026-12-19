#!/usr/bin/env bash
set -euo pipefail

reference_root="${MYTHWROUGHT_TEST_REFERENCE_ROOT:-${RUNNER_TEMP:-${TMPDIR:-/tmp}}/mythwrought-veilreach-references}"
mkdir -p "$reference_root"

prepare_reference() {
  local variable="$1" directory="$reference_root/$2" revision="$3"
  if [[ ! -e "$directory/.git" ]]; then
    if ! git cat-file -e "$revision^{commit}"; then
      git fetch --no-tags --depth=1 origin "$revision"
    fi
    git worktree add --quiet --detach "$directory" "$revision"
  fi
  if [[ "$(git -C "$directory" rev-parse HEAD)" != "$revision" ]]; then
    printf 'Unexpected Veilreach reference at %s, expected %s\n' "$directory" "$revision" >&2
    return 1
  fi
  export "$variable=$directory"
}

prepare_reference VEILREACH_SHELL_REFERENCE native-shell e09a6b934680c7e4729d42719de907c66ef8c980
prepare_reference VEILREACH_S26_ROOT surface-parity a6f15043058c7f7b5971fe925087a2af9aa222d2
prepare_reference VEILREACH_V4_ROOT surface-allocation f9d3da14dd11608bab83b7ca312cf3db68c5e06c

if (( $# > 0 )); then
  exec node --test --test-concurrency=2 "$@"
fi

# The flight test waits for fresh evidence from the native Pack 2 browser test.
# Give both browser workers a slot before the remaining CPU-heavy world tests.
node --test --test-concurrency=2 tests/creative-integration-g2b.test.mjs tests/pack2-live-webgl.test.mjs

native_tests=()
for test_file in tests/*.test.mjs; do
  case "$test_file" in
    tests/creative-integration-g2b.test.mjs|tests/pack2-live-webgl.test.mjs) ;;
    *) native_tests+=("$test_file") ;;
  esac
done
exec node --test --test-concurrency=3 "${native_tests[@]}"
