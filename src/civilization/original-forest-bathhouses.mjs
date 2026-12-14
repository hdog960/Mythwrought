const attendant = {
  occupation: 'bath-attendant', publicShift: 0, publicService: 'bathhouse', turns: 0,
  intents: { travel: ['walk-to-bathing-court', 'return-to-bath-shelter'],
    rest: ['attend-bathing-court', 'attend-bath-shelter'] },
};

// The native workday audit derives these positions from the original courts and service rooms.
export const originalForestBathhouses = [
  {
    ...attendant, key: 'moonfern-pocket-bath-grove', canonicalId: 'r1:bathhouse:enchanted-forest:small:001',
    sourceVersion: '4f7609a69f4f9f20519b03345c9430c5b286373c6e96b71e63c67fd49405ff2f',
    extents: { x: 17, z: 21 }, building: 'Moonfern Pocket Bath Grove', displayName: 'Moonfern Bath Attendant',
    publicCell: [8, 1, 10], routeOffset: [[8.5, 1, 17.5], [8.5, 1, 16.5], [8.5, 1, 15.5], [8.5, 1, 14.5],
      [9.5, 1, 14.5], [9.5, 1, 13.5], [9.5, 1, 12.5], [9.5, 1, 11.5], [9.5, 1, 10.5]],
  },
  {
    ...attendant, key: 'moonpond-cloister-baths', canonicalId: 'r1:bathhouse:enchanted-forest:medium:001',
    sourceVersion: '3db690a28990c3504e35be788cdb4decf688c8a3cf72c899eb2a5654e8aed54b',
    extents: { x: 25, z: 25 }, building: 'Moonpond Cloister Baths', displayName: 'Moonpond Bath Attendant',
    publicCell: [12, 1, 13], routeOffset: [[12.5, 1, 20.5], [12.5, 1, 19.5], [12.5, 1, 18.5], [12.5, 1, 17.5],
      [13.5, 1, 17.5], [13.5, 1, 16.5], [13.5, 1, 15.5], [13.5, 1, 14.5], [13.5, 1, 13.5]],
  },
];
