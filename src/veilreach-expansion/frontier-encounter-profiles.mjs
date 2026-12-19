export const FRONTIER_ENCOUNTER_SEED = 27206;

const additionalEncounterLayouts = [
  'blackecho-passage', 'broken-compass', 'cloudwell-ring', 'four-gates', 'highwater-bend', 'keel-channel',
  'lantern-confluence', 'lockwater-courts', 'obsidian-steps', 'oldstone-signal', 'skyroot-fork', 'sundial-reach',
  'terrace-pilgrimage', 'three-sills', 'tidebreak', 'twin-harbors', 'whiteglass-loom', 'windfold-chain',
];

export const frontierEncounterProfiles = Object.freeze([
  { layout: 'lattice-sound', generator: 'mythwrought-world-ascension-v111-lattice-encounters',
    encounters: ['frontier-sunspire-dune-furnace', 'frontier-lattice-gate-whelp'] },
  { layout: 'storm-outworks', generator: 'mythwrought-world-ascension-v112-outworks-encounters',
    encounters: ['frontier-outworks-stormhorn', 'frontier-storm-east-clamp'] },
  { layout: 'cradle-run', generator: 'mythwrought-world-ascension-v113-cradle-encounters',
    encounters: ['frontier-runnel-stoneback', 'frontier-highridge-loom-heart'] },
  ...additionalEncounterLayouts.map(layout => ({ layout, generator: 'mythwrought-world-ascension-v114-' + layout + '-encounters' })),
].map(row => Object.freeze(row.encounters ? { ...row, encounters: Object.freeze(row.encounters) } : row)));

export const frontierEncounterForGenerator = generator => frontierEncounterProfiles.find(row => row.generator === generator) ?? null;
export const worldGeneratorForFrontierEncounter = layout => frontierEncounterProfiles.find(row => row.layout === layout)?.generator ?? null;
