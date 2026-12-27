set -eu
top=/workspace
cd "$top"/sun1175
test "$(git rev-parse HEAD)" = 0d877b0578aabd1c469ed6a2ca013a1f2f1ad944
test -z "$(git status --porcelain)"
node scripts/ci/build-stage-cache-manifest.mjs --check
mkdir "$top"/sun1175-shell
cp -r src mob-preview docs scripts tools tests assets index.html styles.css manifest.webmanifest sw-*.js recover.* nonblock-stage-assets.json package.json "$top"/sun1175-shell/
cd "$top"/sun1175-shell
cp ../sun1175-stage.mjs .
node sun1175-stage.mjs ../builder ../sun1175-private sunshear
cmp src/terrain-mesh-composition.mjs ../sun1175/src/terrain-mesh-composition.mjs
