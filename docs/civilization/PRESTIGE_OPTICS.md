# Prestige camera planning and verification

The source-relative, material workshop and foreground planners use one in-memory index per search. Each index groups real source cells by physical render owner. An owner is visible when at least one actual cell passes the existing frustum test. The planner recomputes terrain rays and stock renderer selection at each pose. Nothing is persisted between sources or sites. Installed captures and independent rechecks still read the original rows.

The visual verifier accepts a half-height floor only with integer horizontal coordinates and a grounded, non-Creative stock observation within 0.025 blocks of the nominated center and feet. Aim, graphics, freshness, drawn owners, accepted image and full source coverage still apply. The fresh material margin includes every voxel corner, even where an archived view's cell centers looked clear.

## Normal checks

Run from the game checkout with its stock assets and fixtures available.

```sh
node --test --test-concurrency=2 tests/civ-prestige-visual-views.test.mjs tests/prestige-optics-recovery.test.mjs tests/civ-prestige-source-composition-screen.test.mjs tests/civ-prestige-visual-handoff.test.mjs tests/civ-prestige-visual-views-site.test.mjs
```

The watchtower and forge tests use the historical evidence folders from December 25 and 27, 2026. The source review ZIP alone omits these files.

## Private q1960 armorer replay

The south-facing Enchanted Forest armorer has a separate weatherproofing check. If the first ring cannot provide a front and an independent side, the planner searches at most 45 more columns relative to the actual approach. It checks under foliage for the terrain and tests each unique route seat if an underside view is needed. Every nomination must pass the owner projection, grounding, source sight, composition and complete coverage checks. A changed camera discards its old reservation and authorization stamps.

Use a disposable staging directory for the original private portable q1960 optics bundle. Extract its stock.zip into the directory, then copy the contents of its stage directory over that stock copy. Preserve the original bundle unchanged. Apply the following updated files to the disposable directory at the same relative paths.

- tests/helpers/civ-prestige-visual-views.mjs
- tools/civilization/material-balanced-shell-plan.mjs
- tools/civilization/prestige-foreground-clear-exterior.mjs
- tools/civilization/prestige-weather-optics.mjs
- tools/civilization/replay-prestige-weather-optics.mjs

For the archived private shell, the matching private sw-m5.js has SHA-256 `134691503cf6a4d0d9b56c0d2df3e7375ef14c5c36003e93eec05d97fa534313`. The older portable stage omits that override. Use the exact matching private file for a full shell check in the disposable copy. The public stock worker remains unchanged.

From that directory run the following command with the path to the original extracted bundle containing the manifest and inputs.

```sh
node tools/civilization/replay-prestige-weather-optics.mjs /path/to/unpacked-bundle
```

The replay pins input bytes and checks that a newly occupied camera location or changed target is refused. It prints one result per archived site. The elapsed time covers camera planning and rechecking after mounting. No browser launches, role checks, new owner records or approvals occur.

For a newly prepared private build, the guarded armorer runner can keep its existing import path by using this bridge at the staging root as forest-armorer-weather-optics-v4.mjs.

```js
export {planWeatherFullViews,recheckWeatherRoofOptics} from './tools/civilization/prestige-weather-optics.mjs';
```

Build a fresh dependency manifest, recheck all camera columns against the live owner projection and bind the new plan through the normal reviewer before installed work. The original signed build and its authorization cannot cover changed files or camera locations. Keep the private armorer source and bridge out of the general production catalog.
