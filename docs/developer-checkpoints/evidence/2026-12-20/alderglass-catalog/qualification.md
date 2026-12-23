# Alderglass • fresh installed evidence on the bounded stream fix

Pending independent owner review. Dot is the sole publisher. No art, production approval, save format, road, terrain, role or placement authority change. The old developer evidence remains intact in its previous package. This packet supersedes the earlier unguarded renderer proposal.

## Reproduce the review

Use the included bundle head 4825d65f25d24cff5b1c04fc898f52755509a5c8 or apply stream-admission-full.patch on 1452 (2409c944ea49f8236f030153535ad449fe417cb0). If already at 49d59b0d58f4c0945c2d524a0c8b761f7d94451f, use only stream-admission-delta.patch. Do not apply the previous stream-only or screenshot patches. The smaller renderer-and-tools-only.patch is for reading and omits generated cache pins.

Use a clean disposable checkout. Set $packet to the extracted directory, $builder to Builder adcdef7351e4c18a0129c50624cad4f7889e828b and $fresh to an absent output directory. Run from the candidate checkout.

```powershell
foreach ($line in Get-Content "$packet/SHA256SUMS") {
  $pin,$name = $line -split '  ',2
  if ((Get-FileHash -LiteralPath (Join-Path $packet $name)).Hash -ne $pin) { throw $name }
}
node scripts/ci/build-stage-cache-manifest.mjs --check
node tools/civilization/prepare-passive-prestige-review.mjs "$packet/evidence" f6f2810ae9da6b23c3d81fa09a070729aa5ac568627717db516db06ce354d589 "$fresh" "--builder=$builder"
```

Match review/review.json and pending-only/decision.json against the independent output. No deploy or user profile is needed. The developer script outputs unsigned candidate files only. The owner must still verify, authorize and publish. Preserve the exact source and runtime seal through review.

## Scope

Alderglass r1:greenhouse:temperate:small:002, 823b136d364c2e70677e727262ab9feeca70e4e43971ba9e07a0ee253a3bf756, contract 25b8bf0a597bd783ac9309c9ed9ba63642df764be85078e89f216eceedd3ad83. The open courtyard has five inactive display fittings and eight passable original openings. No farming, weather seal, harvesting or staff. The 570 checked component dependencies and frozen production-equivalent source evidence are unchanged. Runtime seal 802f5acd4e591f86bd3e54b6edd3b9f5ee693548279d59b26cb1f0aabbf39ae5 changed. The historical installed evidence was explicitly refused at that check.

Two pinned original sites were freshly selected at exactly their prior origins, checked by the stock native placement and road path, and compared byte for byte by SHA-256. The optional exactOrigin field can only restrict the search. Each trial independently installed the actual pair in a new disposable profile under the same new seal, used the normal movement controller from the scoped road start, made a Settings Save and reopened in a new Chrome process with the origin closed. See evidence/site-1 and site-2, including the two session metadata files, original report bytes and photos. No user session files are distributed.

* Meadowacre 1518278573 [-3,4] at [-1937,11,3449]/0. Pair 11d4c593b1c5408fcb47d9eecdfda47c583e4a0e42bea75cb4c743f9fe89e1bb. All 16 authored sections fit the road window. The earlier stationary run never scheduled -119,217 and -121,217.
* Willowfield 1417612859 [-4,-1] at [-2599,8,-430]/0. Pair c474d966990ede6e0b2503e16de6f795ba575fffd928dc667830997c21477a42. Fourteen sections fall inside the road window. The full walk covered all 21 including the ninth upper section at frame 664. No claim of nine simultaneously resident upper sections.

## Why this is bounded

The renderer preserves the body, immediate 3×3, selected upper sections, existing selected construction and the same 25-section and eight-upper limits. At surface heights below 16, the presence of a selected Pack 3 roof allows distant unoccupied terrain slots to yield to nearby authored bases and wings. The sparse construction index uses live edit epochs, Pack 2, Pack 3 and Manual 1/4 owners. Without the required readers or with Pack 5 fixtures the existing selection remains in force. Moving the window can change which distant natural terrain is shown. No ground or authored cell is edited.

The original fixed twelve-frame photo arrived before the roof was resident. Both new exterior captures wait for the authored in-window keys, a ready shader, no upload faults and a grounded road position over four rendered frames, then verify again after each capture. Owner coverage requires four observed frames for every source section at some point on the normal walk. Residency means data was present. A single view cannot establish visibility of every face. Review the actual images. The affected tests cover occupied flanks and fallback, signed body priority, the untouched underground window and deferred natural islands. No broad visual guarantee or performance benchmark is implied.

## Measurements and scope

Time from the first local observation of the task through draft was at least 510.0 seconds. The overlapping fresh trials through unsigned preparation used 274.3 seconds wall time. Meadowacre took 268.7 seconds including 106.2 seconds through warm startup. Willowfield took 139.5 seconds. Reassembly and verification took 2.709 seconds. The five-minute target including publication was missed. Dot's independent verification and publication are still outstanding.

The four focused stream checks passed, including the new neighboring edit and Manual 1/4 control. Reproduce the code checks from the candidate root with

```powershell
node --test tests/prestige-surface-stream.test.mjs
node --test --test-name-pattern "bounded stream includes body|body owners outrank|natural island meshes are deferred" tests/shared-world-height-h3.test.mjs tests/shared-world-height-h3-budget.test.mjs tests/veilreach.test.mjs
```

Expect decision b6ec44f8dbb2c2cfd358ff6f462213d9858aa947231a8dead0055bbba7ba3ebd, unapproved, one candidate and zero admissions. For a short reading path start with observed.json, shell-delta.json, review/review.json and both sets of photographs. Signature and publication remain outside this packet.
