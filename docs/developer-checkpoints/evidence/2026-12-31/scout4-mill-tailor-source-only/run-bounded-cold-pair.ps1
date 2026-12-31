$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$snapshot=Get-Content -Raw -LiteralPath 'q1746-six-pins.json'|ConvertFrom-Json
function Assert-Pins { foreach($p in $snapshot.pins){if((Get-FileHash -LiteralPath $p.path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $p.sha256){throw "Authority pin changed $($p.path)"}}; if((git -C 'D:/MW-CIV-Root-q1447-Canonical' rev-parse HEAD).Trim() -ne $snapshot.head){throw 'Current HEAD changed; rebind'} }
Assert-Pins
node ./preflight-direct-stock.mjs --check-only
if($LASTEXITCODE -ne 0){throw 'Exact direct stock closure failed; no actual'}
node ./focused-pair-static.mjs
if($LASTEXITCODE -ne 0){throw 'Focused static changed; no actual'}
$ids=@('r3:mill:mountain:small:4','r2:tailor:enchanted-forest:medium:01')
$origins=@('[-5,13,-6]','[0,16,0]')
$expected=@('a775ea816c0fadd120edd3572f3ad9418133a87bcb8d838dee990579b497e2dd','a1de70847ff2c11b91db851f7cc0dac95f7eb9d4ec00be5b4b3ed8a667d27706')
$banks=@('622a07bf2afc2ddb74b180257ff68932647c15fdb266c68ac73046d2445c73d2','8d6c5427eec4fe217f2803810a16417467b1658fb81e64aba1e3eaccbd73527f')
for($i=0;$i -lt $ids.Count;$i++){
 Assert-Pins
 $ram=(Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB
 if($ram -lt 6){throw ('RAM below 6 GiB: '+$ram)}
 $slug=$ids[$i].Replace(':','_')
 if((Get-FileHash "s4/results/$slug.packet" -Algorithm SHA256).Hash.ToLowerInvariant() -ne $banks[$i]){throw 'Foreign bank'}
 $env:TEST_ORIGIN=$origins[$i]
 node --import ./loader.mjs ./run.mjs $ids[$i] cold *> "$slug.current-cold.log"
 if($LASTEXITCODE -ne 0){throw "Cold failed $slug; inspect, no retry"}
 $h=(Get-FileHash "s4/results/$slug.json" -Algorithm SHA256).Hash.ToLowerInvariant()
 if($h -ne $expected[$i]){throw "Current cold result differs $slug $h"}
 if((Get-FileHash "s4/results/$slug.packet" -Algorithm SHA256).Hash.ToLowerInvariant() -ne $banks[$i]){throw 'Bank mutated'}
 Assert-Pins
 Write-Output "$slug exact cold/rollback result $h"
}