param([switch]$RootGo)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
if(-not $RootGo){throw 'Explicit Root serial slot GO required; no launch'}
$r=Get-Content -Raw 'academy-static.json'|ConvertFrom-Json
$s=Get-Content -Raw ("q"+$r.rev+"-six-pins.json")|ConvertFrom-Json
function Assert-Pins {foreach($p in $s.pins){if((Get-FileHash -LiteralPath $p.path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $p.sha256){throw 'Authority pin changed'}};if((git -C 'D:/MW-CIV-Root-q1447-Canonical' rev-parse HEAD).Trim() -ne $s.head){throw 'Current HEAD changed'}}
function Assert-Slot {if((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB -lt 6){throw 'RAM under 6GiB, stop cohort'};if([int](nvidia-smi --query-gpu=temperature.gpu --format=csv,noheader,nounits) -ge 82){throw 'GPU temp limit, stop cohort'}}
Assert-Pins; Assert-Slot
node ./preflight-direct-stock.mjs
if($LASTEXITCODE -ne 0){throw 'Full direct-stock preflight failed'}
Assert-Pins; Assert-Slot
node --import ./loader.mjs ./bind-academy-cohort-static.mjs
if($LASTEXITCODE -ne 0){throw 'Exact current binder failed'}
$bind=Get-Content -Raw focused-stock-binder.json|ConvertFrom-Json
if($bind.results.Count -ne 3 -or -not $bind.allSelectedCurrentStockRowsBound -or $bind.head -ne $s.head){throw 'Cohort binder not exact'}
$env:ROOT_PRIVATE_CPU_GO='SCOUT1-ACADEMY-TRIO-SOURCE-ONLY'
$env:ROOT_CURRENT_Q=[string]$r.rev
$env:ROOT_CURRENT_OP_SHA=$s.pins[5].sha256
Assert-Pins;Assert-Slot
node ./preflight-academy-terrain.mjs
if($LASTEXITCODE -ne 0){throw 'Actual stock terrain preflight failed; no mount'}
$terrain=Get-Content -Raw ("academy-control-empty-current-q"+$r.rev+".json")|ConvertFrom-Json
if($terrain.head -ne $s.head -or $terrain.results.Count -ne 3 -or -not $terrain.actualStockTerrainRead){throw 'Invalid exact terrain preflight'}
$out=@()
foreach($subject in $r.results){
 $id=$subject.id;$tc=$terrain.results|Where-Object id -eq $id
 if(-not $tc.pass){$out+=@{id=$id;state='hold-terrain';blocked=$tc.blocked;examples=$tc.examples};$out|ConvertTo-Json -Depth 5|Set-Content "cohort-progress-q$($r.rev).json";continue}
 $slug=$id.Replace(':','_');$target="actual-academy-controlled-$slug-q$($r.rev)-128_28_128"
 if((Test-Path -LiteralPath "$target-warm-bank.json") -or (Test-Path -LiteralPath "$target-verified.json") -or (Test-Path -LiteralPath "$slug.warm-current.log")){throw 'Prior attempt artifacts exist, stop/review rather than retry'}
 Assert-Pins;Assert-Slot
 node --import ./loader.mjs ./run-academy-current.mjs $id 128 28 128 warm 1> "$slug.warm-current.log" 2> "$slug.warm-current.err.log"
 $code=$LASTEXITCODE
 if($code -ne 0){$out+=@{id=$id;state='hold-warm';exit=$code;log="$slug.warm-current.err.log"}; $out|ConvertTo-Json -Depth 5|Set-Content "cohort-progress-q$($r.rev).json";continue}
 Assert-Pins;Assert-Slot
 node --import ./loader.mjs ./run-academy-current.mjs $id 128 28 128 cold 1> "$slug.cold-current.log" 2> "$slug.cold-current.err.log"
 $code=$LASTEXITCODE
 if($code -ne 0){$out+=@{id=$id;state='hold-cold';exit=$code;log="$slug.cold-current.err.log"};$out|ConvertTo-Json -Depth 5|Set-Content "cohort-progress-q$($r.rev).json";continue}
 Assert-Pins
 $report=Get-Content -Raw "$target-verified.json"|ConvertFrom-Json
 if($report.source -ne $subject.source -or $report.contract -ne $subject.contract -or $report.rollback -ne $report.before -or $report.saved -ne $report.cold -or $report.negativeBindings -ne 6 -or -not $report.sourceOnly -or -not $report.separateProcessCold){throw 'Exact actual receipt mismatch, stop'}
 $out+=@{id=$id;state='pass';verified="$target-verified.json";verifiedSha=(Get-FileHash "$target-verified.json").Hash.ToLowerInvariant();warm="$target-warm-bank.json";warmSha=(Get-FileHash "$target-warm-bank.json").Hash.ToLowerInvariant()}
 $out|ConvertTo-Json -Depth 5|Set-Content "cohort-progress-q$($r.rev).json"
}
Assert-Pins
$out|ConvertTo-Json -Depth 5|Set-Content "cohort-final-q$($r.rev).json"
$out|ConvertTo-Json -Depth 5

