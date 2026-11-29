# AU2 receipt consumer audit — Session 12

## Recovered source and limits

- GI2 current aggregate: `src/age-of-integration/gameplay-transactions.mjs`; original exact source 334dc6050829019ee828d3083cc07bf136cc9a02. Full request signature, attempt identity, semantic claim, ordered receiptPage and recovery require retained history. A receiptPage cursor is explicitly not acknowledgment.
- Ascension 00fbffb7f97cc0b001feb19b39a79f1065fd6cfc: original Skill durable-ledger (7290610e86b21080e8ce37b15e53bbf285888ed4) validates per-source monotonic cursors and retained outbox history; multi-replay (856901d91748ec181bbaeee94599dd99748559) and replay-bridge (ce35e7a241d8c0a49a5b9eecb6046cc1d6e0f013) replay next source sequence; receipt-backup (1691000f05c379ed9e13f017f44dd0661555cde0) requires retained records; ledger (ef5167d4358776abbdd335f05afa61b4d5cbe0f6) rejects when its own 4096 receipt ceiling is reached. These are original fixture consumer contracts, not authenticated live GI2 consumer acknowledgments.
- Existing Dungeon defeat recovery scans complete GI2 receiptPage history and checks original FD reflection. Reward sites require original committed owner receipt. No prune/compact policy is compatible without preserving those identities and exact replay.
- Existing live-game still privately tracks player health and cooldown, synchronously calling onPlayerDamage; main currently calls that host. No canonical live health replacement or asynchronous host migration is claimed.

## Candidate capacity contract

Legacy v1 unchanged unless a registered consumer acknowledgment is accepted. The v2 envelope preserves every request/outcome/claim in the same aggregate; explicit sorted stable consumer policy (1–16), owner-verified durable acknowledgment witnesses, monotonic through-revisions and exact current-revision check. No new database or external receipt journal. Before crossing either base limit all configured consumers must acknowledge the original 2048-receipt prefix. Thereafter finite candidate cap 4096 receipts/4 Mi characters, not an unlimited history solution. Early byte exhaustion below 2048 remains fail-closed; no destructive migration. Old replay and semantic duplicates remain protected; a policy change cannot silently authorize more commits. An old client cannot decode v2, so activation requires compatibility and offline upgrade qualification.

Consumer IDs used by the tests are synthetic; actual production consumer roster and durable witnesses are not yet established. The existing strict IndexedDB write transaction can carry the acknowledgment command but actual persistence, abort, concurrent transactions, mobile cost and device acceptance remain unqualified. No live caller has been enabled.

## Remaining gates

Complete all original receipt consumer discovery (including actual Adventure/Religion/Artifice and live XP consumers), establish source-specific durable processing acknowledgment and recovery, verify real IDB and mobile performance, select a sustainable capacity design without loss of original exact replay guarantees. This document is a scoped audit, not complete AU1 or AU2 acceptance.
