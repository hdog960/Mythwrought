import { isExactElderwillowPlot, elderwillowBathSanctuary } from './original-forest-bathhouses.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { settlementRegionContains } from './site-discovery.mjs';
import { verifyPavedVillageConnections } from './village-connection.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';
import { collides } from '../voxel.mjs';

const sha = /^[a-f0-9]{64}$/;
const roadKey = (x,z) => x+','+z;

/** Only an existing stock Town can receive the exact catalog-admitted original.
 * Placement discovery remains governed by the full Town schedule. */
export function admittedElderwillowTownPlot(receipts, catalog) {
  const { scope, placement, paving, placementSha256: placed, pavedStageSha256: paved } = receipts ?? {};
  if (settlementClassForSite(scope?.site) !== 'town' || !sha.test(placed ?? '') || !sha.test(paved ?? '') || placed === paved) return null;
  const reference = villagePlacementReceiptReference(scope, placed, 'placement');
  const roadReference = villagePlacementReceiptReference(scope, paved, 'road');
  if (placement?.revision !== 1 || placement.claim !== scope.site || placement.request?.source !== 'civ:placement' ||
      placement.request.evidence !== reference || paving?.revision !== 2 || paving.claim !== scope.site + ':road' ||
      paving.request?.source !== 'civ:road' || paving.request.expectedRevision !== 1 ||
      paving.request.evidence !== roadReference || paving.outcome !== roadReference) return null;
  const plots = readVillageCohortPlacements(reference, placement.outcome);
  if (!plots || plots.some(plot => plot.canonicalId.split(':')[2] !== 'enchanted-forest')) return null;
  const [plot, duplicate] = plots.filter(isExactElderwillowPlot);
  if (!plot || duplicate) return null;
  const { canonicalId, sourceVersion, turns } = elderwillowBathSanctuary;
  const entry = catalog?.get(canonicalId);
  return entry?.canonicalId === canonicalId && entry.category === 'bathhouse' && entry.biome === 'enchanted-forest' &&
    entry.sourceVersion === sourceVersion && entry.settlements?.includes('town') &&
    entry.placement?.canonicalId === canonicalId && entry.placement.sourceVersion === sourceVersion &&
    entry.placement.orientations?.includes(turns) ? plot : null;
}

export function hasElderwillowTownStreet(world, scope, plot, roads) {
  if (!Array.isArray(roads) || !roads.length || roads.length > 4096 ||
      world.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator) return false;
  const coords = scope.site.split(':').slice(2).map(Number), [, rx, rz] = coords;
  if (coords[0] !== scope.seed) return false;
  // Original north entrance is [15,1,1]; z=0 is its threshold to the outside.
  const [x, y, z] = plot.origin.map((v, i) => v + [15, 1, 0][i]);
  const inside = (a,b) => settlementRegionContains(rx,rz,a,b);
  if (!inside(x,z)) return false;
  const pavers = new Map();
  for (const row of roads) {
    if (typeof row !== 'string' || !/^-?\d+,-?\d+,-?\d+$/.test(row)) return false;
    const [a,b,c] = row.split(',').map(Number);
    if (![a,b,c].every(Number.isSafeInteger) || !inside(a,c)) return false;
    if (Math.abs(a-x)+Math.abs(c-z)>10 || c>=z || Math.abs((b+1)-y)>3) continue;
    const key=roadKey(a,c);
    if (pavers.has(key)) return false;
    if (world.get(a,b,c) === VILLAGE_ROAD_PAVING_ID && world.getPack2State?.(a,b,c)?.rotation === 0)
      pavers.set(key,[a,b+1,c]);
  }
  // Consume the normal saved street: walk a real joined pair of pavers and
  // its supported approach, in both directions. A lone/nearby prop is not a road.
  for (const [a,b,c] of pavers.values()) {
    if (a!==x || z-c>5) continue;
    const path=[[a,b,c]];
    for(let at=c+1;at<=z;at++){
      const prior=path.at(-1)[1];
      const feet=[prior,prior+1,prior-1].find(h=>inside(x,at)&&!collides(world,x+.5,h,at+.5)&&collides(world,x+.5,h-.002,at+.5));
      if(feet===undefined) break;
      path.push([x,feet,at]);
    }
    if(path.at(-1)[2]!==z || !verifyPavedVillageConnections(world,[path]).ok) continue;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const neighbor=pavers.get(roadKey(a+dx,c+dz));
      if(neighbor&&verifyPavedVillageConnections(world,[[neighbor,...path]]).ok) return true;
    }
  }
  return false;
}

export function authorizesElderwillowTownService(world, receipts, catalog, roads) {
  const plot = admittedElderwillowTownPlot(receipts, catalog);
  return Boolean(plot && hasElderwillowTownStreet(world, receipts.scope, plot, roads));
}
