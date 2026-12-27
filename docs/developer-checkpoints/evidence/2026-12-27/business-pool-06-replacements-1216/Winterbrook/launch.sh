set -eu
cd /workspace/Workshop622
export MW_PRESTIGE_QUALIFICATION=1 MW_PRESTIGE_PROFILE_ROOT=$PWD CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium BUILDER=/workspace/builder
k=$1
case "$k" in carp01) ;; mine02) node -e 'const r=require("./carp01-actual/report.json");if(!r.verified||r.coldInventory!==1)process.exit(1)' ;; *) exit 1;; esac
stage="$PWD/stage-$k"
base="/workspace/Yard619/Root619/$k"
runner=tests/lane06-material-622.mjs
if [ "$2" = probe ];then
 cp runner.mjs "$stage/$runner";cp grants.json "$stage/"
 node - "$stage" "$runner" > "$k-plan.json" <<'JS'
const fs=require("fs"),stage=process.argv[2],runner=process.argv[3],sha=f=>require('crypto').createHash('sha256').update(fs.readFileSync(stage+'/'+f)).digest('hex');
console.log(JSON.stringify({stage,runner,runnerSha256:sha(runner),manifestSha256:sha('nonblock-stage-assets.json'),dynamicDependencies:Object.fromEntries(['grants.json','stage.json','candidate/decision.json'].map(k=>[k,sha(k)])),modules:process.env.NODE_PATH,chromium:process.env.CHROMIUM_EXECUTABLE_PATH,playwright:require('playwright/package.json').version},null,2))
JS
 node --experimental-vm-modules work/tools/civilization/prestige-installed-dispatch.mjs probe "$k-plan.json" >"$k-probe.json"
fi
(cd "$stage" && node scripts/ci/build-stage-cache-manifest.mjs --check)
(cd ../Yard619/Root619 && sha256sum --quiet -c SHA256SUMS)
node gate.mjs | cmp - grants.json
set -- "$2" "$PWD/$k-plan.json" "$(node -p "require('./$k-plan.json').manifestSha256")" "$base/native.json" "$base/pair.json" "$PWD/$k-actual"
if [ "$1" = probe ]; then shift; set -- "$@" --preflight; else test "$1" = actual; shift; fi
node --experimental-vm-modules work/tools/civilization/prestige-installed-dispatch.mjs run "$@"
