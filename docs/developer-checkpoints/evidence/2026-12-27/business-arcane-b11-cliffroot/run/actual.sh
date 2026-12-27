set -eu
t=$1
test ! -e "$W/$t/actual"
python "$R/gate.py" "$t" --actual
grep -q '"exitCode":0' "$R/$t-preflight.log"
mkdir -p "$W/$t/actual-pictures"
node "$R/observe.mjs" "$W/$t/actual" "$R/$t-preflight.log" >"$R/$t-witness.log" 2>&1 &
observer=$!
if bash "$R/go.sh" "$t" >"$R/$t-session.log" 2>&1; then
 echo success
else
 echo failed
fi
tail -c 500 "$R/$t-session.log"
if test -e "$W/$t/actual/report.json";then wait "$observer";fi
