#!/usr/bin/env bash
set -euo pipefail
top=/workspace
cd "$top/st1269"
test "$(git rev-parse HEAD)" = 5069d41257cd6225f89fba2c5820bc7ac64776c8
test -z "$(git status --porcelain)"
test ! -e "$top/st1269-private"
mkdir "$top/st1269-shell"
cp -r src mob-preview docs scripts tools tests assets index.html styles.css manifest.webmanifest sw-*.js recover.* nonblock-stage-assets.json package.json "$top/st1269-shell/"
cd "$top/st1269-shell"
for f in $(node -e "for (const k of Object.keys(require('./nonblock-stage-assets.json').assets)) if (!require('fs').existsSync(k)) console.log(k.slice(2))"); do
 case "$f" in docs/developer-checkpoints/evidence/2026-12-10/*.stage.json.gz) ;; *) echo "Unexpected missing asset $f"; exit 1;; esac
 mkdir -p "$(dirname "$f")"
 git -C ../st1269 show HEAD:"$f" >"$f"
done
# Verify the canonical assets before adding only the pending source.
cd /workspace/st1269
mkdir ../st1269-a-input
for file in pair native-report report private-manifest job-ready-receipt contract ledger workday cold-ledger cold-workday visit-audit; do
 git show HEAD:docs/developer-checkpoints/evidence/2026-12-27/business-pool-08-grain-barns/stoneharrow/$file.json >../st1269-a-input/$file.json
done
