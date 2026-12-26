#!/usr/bin/env bash
# Run from the patched game checkout at the supplied registry commit.
# Args are the fresh queue revision, snapshot path and independently supplied SHA-256.
set -euo pipefail
[[ $# == 3 ]] || { echo 'Usage: recheck.sh REVISION SNAPSHOT SHA256' >&2; exit 1; }
here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
tool=tools/civilization/check-prestige-owners.mjs
node "$tool" collect "$1" "$2" "$3" > "$work/pairs.json"
pin=$(sha256sum "$work/pairs.json" | cut -d' ' -f1)
echo "Pair index $work/pairs.json $pin" >&2
node "$tool" check \
  "$here/moonmoss/lot05/result/plan/pair.json" 69c77aeff610b06ad63647d8029bb59dc61afccec7282f611bfd9fdc637b077d \
  "$here/moonmoss/contract.json" 0666b50852797e53aa404895020cef4e0b115349dce08953e89555e602b51d2f \
  "$here/moonmoss/review953.json" 9c88467f0330780c01fbd5070a642d56bc5f443c3cc370cc39ad30573ebadf61 \
  "--queue-revision=$1" "--owner-snapshot=$2" "--owner-sha256=$3" \
  "--owner-pairs=$work/pairs.json" "--owner-pairs-sha256=$pin"
