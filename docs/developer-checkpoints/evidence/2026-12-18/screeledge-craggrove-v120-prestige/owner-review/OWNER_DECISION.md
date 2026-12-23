# Owner review decision: Screeledge Switchback Stone Baths (`r1:bathhouse:mountain:small:001`)

**Status: awaiting the receiving owner's decision.** Nothing in this folder is a pin, signature or approval. The production catalog stays at 213. The catalog changes only after the owner pins the three exact receipt byte sequences below, and then the guarded writer runs.

## What the owner pins (exact bytes)
| Receipt | SHA-256 to pin | Evidence artifact |
|---|---|---|
| Prefab (all 7 gates) | `c7574da47d4e5012ec519913f1e4502232d7a102831b9e3c447914f3d5f90864` (the `unsignedReceipt` string in `unsigned-prefab/unsigned-review-packet.json`) | `c404a122…` `screeledge-evidence-compilation.json` |
| Site: Craggrove `civ:surface-v1:167826651:9:8` | `6db7465588ab80bd657e82fa74dfed367a0e9e9f67b7c3d39b83d372c6902728` (`site-0-draft-receipt.json`) | `52158aca…` `site-0-draft-evidence.json` |
| Site: Slatefield `civ:surface-v1:167826651:8:18` | `a4d0a13f829047124bb04baaad914a61b357f55b21ca2e61d2b163bd3e7f966b` (`site-1-draft-receipt.json`) | `0b6e1590…` `site-1-draft-evidence.json` |

**Provenance**
- The unsigned archive `36dec9d155ac835198d6f3feef347347c0a15ee8083557315fe211cd9ebe4ee4` contains packet `78c223c00ec6ccb33cd89c5ccd60a97d0c5b6f234090be17be9aefd7623c7354`. Its internal checksums all verify (`unsigned-prefab/ARCHIVE-SHA256SUMS`).
- `node tools/civilization/prepare-prefab-review-packet.mjs unsigned-prefab/manifest-portable.json` at `b100f7d4`, with the compilation at the checkout root, reproduces the packet byte for byte. Dependency drift is `[]`.
- With `--builder-evidence` holding the cited digests (the raw visual `6793fc63…` and the native intrinsic `f17b6e55…`), the preparer reports `builder: reverified` and emits the same receipt (`unsigned-prefab/repacket-with-builder-evidence.json`).

**Site drafts:** `node assemble-site-drafts.mjs PACKET OUT_DIR` re-derives every field from committed bytes using the native stage decoders, and its output is deterministic.
- Subject: identical to the prefab subject. The placement contract is `e6c3f58f…`, equal to the seed180-mountain approval. Prefab dependencies are `e60c06d8…`, and role is `bath-attendant`.
- Scope:
  - classification `village`, biome `mountain`, `placementAuthority: prestige`, `servicePath: ordinary`;
  - baseline and `prestigeBeforeSha256` both `2ec20cccf6c3f549d9547f5db2c0fdad001456de357892b34929962f7fce8265`, the semantic before-image as the native reader decodes it (both plans bind this value);
  - plans `a2982fd7…` and `4725fe00…`;
  - placement and paving stage digests `e328031d…`/`9556b5c3…` and `f89b053d…`/`3aaac44d…`;
  - runtime lock `32f1cf5cdaf3a8343c4d677affd79abd9d5661fe637e492f3e210868aca845fe`, the served offline asset manifest `nonblock-stage-assets.json`, byte-identical at `5098264b`, `45f5cf4a` and `b100f7d4`, where both installed runs were served.
- Evidence, binding gates bearing, road, gameplay, settingsSave and offlineRecovery to one artifact per site:
  - the walk-input bindings `20a6e80d…` and `03cfc2c5…`;
  - the bootstrap and cold-reopen report digests;
  - every walk stop within 0.3 and grounded;
  - the staffed bathing message and attendant id;
  - the Save status;
  - the live save equal to the staged image, before and after Save;
  - the restored attendant and the kept landmark.
- Intake dry run, using in-memory self-digests only to check the shapes (not a pin): both sites give `ready-for-owner-write`; one site gives `needs-site-evidence`.

## What the owner must judge (disclosed, not resolved here)
1. **Builder status is `candidate`.** The Builder's structural, weatherproof and creator approval flags are false. The `pack4:030` clear-glass dependency (8 cells) is marked unresolved in the payload, although a probe verified pane collision (`ddfd2fe3…`). The candidate flags are disclosure, not approval.
2. **Visual.** The visual is an installed Chromium WebGL2 capture (`6793fc63…`, 4 views, seed 180, v45 scope), not a creator art approval.
3. **Role.** The exact authored runtime role is `bath-attendant`. The 1373 notes proposed `bathhouse-attendant` as the owner's naming choice. The receipts use `bath-attendant`.
4. **Sites.**
   - Both sites are stock-refused pristine villages: `incomplete-settlement`, 3 of 8 plots and 4 of 6.
   - Both plans have 0 cuts and no approach fill, with 103 and 313 footing cells.
   - The detached preflight's only conflict is `missing-reviewed-road-socket`, since no road exists.
   - The placements came from the detached receiver plus the scoped Pack 3 owner adapter, neither integrated in `src`.
   - The plans were installed through the existing scoped receiving path under isolated test authority.
5. **Runtime lock derivation.** Saffroncup bound its installed runner's manifest digest. These drafts bind the served offline asset manifest, because the installed runs recorded the release (`20261217-alpha-saffroncup-general-1376`) but no runner manifest digest.

## Choices
- **A. Approve.** The owner pins the three digests above, recording who, when and the exact digests. Then run the guarded writer.
- **B. Decline.** Nothing changes; the count stays 213.
- **C. Request changes.** For example: require creator art approval, resolve `pack4:030`, rename the role, integrate the receiver first, or re-derive the runtime lock. Changed bytes need new digests and a new review.

## After approval (exact admission steps)
1. Run `writeQualifiedOriginalServiceProduction` with the owner-pinned receipts. Route the geometry for `72b718a2…` as `ordinary-desert-production/services`, the only route the writer packages, using the canonical seed180-mountain payload.
2. Require +1, giving 214 rows. The first 213 rows must be unchanged.
3. In a fresh process, reload with the normal production loader against the actual packaged paths. The writer's own reopen uses a mock fetch that ignores package routing, so it doesn't prove the packaged route.
4. Run a fresh duplicate intake and require +0 (`existing`).
5. Retain the decision and both site pins, then publish to the development branch only. Never merge to main or deploy.
