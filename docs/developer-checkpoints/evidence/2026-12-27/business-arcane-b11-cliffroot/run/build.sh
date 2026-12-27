set -eu
cd "$G"
test "$(git rev-parse FETCH_HEAD)" = "$PIN"
git sparse-checkout init --no-cone
printf '/*\n!/docs/\n/%s/\n/docs/developer-checkpoints/evidence/2026-12-25/claude-eight-tailors/mossstitch-job-ready/\n' "$E" | git sparse-checkout set --no-cone --stdin
git checkout --quiet --detach "$PIN"
python - <<'PY'
from pathlib import Path as P
import json,subprocess
files=[k[2:] for k in json.load(open('nonblock-stage-assets.json'))['assets'] if k.startswith('./docs/')]
if files:subprocess.run(['git','restore','--source=HEAD','--ignore-skip-worktree-bits','--worktree','--']+files,check=True)
PY
git diff --exit-code
mkdir -p "$S" "$W/c0" "$W/mv5"
tar --exclude=./.git -cf - . | (cd "$S";tar xf -)
cd "$S"
node scripts/ci/build-stage-cache-manifest.mjs
node scripts/ci/build-stage-cache-manifest.mjs --check
cp nonblock-stage-assets.json "$W/resealed-base.json"
export MYTHWROUGHT_PINNED_BUILDER_DIR=/workspace/builder
node tools/civilization/prepare-general-store-candidate.mjs /workspace/builder "$W/overlay" "$C/sites/c0/native-report.json" "$M/sites/mv5/native-report.json"
node scripts/ci/build-stage-cache-manifest.mjs
node scripts/ci/build-stage-cache-manifest.mjs --check
sha256sum nonblock-stage-assets.json
for arg in c0 mv5; do
 if test "$arg" = c0; then packet=$C; key=cliffroot; else packet=$M; key=mossvial; fi
 node tools/civilization/prepare-shop-warm-exterior-plan.mjs "$packet/sources/$key/original-source.json" "$packet/sites/$arg/native-pair.json" "$packet/sites/$arg/native-report.json" nonblock-stage-assets.json "$W/$arg/exterior-plan.json" >"$W/$arg/plan.log" 2>&1 || tail -c 900 "$W/$arg/plan.log"
done
