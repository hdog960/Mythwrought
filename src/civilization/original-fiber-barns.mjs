// Mounted native routes from the authored drying bays to the original cart reception.
const fiberWorkdayIntents = Object.freeze({ travel: ['walk-to-fiber-reception', 'return-to-drying-bay'],
  rest: ['attend-fiber-reception', 'dry-and-sort-fiber'] });

export const originalFiberBarns = [
  {
    key: 'fernhook', canonicalId: 'r1:farm-barn:enchanted-forest:small:001',
    sourceVersion: '5ecf7a897b1d8a3c4c30f0848186dbe455324ed35d0c1ce2339559c1f32dafb0',
    turns: 0, extents: { x: 19, z: 25 }, building: 'Fernhook Coppice Drying Barn',
    displayName: 'Fernhook Barn Worker', occupation: 'barn-worker',
    routeOffset: [
      [5.5, 1, 14.5], [5.5, 1, 13.5], [5.5, 1, 12.5], [5.5, 1, 11.5],
      [5.5, 1, 10.5], [5.5, 1, 9.5], [5.5, 1, 8.5], [5.5, 1, 7.5],
      [6.5, 1, 7.5], [7.5, 1, 7.5], [8.5, 1, 7.5], [9.5, 1, 7.5],
      [10.5, 1, 7.5], [10.5, 1, 6.5], [10.5, 1, 5.5], [10.5, 1, 4.5],
    ],
    publicCell: [9, 1, 4], publicShift: 0,
    stockPolicyRevision: 'adventure:ad6:fernhook-fiber-v1', intents: fiberWorkdayIntents,
  },
  {
    key: 'latticegrove', canonicalId: 'r1:farm-barn:enchanted-forest:medium:001',
    sourceVersion: 'b28c0bc1be1f2ecd408cc0b587193e7beb67fe6a0b40bbcf93e817c840115045',
    turns: 0, extents: { x: 23, z: 25 }, building: 'Latticegrove Drying & Tackle Barn',
    displayName: 'Latticegrove Barn Worker', occupation: 'barn-worker',
    routeOffset: [
      [6.5, 1, 13.5], [6.5, 1, 12.5], [6.5, 1, 11.5], [6.5, 1, 10.5],
      [6.5, 1, 9.5], [6.5, 1, 8.5], [6.5, 1, 7.5], [7.5, 1, 7.5],
      [8.5, 1, 7.5], [9.5, 1, 7.5], [10.5, 1, 7.5], [11.5, 1, 7.5],
      [12.5, 1, 7.5], [12.5, 1, 6.5], [12.5, 1, 5.5], [12.5, 1, 4.5],
    ],
    publicCell: [11, 1, 4], publicShift: 0,
    stockPolicyRevision: 'adventure:ad6:latticegrove-fiber-v1', intents: fiberWorkdayIntents,
  },
  {
    key: 'briarhall', canonicalId: 'r1:farm-barn:enchanted-forest:large:001',
    sourceVersion: 'f832eecbb32a04eeaf92222c3199e81fb1a549216fb604740ec10385edd435a0', turns: 0, extents: { x: 31, z: 33 },
    building: 'Briarhall Triple-Gallery Curing Barn', displayName: 'Briarhall Barn Worker', occupation: 'barn-worker',
    publicCell: [15, 1, 5], publicShift: 0, routeOffset: [
      [24.5, 1, 16.5], [24.5, 1, 15.5], [24.5, 1, 14.5], [24.5, 1, 13.5], [24.5, 1, 12.5],
      [24.5, 1, 11.5], [24.5, 1, 10.5], [24.5, 1, 9.5], [24.5, 1, 8.5], [23.5, 1, 8.5],
      [22.5, 1, 8.5], [21.5, 1, 8.5], [20.5, 1, 8.5], [19.5, 1, 8.5], [18.5, 1, 8.5],
      [17.5, 1, 8.5], [16.5, 1, 8.5], [16.5, 1, 7.5], [16.5, 1, 6.5], [16.5, 1, 5.5],
    ],
    stockPolicyRevision: 'adventure:ad6:briarhall-fiber-v1', intents: fiberWorkdayIntents,
  },
];

// Briarhall is a large original. The roster gives large buildings no Village weight (settlement-catalog-offer.mjs),
// so a Town is its first permitted class. It opens only where the catalog admits this exact version for Towns.
export const briarhallCuringBarn = originalFiberBarns.find(({ key }) => key === 'briarhall');

export function isExactBriarhallTownPlot(plot) {
  const { canonicalId, sourceVersion, turns } = briarhallCuringBarn;
  return plot?.canonicalId === canonicalId && plot.sourceVersion === sourceVersion && plot.turns === turns;
}

export function admittedBriarhallTownPlot(plots, catalog) {
  const { canonicalId, sourceVersion, turns } = briarhallCuringBarn;
  const plot = plots?.find(isExactBriarhallTownPlot);
  const entry = plot && catalog?.get?.(canonicalId);
  return plot?.sourceVersion === sourceVersion && plot.turns === turns && entry?.sourceVersion === sourceVersion &&
    entry.biome === 'enchanted-forest' && entry.category === 'farm-barn' && entry.settlements?.includes('town') &&
    entry.placement?.orientations?.includes(turns) === true ? plot : null;
}
