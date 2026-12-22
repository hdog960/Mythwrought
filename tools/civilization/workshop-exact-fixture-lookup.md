# Read an exact fixture choice from a sealed Workshop release

Run from the project checkout:

```text
node tools/civilization/workshop-exact-fixture-lookup.mjs PACKAGE_ROOT FILES_JSON_SHA256 ORIGINAL_ID SOURCE_SHA256 X,Y,Z PACK_ASSET
```

Use the package folder containing `files.json` and `site/`, and the externally recorded SHA-256 of that file. Supply the original's Builder-local anchor and exact symbolic asset, not global Workshop coordinates. The tool validates the frozen plot identity, native row, delivered strip, and bank bytes. It does not open the game or read player edits. Missing, ambiguous, and unprovable records fail closed.

`variantProvenance: "workshop-owner-selection-record"` confirms that the sealed row carries an explicit Workshop selection record for this exact original, source version, asset, and anchor. That can inform an Alpha source opener when its independently approved reuse rule allows this scope. `"visual-precedent-only"` is not an owner choice. An explicit newer Alpha choice supersedes a Workshop choice **for Alpha only**. The lookup always returns `alphaAuthority: false`, never changes either project, and never replaces normal Alpha asset, placement, worker, or owner checks.
