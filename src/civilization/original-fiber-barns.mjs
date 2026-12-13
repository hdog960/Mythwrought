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
];
