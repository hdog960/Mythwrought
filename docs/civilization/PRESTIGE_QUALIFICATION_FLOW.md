# Prestige qualification batch (developer only)

From the exact checkout, run:

    node tools/civilization/prestige-qualification-flow.mjs tests/fixtures/civ/prestige-qualification-flow-controls.json scratch-report.json

Add --validate-only to check the pinned predecessor, supplied source contracts
and reference statuses without mounting a world or scouting. Reports never
overwrite an existing path. The supplied control uses the genuine ordinary
Saffroncup road (14 retained plots, 874 pavers), stock Sunneedle as an
already-admitted control, and exact Ochreshade geometry from a reviewed
source-only transport. The historical Sunneedle admission is not rerun or
counted. An advisory pose need not equal the separately reviewed installed pose.

Copy the fixture to make a request. Keep one pinned complete ordinary
predecessor, its exact v120/etc. scope and center, a single near point and
explicit socket/pose/native/column limits. Each batch holds 1–6 unique original
IDs with exact source and placement-contract SHA256. A stock control must be
explicitly marked and already admitted; an unknown unapproved source/contract
is refused, not substituted. The only alternate source transport currently
bound here is reviewed-eastern-desert-source-only. It provides geometry and a
contract, not the original review scope or any role or placement permission.

The default preserves ordinary scout ordering. With reuseArchiveAuthentication
true one worker reuses authenticated read-only archive facts in that exact
mounted world and revision. allowLateralSpurs is an explicit, bounded option;
a preview never writes the existing road or installs any proposed spur.

Prefab evidence is optional: provide the frozen Builder checkout in builder,
and each intrinsic {file,sha256,mode,turns,allowCompactPack1} to call the
existing exact reuser with the candidate contract digest. A missing report is
missing; a declined reuse is not-tested, with the reasons preserved. The
runner does not re-run intrinsic qualification or treat a roof/footing
preview as proof. Preview may still shortlist an exact authorized source
while intrinsic evidence is missing.

Optional proofRefs (at most three {file,sha256}) are existing typed receipts
passed to the owner as references only. Even a right digest/subject/scope is
not accepted installed evidence: actual evidence artifacts must still be
opened with the official scoped owner verifier, and the official intake
assessor/writer handles real receipts. This command issues no receipt,
requires no per-candidate human click, makes no production writes, and
always reports zero admissions. Site bearing, walking, protection, Save and
cold recovery remain specific to each exact installed site.

Set `"pack5SourcePrecheck": true` to inspect authored Pack 5 variants before
opening terrain. For ordinary Hearth originals with the exact stock reviewed
receiving overlay, the same resolver used by the native materializer reports
missing variants and invalid descriptors by original, asset, role, and cell.
No default is inferred. If actual mounting geometry is not authenticated
(including source-only reviewed transports), status remains `not-verified`;
immutable raw omissions are diagnostics only and do not block scouting.
This check never implies shape fit, placement, or approval.

## Optional per-pose receiver evidence

Set `"includePoseEvidence": true` inside `road` to report the existing
bounded receiver outcomes per candidate. Complete successful preflights
report no terrain edits or the exact counts of bounded cuts, foundation,
approach fill and new paving. Exact receiver refusals report their reason
and coordinate when available. Unchecked poses are unknown: this is not
exhaustive, does not reorder sites or add native calls, and can never
replace mounted play or catalog proof.
