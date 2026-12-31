param([ValidateSet('24','41','42')][string]$Index='24')
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$r=Get-Content -Raw 'academy-static.json'|ConvertFrom-Json
$s=Get-Content -Raw ("q"+$r.rev+"-six-pins.json")|ConvertFrom-Json
$subject=@($r.results|Where-Object {$_.i -eq $Index})
if($subject.Count -ne 1){throw 'Exact academy index unavailable'}
$id=$subject[0].id
function Assert-Pins {foreach($p in $s.pins){if((Get-FileHash -LiteralPath $p.path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $p.sha256){throw 'Authority pin changed'}}; if((git -C 'D:/MW-CIV-Root-q1447-Canonical' rev-parse HEAD).Trim() -ne $s.head){throw 'Current HEAD changed'}}
function Assert-Ram {if((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB -lt 6){throw 'RAM under 6 GiB, no actual'}}
Assert-Pins; Assert-Ram
node ./preflight-direct-stock.mjs --check-only
if($LASTEXITCODE -ne 0){throw 'Stock closure failed'}
if((Get-FileHash 'focused-stock-binder.json' -Algorithm SHA256).Hash.ToLowerInvariant() -ne '48cfa00b629de3a700085e3f8da1bec845896f84cdbece57d4b153ac3cf6dacc'){throw 'Exact prior static stock binder changed'}
if((Get-FileHash 'run-academy-current.mjs' -Algorithm SHA256).Hash.ToLowerInvariant() -ne 'bf780aa706cfdaf6bdb9c39d474ee917d6189c89388ca2b24beb23daad94f6e7'){throw 'Unexpected runner change'}
$env:ROOT_PRIVATE_CPU_GO='SCOUT1-ACADEMY-TRIO-SOURCE-ONLY'
$env:ROOT_CURRENT_Q=[string]$r.rev
$env:ROOT_CURRENT_OP_SHA=$s.pins[5].sha256
$slug=$id.Replace(':','_')
$target="actual-academy-controlled-$slug-q$($r.rev)-128_28_128"
if((Test-Path -LiteralPath "$target-warm-bank.json") -or (Test-Path -LiteralPath "$target-verified.json")){throw 'Prior actual artifact exists, stop'}
Assert-Pins; Assert-Ram
node --import ./loader.mjs ./run-academy-current.mjs $id 128 28 128 warm *> "$slug.warm-current.log"
if($LASTEXITCODE -ne 0){throw 'Warm failed; preserve failure and stop'}
Assert-Pins; Assert-Ram
node --import ./loader.mjs ./run-academy-current.mjs $id 128 28 128 cold *> "$slug.cold-current.log"
if($LASTEXITCODE -ne 0){throw 'Cold/rollback failed; preserve failure and stop'}
Assert-Pins
$report=Get-Content -Raw "$target-verified.json"|ConvertFrom-Json
if($report.source -ne $subject[0].source -or $report.contract -ne $subject[0].contract -or $report.rollback -ne $report.before -or $report.saved -ne $report.cold -or $report.negativeBindings -ne 6 -or -not $report.sourceOnly -or -not $report.separateProcessCold){throw 'Exact actual receipt mismatch'}
Write-Output "$id exact current warm/cold rollback receipt $((Get-FileHash "$target-verified.json" -Algorithm SHA256).Hash.ToLowerInvariant())"