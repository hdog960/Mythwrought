$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$m=Get-Content -Raw 'market-static.json'|ConvertFrom-Json
$s=Get-Content -Raw ("q"+$m.rev+"-six-pins.json")|ConvertFrom-Json
function Assert-Pins {foreach($p in $s.pins){if((Get-FileHash -LiteralPath $p.path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $p.sha256){throw 'Authority pin changed'}}; if((git -C 'D:/MW-CIV-Root-q1447-Canonical' rev-parse HEAD).Trim() -ne $s.head){throw 'Current HEAD changed'}}
function Assert-Ram {if((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB -lt 6){throw 'RAM under 6 GiB, no actual'}}
Assert-Pins; Assert-Ram
node ./preflight-direct-stock.mjs --check-only
if($LASTEXITCODE -ne 0){throw 'Stock closure failed'}
node ./focused-market-static.mjs
if($LASTEXITCODE -ne 0){throw 'Static source/archived bank failed'}
Assert-Pins; Assert-Ram
if(Test-Path -LiteralPath 'archive-retained'){throw 'Prior attempt exists; inspect, no repeat'}
New-Item -ItemType Directory -Path 'archive-retained'|Out-Null
foreach($r in @('cold.json','guard.json','rollback.json')){Copy-Item -LiteralPath "out/125/$r" -Destination "archive-retained/$r"}
$db=Join-Path $PSScriptRoot 'market-exact-current.sqlite'
if(Test-Path -LiteralPath $db){throw 'Private bank path preexists'}
node --webstorage "--localstorage-file=$db" ./seed-private-bank.mjs *> seed-current.log
if($LASTEXITCODE -ne 0){throw 'Exact bank seeding failed'}
Assert-Pins; Assert-Ram
node --webstorage "--localstorage-file=$db" --import ./loader.mjs ./trun.mjs 125 cold 83 7 190 *> cold-current.log
if($LASTEXITCODE -ne 0){throw 'Cold actual failed: stop, inspect'}
Assert-Pins; Assert-Ram
node --webstorage "--localstorage-file=$db" --import ./loader.mjs ./trun.mjs 125 rollback 83 7 190 *> rollback-current.log
if($LASTEXITCODE -ne 0){throw 'Rollback actual failed: stop, inspect'}
Assert-Pins
node ./check-market-actual.mjs
if($LASTEXITCODE -ne 0){throw 'Exact normalized archive mismatch: hold'}
Assert-Pins