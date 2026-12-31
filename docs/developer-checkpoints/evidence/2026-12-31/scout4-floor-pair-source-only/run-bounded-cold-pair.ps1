$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$snapshot=Get-Content -Raw -LiteralPath 'q1743-six-pins.json' |ConvertFrom-Json
foreach($p in $snapshot.pins){if((Get-FileHash -LiteralPath $p.path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $p.sha256){throw "Authority pin changed: $($p.path)"}}
$actualHead=(git -C 'D:/MW-CIV-Root-q1447-Canonical' rev-parse HEAD).Trim()
if($actualHead -ne $snapshot.head){throw 'Current HEAD changed; rebind before actual.'}
node ./preflight-direct-stock.mjs --check-only
if($LASTEXITCODE -ne 0){throw 'Exact direct stock closure preflight failed; no actual.'}
$ids=@('r2:pet-shop:temperate:small:05','r2:potion-shop:temperate:small:01')
$expected=@('a7fab824b37a3254cbd3044ef6294166b7d53d7b7484ecac927168ea6074c2e5','75fa7f15c2889118bbd6be69b118b3ed7f484fb4f64a7425cddb956f0c08dd73')
for($i=0;$i -lt $ids.Count;$i++){
 $ram=(Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB
 if($ram -lt 6){throw ('RAM below 6GiB before '+$ids[$i]+': '+$ram)}
 $slug=$ids[$i].Replace(':','_')
 node --import ./loader.mjs ./run.mjs $ids[$i] cold *> "$slug.current-cold.log"
 if($LASTEXITCODE -ne 0){throw "Cold replay failed $slug, inspect log; do not retry automatically"}
 $hash=(Get-FileHash -LiteralPath "s4/results/$slug.json" -Algorithm SHA256).Hash.ToLowerInvariant()
 if($hash -ne $expected[$i]){throw "Current cold result differs from exact joint archive: $slug $hash"}
 foreach($p in $snapshot.pins){if((Get-FileHash -LiteralPath $p.path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $p.sha256){throw "Authority pin changed: $($p.path)"}}
 Write-Output "$slug exact cold/rollback result $hash"
}
