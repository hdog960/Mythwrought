# Pending-original QA is not production placement

**QA authorization:** the owner or the owner's delegated reviewer supplies the
exact pending-original source pin, qualifying placement contract artifact, and
exact site/pose/native plan/evidence envelope. QA does not consult release
catalog membership to accept a pending original for an isolated stock test.
Actual stock road/entry gameplay, normal Settings Save and independent offline
cold reopen belong to that exact site. A second independent site cannot be
inferred from a repeat, different orientation or duplicate report.

**Production authorization:** existing owner-qualified prefab and site
receipts still go through the ordinary checked-in production admission tool.
Only the resulting exact admitted source/contract plus a separate sealed
runtime review authorizes a live retained-road job. No QA object, DEV fixture
transaction receipt, or staged browser save is an admission, live startup
receipt or release condition by itself. The existing production layout,
gates and old receipts are not changed.

This detached checker `checkPendingRetainedQa` opens the explicit
`mythwrought.pending-retained-road-qa.v1` evidence layout through a digest that
must be supplied independently by the owner. It accepts only pinned source,
contract exports, a consecutive original road pair, the unchanged retained
paving, the exact plain Prestige stage + plan linkage, and exact same-site
stock gameplay / Settings Save / stopped-origin Chromium cold reports. The exact archived stock manifest must be present; its version
must match both browser reports. Actual index, main, voxel/physics,
offline-registration, native world bridge and service-worker bytes must match
the seven manifest pins. An absent manifest or pinned shell file remains
needs-evidence; a mismatched digest or build refuses. The
current installed report adapter is limited to one authored north-facing
entry in the exact existing report format; unsupported inputs refuse rather
than quietly convert. No stage/world/cache/publishing work is done.

Missing archive/evidence or absent independent second site remains
`needs-evidence`. Exact malformed/foreign artifacts refuse. Two independently
validated QA scopes indicate `qa-evidence-complete`, not a prefab/site
qualification receipt or approval. The current Dunestead archive confirms
one QA scope without changing either the old or new production count.

## Existing Prestige batch handoff

Add the optional `pendingRetainedQa` field to the existing candidate item in
`prestige-qualification-flow.mjs` input. For example:

```json
{
  "pendingRetainedQa": {
    "packet": {"file": "scratch/qa/owner-pinned-packet.json", "sha256": "<owner-pinned SHA-256>"},
    "artifacts": [{"file": "scratch/qa/pinned-input.json", "sha256": "<artifact SHA-256>"}]
  }
}
```

Paths must be explicit and checkout-relative, and each distinct artifact digest
must appear at most once. Up to 64 entries are permitted. The tool reads on
demand, follows no directory search or external service, and verifies bytes via
the existing pending QA checker. The packet must match the exact batch candidate
source and contract and the batch biome/class; its independently pinned QA sites
need not be the same as the batch's proposed scout site.

Run the existing command with `--validate-only` to review archived evidence
without testing a site. The advisory is recorded as `records[].pendingRetainedQa`
in the same durable batch report. It is independent of `site`, `prefab`,
`typedHandoff`, and `intake`; even a stock-missing pending candidate can have
QA evidence. It is never a fallback source for the native scout or a placement
or catalog verdict.
