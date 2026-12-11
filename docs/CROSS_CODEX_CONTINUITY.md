# Cross-Codex development continuity

The authoritative development branch is `dev/business/mythwrought-alpha-civilization-20261203` in `hdog960/Mythwrought`. Draft PR #564 is its scope and continuation record. Personal Codex and Business Codex operate one development assignment. Published evidence branches remain available as pinned sources. [Development draft](https://github.com/hdog960/Mythwrought/pull/564) · [Creator directive](CROSS_CODEX_DIRECTIVE.md) · [Ownership rule](https://github.com/hdog960/Mythwrought/issues/509)

The December 10, 2026 creator directive assigns active Alpha 1.0 development exclusively to Business Codex. The Personal transfer instructions apply when the creator explicitly reassigns development. Claude's release ended its development authority. Only the creator may reinstate it. [Ownership and quality audit](developer-checkpoints/2026-12-10-claude-quality-audit.md)

On December 11, the creator designated Personal Codex to finish Alpha 1.0 after this Business Codex session exhausts its usage. The recorded Business session holds the writer role until it stops. The Personal session starts from the latest published checkpoint and uses the transfer or interrupted-session recovery procedure below according to the live owner record. [Personal Codex handoff](developer-checkpoints/ALPHA_MANUAL_HANDOFF.md#personal-codex-after-the-business-session-ends)

## Start a fresh workspace

```sh
git clone --branch dev/business/mythwrought-alpha-civilization-20261203 --single-branch https://github.com/hdog960/Mythwrought.git mythwrought
cd mythwrought
node tools/devkit/continuity.mjs status
```

For an existing checkout, preserve local changes and fast-forward the canonical branch to the reported remote HEAD. Use Node 24, Git and GitHub write access for publication. Use Chromium with Playwright and Python 3 for the existing browser and catalog checks. Check Git authentication with the configured workspace connection before changing ownership. No operator's credentials belong in the repository.

Read the [current checkpoint](developer-checkpoints/world-ascension.json), [active owner record](developer-checkpoints/active-development.json), [consolidated roadmap and dependency register](civilization/CONTINUATION.md), and [architecture and evidence index](developer-checkpoints/ARCHITECTURE_AND_EVIDENCE.md). The status command reads the checkpoint and owner record from the exact remote Git revision. Its outer `head` is the current published commit. The checkpoint's own `head` is the implementation commit being attested. Ownership and evidence commits can follow it without changing the tested game source.

For regular ChatGPT or a manual developer during a usage interruption, use the [Alpha manual handoff](developer-checkpoints/ALPHA_MANUAL_HANDOFF.md). It includes a copy-ready prompt and a patch workflow for read-only GitHub access.

## During development

The published owner record gives the active session ID. Retain that ID for the session, including across a context compaction. Before modifying a shared path or starting another implementation slice, verify the remote owner record and known HEAD. Keep the hard height and GPU limits, the original terrain and gameplay writers, source pins, and creator release approval. Read the inherited phase or gate before changing it.

At each substantial milestone, commit the tested implementation locally. Prepare a JSON record with `phase`, `done`, `remaining`, `blocker`, and `next` strings, plus `tests`, `files` and `recovery` arrays of strings. Use exact source commits, reproducible commands and committed evidence paths or authenticated permanent URLs. Add critical new reports or reproduction inputs before the implementation commit. Then publish the checkpoint.

```sh
node tools/devkit/continuity.mjs checkpoint --session SESSION_ID --expected LAST_REMOTE_HEAD --record milestone.json --handoff-zip ../Mythwrought-Alpha-handoff.zip
```

The command validates the recorded owner, checks that local history advances the known remote commit, writes the checkpoint, and publishes it with an exact Git lease. The next remote writer sees both the implementation and checkpoint in one branch update. A competing or stale update is refused. Use this command for publication on the canonical branch. The ZIP contains the exact published revision. The previous ZIP stays available if publication fails. Run `node tools/devkit/continuity.mjs handoff --handoff-zip PATH` to recreate the ZIP from the current remote checkpoint. GitHub write privileges and the shared procedure govern participants who can invoke Git outside the command.

## Transfer ownership

1. The outgoing operator publishes its checkpoint and completes or explicitly records in-flight checks and any remaining local changes. It ceases implementation writes and releases to the incoming operator.

   ```sh
   node tools/devkit/continuity.mjs release --session OUTGOING_SESSION --to business --expected CURRENT_REMOTE_HEAD
   ```

2. The incoming operator runs `status`, checks that authority is vacant and names the incoming operator, and fast-forwards a clean local branch. It claims with a new session ID.

   ```sh
   node tools/devkit/continuity.mjs claim --operator business --session NEW_SESSION --expected RELEASE_HEAD
   ```

3. The recipient verifies the new published owner record before work. On the return trip use `personal` for both the destination and claim. One release or claim can win for each expected remote head. The other operator can read evidence while the branch is active.

## Recover an interrupted session

1. Read the newest remote owner record and checkpoint. Check for a pending workflow, completed push, GitHub change, or recoverable prior workspace before repeating interrupted work.
2. If the original session is accessible, preserve uncommitted work there in a local commit, finish the authorized checkpoint, and release normally. If the previous owner and local worker are unavailable, the creator confirms that the old operator ceased writing and explicitly authorizes recovery of the named remote head. Authority never expires automatically.
3. In a clean checkout of that exact head, record the interruption and creator decision. The authorization argument is a reference the recipient must verify before using the command.

   ```sh
   node tools/devkit/continuity.mjs recover --operator business --session RECOVERY_SESSION --expected VERIFIED_HEAD --authorization CREATOR_DECISION_REFERENCE --reason 'Creator verified that the prior session stopped before switching accounts.'
   ```

If the creator reassigns an unclaimed release to the other operator, use the same recovery command with the exact vacant release head. Record the creator decision and explain the reassignment in the reason. Recovery records the former recipient and claims authority in one leased update.

4. If a rejected push or old workspace contains unpublished work, keep its local commit or preserve it under a separate local recovery ref. Compare it against the published checkpoint and reapply only verified needed changes from the new active session. Avoid resetting, overwriting or force-pushing a stale workspace. Record anything unrecoverable honestly. The last published checkpoint is the guaranteed recovery point.

## Business Codex continuation prompt

> Resume the consolidated Mythwrought Alpha 1.0 in `hdog960/Mythwrought` on `dev/business/mythwrought-alpha-civilization-20261203`. Read `docs/CROSS_CODEX_CONTINUITY.md`, the current checkpoint and draft PR #564. Run `node tools/devkit/continuity.mjs status` against GitHub. Confirm that the outgoing Personal session ceased writing and released to Business. If it stopped unexpectedly, use only the creator-authorized recovery procedure. Claim with a new Business session ID, continue the checkpoint's next implementation task, and publish durable milestones with the continuity tool. Preserve every inherited workstream, acceptance gate and release approval.

## Personal Codex continuation prompt

> Resume the consolidated Mythwrought Alpha 1.0 in `hdog960/Mythwrought` on `dev/business/mythwrought-alpha-civilization-20261203`. Read `docs/CROSS_CODEX_CONTINUITY.md`, the current checkpoint and draft PR #564. Run `node tools/devkit/continuity.mjs status` against GitHub. Confirm that the outgoing Business session ceased writing and released to Personal. If it stopped unexpectedly, use only the creator-authorized recovery procedure. Claim with a new Personal session ID, continue the checkpoint's next implementation task, and publish durable milestones with the continuity tool. Preserve every inherited workstream, acceptance gate and release approval.

The local cold-start rehearsal is separate from a live exchange between the two Codex accounts. Confirm each real account has repository write access and record its first successful claim and checkpoint before calling the transfer qualified across accounts.
