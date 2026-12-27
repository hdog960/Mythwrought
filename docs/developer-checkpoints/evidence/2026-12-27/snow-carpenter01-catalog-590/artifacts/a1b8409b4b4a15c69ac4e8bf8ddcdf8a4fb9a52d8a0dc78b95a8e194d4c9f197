const catalogs = new Map([
  [28473, { directory: 'seed28473-v55-brassfan',
    read: () => import('../../assets/civilization/seed28473-v55-brassfan/review.mjs') }],
  [29705, { directory: 'seed29705-v55-brassfan',
    read: () => import('../../assets/civilization/seed29705-v55-brassfan/review.mjs') }],
  [30231, { directory: 'seed30231-v55-brassfan',
    read: () => import('../../assets/civilization/seed30231-v55-brassfan/review.mjs') }],
]);

export const reviewedBrassfanCatalog = seed => catalogs.get(seed) ?? null;
