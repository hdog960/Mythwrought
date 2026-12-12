export const FRONTIER_ENCOUNTER_SEED = 27206;

export const frontierEncounterProfiles = Object.freeze([
  { layout: 'lattice-sound', generator: 'mythwrought-world-ascension-v111-lattice-encounters',
    encounters: ['frontier-sunspire-dune-furnace', 'frontier-lattice-gate-whelp'] },
  { layout: 'storm-outworks', generator: 'mythwrought-world-ascension-v112-outworks-encounters',
    encounters: ['frontier-outworks-stormhorn', 'frontier-storm-east-clamp'] },
  { layout: 'cradle-run', generator: 'mythwrought-world-ascension-v113-cradle-encounters',
    encounters: ['frontier-runnel-stoneback', 'frontier-highridge-loom-heart'] },
].map(row => Object.freeze({ ...row, encounters: Object.freeze(row.encounters) })));

export const frontierEncounterForGenerator = generator => frontierEncounterProfiles.find(row => row.generator === generator) ?? null;
export const worldGeneratorForFrontierEncounter = layout => frontierEncounterProfiles.find(row => row.layout === layout)?.generator ?? null;
