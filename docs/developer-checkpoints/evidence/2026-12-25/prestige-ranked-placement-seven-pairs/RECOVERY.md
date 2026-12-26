# Recovering the original evidence

The files in this folder are detached engineering inputs. Dot retains independent qualification. No installed workday or second site is asserted here.

The base is `hdog960/Mythwrought` development at `a3e5f9f693390b9cd6090d7564417c61445615e0`. Builder is a separate clean checkout at `adcdef7351e4c18a0129c50624cad4f7889e828b` with tree `37724a4ae58188243c8482dc97f36ba1cdc39b37`. The original payload SHA-256 equals the full source version for each of the seven. Use Node 24.22.3 on Linux x64 for the recorded environment.

## Recheck the original seven pairs

`first-proofs.json` lists the exact Git paths and SHA-256 digests for each first native report, placement and paving pair, installed report, and original job receipt. The checker reads each file from the named base commit and compares the local bytes. It authenticates the original Builder payload and blob, derives the native contract and the first turn's contract, opens both stages with the stock reader, checks the plot against the original and checks that paving is consecutive with a positive road length. It compares the installed report with the archived receipt pin. It performs no job or browser reruns.

With `GAME`, `BUILDER` and `INPUTS` set to absolute paths for the game worktree, pinned Builder, and this folder, run the following command.

```sh
node "$INPUTS/first-proofs.mjs" "$GAME" "$BUILDER" "$INPUTS/inns.json" "$INPUTS/geometry" > recovered-first-proofs.json
cmp "$INPUTS/first-proofs.json" recovered-first-proofs.json
```

Two additional Dot reviews at the revision above agree with the individual first pair and installed report pins. They are in `docs/developer-checkpoints/evidence/2026-12-25/claude-three-working-inns/`.

| Review | File SHA-256 |
| --- | --- |
| moonmoss-inn-job-ready/dot-reviewed-job-receipt.json | 894561f583e17707d8cf49c5ac48a038017c6aa2cdde6cb01810ac6eba4360a8 |
| sunspire-inn-job-ready/dot-reviewed-job-receipt.json | c776b389009e081ea3ac8ef672f95821ac2bf474c909aa1d7afb7a122adc6317 |

The Snow hall receipt pins its native report, whose two stage pins bind the archived pair. The other six receipts pin the pair file directly. The historical first-site timing comes from its own report. In particular the watchtower's old 192103 ms does not qualify as a new 90-second result. No archived failed second-site pair specific to these seven was found in the checked-in recent evidence. The Snow hall's `snow-wide-tree-budget/native-before.json` concerns its first site.

## Rebuild native candidates

A repository read of each exact source suffices for reconstruction. The `geometry` directory holds all seven transfers, readable by `--geometry-directory`. The Snow school's producer imports the full 150-source family. To recover only that source promptly from a cold cache, `snow-school.mjs` reads the frozen plan and provenance from its verified producer, calls Builder's own compiler and schema validator, and refuses any complete payload SHA-256 mismatch before writing. This took 16.139 seconds wall time outside lot execution. The Forest school and Snow hall came from the stock pinned Builder reader. The watchtower payload is identical to the first proof's sibling `original-source.json`. The inns came from the native command below. The initial three-inn run used no transfers and took 33.445 seconds wall, with 30334 ms reported internally, 41467 ms reported CPU and three geometry reads.

Use a fresh scratch path for `OUT`. Native reports pin the runtime dependency closure, so regenerate an inn report after changing a covered file. A new report's own timing fields affect its hash. Retain its sibling `.geometry` directory for the native Prestige receiver.

```sh
cd "$GAME"
node "$INPUTS/snow-school.mjs" "$GAME" "$BUILDER" "$INPUTS/geometry"
node tools/civilization/qualify-original-building-families.mjs "$BUILDER" "$OUT" --selected-hearth-services --pending --sources=r1:inn:enchanted-forest:medium:005,r1:inn:enchanted-forest:medium:003,r1:inn:desert:large:004 --transfers="$INPUTS/geometry"
sha256sum "$OUT"
```

The base `inns.json` SHA-256 is `d5ae9157f4ae49a6b77a9cff7a2755a5cdfc2308f6e51e97290db0226a8ebaf4`. The base intrinsic report must only be used with a matching dependency closure. The existing first receipts are not changed by creating a fresh native candidate.

All first plots use turn zero. The three inns and tower have orientation set [0]. The two schools and hall include additional native geometric rotations, subject to physical certification. The current first school and hall bindings pin the normalized placement for turn zero. A geometric rotation alone cannot establish an identical typed contract.
