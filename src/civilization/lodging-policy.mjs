import { originalRegionalInns } from './original-regional-inns.mjs';

const ordinaryLodgingTerms = Object.freeze({ currencyRef: 'adventure:coin', revision: 'civ:lodging:v1', tariff: 120, bedAsset: 'pack5:082' });

// The mounted source and original guest-room routes establish these local anchors.
const siltarch = Object.freeze({
  ...ordinaryLodgingTerms,
  canonicalId: 'r1:inn:desert:small:003',
  sourceVersion: '11266ba0d7921545e0c7caf0a5ed0b17307784a3ae0ad364fb604d0ef85a8152',
  turns: 0,
  label: 'Siltarch Lantern Court Inn',
  extents: Object.freeze({ x: 39, z: 33 }),
  rooms: Object.freeze([
    Object.freeze({ id: 'west-sleeping', label: 'West guest room', bed: Object.freeze([5, 1, 12]),
      stance: Object.freeze([7, 1, 13.375]), variant: 'wanderer-quilt', rotation: 0 }),
    Object.freeze({ id: 'south-sleeping', label: 'South guest room', bed: Object.freeze([12, 1, 27]),
      stance: Object.freeze([14, 1, 26.625]), variant: 'wanderer-quilt', rotation: 0 }),
    Object.freeze({ id: 'east-sleeping', label: 'East guest room', bed: Object.freeze([21, 1, 26]),
      stance: Object.freeze([20.25, 1, 27.625]), variant: 'wanderer-quilt', rotation: 0 }),
  ]),
});

const brassfan = Object.freeze({
  ...ordinaryLodgingTerms,
  canonicalId: 'r1:inn:desert:small:004',
  sourceVersion: '862051aa1c7d94e58916dc48caedacea4254907f02fcb3da9010d9e6c13d162d',
  turns: 3,
  label: 'Brassfan Caravan Court Inn',
  extents: Object.freeze({ x: 36, z: 32 }),
  rooms: Object.freeze([
    Object.freeze({ id: 'west-guest', label: 'West guest room', bed: Object.freeze([10, 1, 26]),
      stance: Object.freeze([9.5, 1, 26.5]), variant: 'wanderer-quilt', rotation: 0 }),
    Object.freeze({ id: 'middle-guest', label: 'Middle guest room', bed: Object.freeze([19, 1, 26]),
      stance: Object.freeze([18.5, 1, 26.5]), variant: 'wanderer-quilt', rotation: 0 }),
    Object.freeze({ id: 'east-guest', label: 'East guest room', bed: Object.freeze([27, 1, 26]),
      stance: Object.freeze([26.5, 1, 26.5]), variant: 'wanderer-quilt', rotation: 0 }),
  ]),
});

const innPolicies = new Map([[siltarch.canonicalId, siltarch], [brassfan.canonicalId, brassfan], ...originalRegionalInns.map(inn =>
  [inn.canonicalId, Object.freeze({ ...ordinaryLodgingTerms, ...inn })])]);

export function readLodgingPolicy({ canonicalId, sourceVersion, turns } = {}) {
  const policy = innPolicies.get(canonicalId);
  return policy?.sourceVersion === sourceVersion && policy?.turns === turns ? policy : null;
}
