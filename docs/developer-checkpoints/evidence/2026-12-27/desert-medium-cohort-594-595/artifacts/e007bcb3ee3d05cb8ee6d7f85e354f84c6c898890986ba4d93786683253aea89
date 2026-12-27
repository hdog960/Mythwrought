import { validPrestigeApproachFill } from './prestige-approach-fill.mjs';
import { settlementEarthworksDigest } from './settlement-earthworks.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';

const issued = new WeakMap();
const coordinate = point => Array.isArray(point) && point.length === 3 && point.every(Number.isSafeInteger);
const samePoint = (a, b) => coordinate(a) && coordinate(b) && a.every((n, i) => n === b[i]);

/** Host-only permit. The verifier authenticates the owner, expiry and every
 * claim against its existing trust store. Proposal data never supplies a verifier. */
export async function openPrestigePavedRoute({ permit, verifyPermit, scope, beforeSha256, original, pose, approach, road, approachFill }) {
  const maxRoutePoints = permit?.maxRoutePoints;
  if (typeof verifyPermit !== 'function' || !Number.isSafeInteger(maxRoutePoints) || maxRoutePoints < 10 ||
      !Array.isArray(road?.route) || road.route.length < 10 || road.route.length > maxRoutePoints ||
      !Array.isArray(road.cells) || road.cells.length !== road.route.length - 2 ||
      !Array.isArray(approach) || approach.length < 3 || approach.length > 5 ||
      !Array.from(approach).every(coordinate) || !coordinate(pose?.origin) || ![0, 1, 2, 3].includes(pose.turns))
    return null;
  if (approachFill !== undefined && !validPrestigeApproachFill(approachFill, approach)) return null;
  const approachFillBytes = JSON.stringify(approachFill);
  const { route, cells } = road;
  if (!Array.from(route).every(coordinate) || new Set(route.map(([x, , z]) => x + ',' + z)).size !== route.length ||
      route.slice(1).some(([x, y, z], i) => Math.abs(x - route[i][0]) + Math.abs(z - route[i][2]) !== 1 ||
        Math.abs(y - route[i][1]) > 1)) return null;
  // Survey order determines the cobble orientation at turns.
  if (!Array.from(cells).every((cell, i) => {
    const [x, y, z] = route[i + 1];
    return samePoint(cell?.at, [x, y - 1, z]) && Number.isSafeInteger(cell.prior) &&
      cell.state?.id === VILLAGE_ROAD_PAVING_ID && cell.state.rotation === Number(route[i + 2][0] !== x);
  })) return null;
  if (approachFill !== undefined) {
    const pavedColumns = new Set(cells.map(({ at: [x, , z] }) => x + ',' + z));
    if (approachFill.some(({ x, z }) => pavedColumns.has(x + ',' + z))) return null;
  }
  const terminal = approach.at(-1);
  const reverseWalk = samePoint(route.at(-1), terminal);
  if (!reverseWalk && !samePoint(route[0], terminal)) return null;
  const roadBytes = JSON.stringify(road);
  const surveyBytes = JSON.stringify(route);
  const paverBytes = JSON.stringify(cells);
  const routePoints = route.length;
  const poseBytes = JSON.stringify({ origin: pose.origin, turns: pose.turns });
  const approachBytes = JSON.stringify(approach);
  const claims = Object.freeze({
    kind: 'mythwrought.settlement-prestige-paved-route.v1',
    site: scope.site, seed: scope.seed, generator: scope.generator, beforeSha256,
    canonicalId: original.canonicalId, sourceVersion: original.sourceVersion,
    poseSha256: await settlementEarthworksDigest(poseBytes),
    approachSha256: await settlementEarthworksDigest(approachBytes),
    surveySha256: await settlementEarthworksDigest(surveyBytes),
    paversSha256: await settlementEarthworksDigest(paverBytes), routePoints, maxRoutePoints,
    ...(approachFillBytes !== undefined && { approachFillSha256: await settlementEarthworksDigest(approachFillBytes) }),
  });
  try {
    if (await verifyPermit(permit, claims) !== true) return null;
  } catch {
    return null;
  }
  const token = Object.freeze({});
  issued.set(token, { claims, roadBytes, poseBytes, approachBytes, approachFillBytes, reverseWalk });
  return token;
}

export function matchesPrestigePavedRoute(token, { world, site, canonicalId, sourceVersion, pose, approach, terminal, road, approachFill }) {
  const proof = issued.get(token);
  if (!proof || proof.claims.site !== site.id || proof.claims.seed !== world.seed ||
      proof.claims.generator !== world.base?.generationProfile?.generator ||
      proof.claims.canonicalId !== canonicalId || proof.claims.sourceVersion !== sourceVersion ||
      proof.poseBytes !== JSON.stringify({ origin: pose?.origin, turns: pose?.turns }) ||
      proof.approachBytes !== JSON.stringify(approach) || proof.approachFillBytes !== JSON.stringify(approachFill) ||
      proof.roadBytes !== JSON.stringify(road)) return false;
  const walk = proof.reverseWalk ? road.route.toReversed() : road.route;
  if (!samePoint(walk[0], terminal)) return false;
  const [x, feet, z] = walk.at(-1);
  return world.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID &&
    world.getPack2State?.(x, feet - 1, z)?.id === VILLAGE_ROAD_PAVING_ID;
}
