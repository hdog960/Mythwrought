/** Detached native inspection only. Never opens, writes, or signs qualification receipts. */
import { createHash } from 'node:crypto';
import { consecutiveVillageRoadStages, openVillagePlacementStage, MAX_VILLAGE_PLACEMENT_STAGE_LENGTH } from '../../src/civilization/placement-stage.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { orientFoundationContact } from '../../src/civilization/settlement-foundation-centers.mjs';
import { discoverProceduralSettlementSite, settlementRegionContains } from '../../src/civilization/site-discovery.mjs';
import { hasWalkableSettlementEntrance } from '../../src/civilization/village-connection.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { BLOCK, worldKey } from '../../src/voxel.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from './village-plot-replay.mjs';

export const retainedRoadEnvelopeSchema = 'mythwrought.prestige-retained-road-envelope.v1';
const digest = /^[a-f0-9]{64}$/;
const sha = value => createHash('sha256').update(value).digest('hex');
const json = JSON.stringify;
const same = (a,b) => json(a) === json(b);
const hashJson = value => sha(json(value));
const point = at => Array.isArray(at) && at.length === 3 && at.every(Number.isSafeInteger);
const isRecord = bytes => typeof bytes === 'string' && bytes.length > 0 && bytes.length <= MAX_VILLAGE_PLACEMENT_STAGE_LENGTH;
const check = (ok,code) => { if (!ok) throw Object.assign(new Error(code),{code}); };
const compactScope = ({site,seed,generator}) => ({site,seed,generator});
const sameScope = (a,b) => a && same(compactScope(a),compactScope(b));

export function matchRetainedRoadOwners(world, rows) {
  if (!world || !Array.isArray(rows) || rows.length < 1) return false;
  try {
    const keys = new Set();
    return rows.every(({ at, state }) => {
      if (!point(at) || state?.id !== VILLAGE_ROAD_PAVING_ID || ![0,1].includes(state.rotation)) return false;
      const key = worldKey(...at);
      if (keys.has(key)) return false;
      keys.add(key);
      return world.base.get(...at) === BLOCK.AIR && world.base.edits.get(key) === BLOCK.AIR &&
        world.get(...at) === VILLAGE_ROAD_PAVING_ID && same(world.getPack2State(...at),state);
    });
  } catch { return false; }
}

const terminalFor = (rows, at) => rows.find(row =>
  row.at[0] === at?.[0] && row.at[1] + 1 === at?.[1] && row.at[2] === at?.[2]);

export function matchRetainedRoadEndpoint(rows, lane, endpoint, entrance, scope) {
  const direction={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]}[entrance?.facing];
  if (!direction || !point(entrance.at) || !point(endpoint) || !Array.isArray(rows) ||
      typeof scope?.site !== 'string' || !settlementClassForSite(scope.site)) return false;
  const anchor=entrance.at,[dx,dz]=direction;
  const region=scope.site.split(':').slice(3).map(Number);
  const within=([x,,z])=>settlementRegionContains(...region,x,z);
  return Array.isArray(lane) && lane.length>=3 && lane.length<=6 &&
    within(anchor) && lane.every(point) && lane.every(within) &&
    lane[0][0]===anchor[0]+dx && lane[0][2]===anchor[2]+dz &&
    lane.every(([x,,z],i)=>i===0 || Math.abs(x-lane[i-1][0])+Math.abs(z-lane[i-1][2])===1) &&
    new Set(lane.map(at=>worldKey(...at))).size===lane.length && same(lane.at(-1),endpoint) &&
    Boolean(terminalFor(rows,endpoint));
}

export function sameRetainedPavingFootprint(before, staged) {
  const paverOwners = image => JSON.parse(image.pack2[0]).cells.filter(([, , , id])=>id===VILLAGE_ROAD_PAVING_ID);
  try { return same(paverOwners(before),paverOwners(staged)); } catch { return false; }
}

/**
 * expectedEnvelopeSha256 is an independently held pin of exact UTF-8 envelope bytes,
 * not a hash supplied by an untrusted candidate. isCurrent guards the caller's
 * reviewed lease; the verifier still pins every replayed save image internally.
 * Result remains inspection only even for a genuine new placement and live route.
 */
export async function inspectRetainedRoadEnvelope({ envelopeBytes, expectedEnvelopeSha256,
  priorPlacement, priorPaving, newPlacement, planBytes, contractBytes, isCurrent }) {
  check(typeof envelopeBytes === 'string' && envelopeBytes.length > 0 && envelopeBytes.length <= 8192 &&
    digest.test(expectedEnvelopeSha256 ?? '') && sha(envelopeBytes) === expectedEnvelopeSha256,'envelope-pin');
  check(typeof isCurrent === 'function' && isCurrent() === true,'stale-lease');
  let envelope;
  try { envelope=JSON.parse(envelopeBytes); } catch {}
  check(envelope?.schema===retainedRoadEnvelopeSchema && ['predecessor-only','prospective-test-only'].includes(envelope.mode),'envelope-schema');
  const { scope, predecessor, addition } = envelope;
  check(scope && Number.isSafeInteger(scope.seed) && scope.site?.split(':')[2] === String(scope.seed) &&
    settlementClassForSite(scope.site) === scope.classification && ['town','village','city'].includes(scope.classification) &&
    /^mythwrought-world-ascension-v[1-9]\d*$/.test(scope.generator ?? '') &&
    ['desert','snow','temperate','mountain','enchanted-forest'].includes(scope.biome),'site-scope');
  check([predecessor?.placementSha256,predecessor?.pavingSha256,predecessor?.finalImageSha256,predecessor?.roadRowsSha256]
    .every(pin=>digest.test(pin??'')) && isRecord(priorPlacement) && isRecord(priorPaving) &&
    sha(priorPlacement) === predecessor.placementSha256 && sha(priorPaving) === predecessor.pavingSha256,'prior-pins');
  check(consecutiveVillageRoadStages(priorPlacement,priorPaving,scope),'prior-stage-chain');
  const original = openVillagePlacementStage(priorPlacement,scope).stage;
  const paved = openVillagePlacementStage(priorPaving,scope).stage;
  check(hashJson(paved.staged) === predecessor.finalImageSha256 && hashJson(paved.road) === predecessor.roadRowsSha256,'prior-image-pins');
  const inspectAddition = () => {
    if (envelope.mode==='predecessor-only') {
      check(addition===undefined && newPlacement===undefined && planBytes===undefined && contractBytes===undefined,'unexpected-addition');
      return null;
    }
    check([addition?.placementSha256,addition?.planSha256,addition?.sourceVersion,addition?.placementContractSha256]
      .every(pin=>digest.test(pin??'')) && typeof addition.canonicalId==='string' &&
      point(addition.origin) && [0,1,2,3].includes(addition.turns) && point(addition.roadEndpointFeet) &&
      point(addition.entrance?.at) && ['north','east','south','west'].includes(addition.entrance?.facing),'addition-scope');
    check(isRecord(newPlacement) && typeof planBytes==='string' && planBytes.length<=MAX_VILLAGE_PLACEMENT_STAGE_LENGTH &&
      sha(newPlacement)===addition.placementSha256 && sha(planBytes)===addition.planSha256,'addition-pins');
    const placed=openVillagePlacementStage(newPlacement,scope).stage;
    check(placed && placed.road===undefined && placed.extension===undefined && placed.service===undefined,'addition-stage');
    check(same(placed.before,paved.staged) && hashJson(placed.before)===predecessor.finalImageSha256,'held-before-chain');
    check(!same(placed.before,placed.staged),'unchanged-placement');
    const exact=placed.plots.filter(plot=>plot.canonicalId===addition.canonicalId);
    check(exact.length===1 && exact[0].sourceVersion===addition.sourceVersion && same(exact[0].origin,addition.origin) &&
      exact[0].turns===addition.turns && !original.plots.some(plot=>same(plot,exact[0])),'placed-original');
    const others=placed.plots.filter(plot=>plot.canonicalId!==addition.canonicalId);
    check(others.length===original.plots.length && original.plots.every(prior=>
      others.some(plot=>plot.canonicalId===prior.canonicalId && plot.sourceVersion===prior.sourceVersion &&
        plot.turns===prior.turns && same(plot.origin,prior.origin))), 'prior-plot-roster');
    check(typeof contractBytes==='string' && contractBytes.length<=MAX_VILLAGE_PLACEMENT_STAGE_LENGTH &&
      sha(contractBytes)===addition.placementContractSha256,'placement-contract-pin');
    let contract;
    try { contract=JSON.parse(contractBytes); } catch {}
    const [authored]=Array.isArray(contract?.entrances)?contract.entrances:[];
    const facings=['north','east','south','west'];
    check(contract?.canonicalId===exact[0].canonicalId && contract.sourceVersion===exact[0].sourceVersion &&
      point(contract.dimensions) && contract.dimensions.every(n=>n>0) &&
      Array.isArray(contract.orientations) && contract.orientations.includes(exact[0].turns) &&
      contract.entrances?.length===1 && authored?.road===true && point(authored.at) &&
      authored.at.every((n,i)=>n>=0&&n<contract.dimensions[i]) && facings.includes(authored.facing),'placement-contract');
    const [x,y,z]=exact[0].origin,[w,,d]=contract.dimensions;
    const [ax,az]=orientFoundationContact(authored.at[0],authored.at[2],w,d,exact[0].turns);
    const entrance={at:[x+ax,y+authored.at[1],z+az],facing:facings[(facings.indexOf(authored.facing)+exact[0].turns)%4]};
    check(same(entrance.at,addition.entrance.at) && entrance.facing===addition.entrance.facing,'unrelated-entrance');
    let plan;
    try { plan=JSON.parse(planBytes); } catch {}
    check(plan?.kind==='mythwrought.settlement-prestige.v1' && sameScope(plan.scope,scope) && plan.road===null &&
      plan.beforeSha256===predecessor.finalImageSha256 && plan.original?.canonicalId===addition.canonicalId &&
      plan.original.sourceVersion===addition.sourceVersion && same(plan.pose?.origin,addition.origin) &&
      plan.pose.turns===addition.turns,'addition-plan');
    const lane=plan.approaches?.[0];
    check(plan.approaches?.length===1 &&
      matchRetainedRoadEndpoint(paved.road,lane,addition.roadEndpointFeet,entrance,scope),'retained-road-endpoint');
    check(sameRetainedPavingFootprint(placed.before,placed.staged),'changed-paving-footprint');
    return {lane,entrance};
  };
  const prospective=inspectAddition();
  const sourceStorage=storageForVillageImage(scope.seed,original.before);
  const source=openM2World(sourceStorage,planM2WorldChoice(String(scope.seed)));
  const [rx,rz]=scope.site.split(':').slice(3).map(Number);
  const native=source.source==='primary' && discoverProceduralSettlementSite(source.world,rx,rz);
  check(native?.id===scope.site && native.biome===scope.biome && native.classification===scope.classification &&
    source.world.base.generationProfile?.generator===scope.generator,'native-site');

  const readRoad = world => {
    check(world.seed === scope.seed && world.base.generationProfile?.generator === scope.generator &&
      matchRetainedRoadOwners(world,paved.road),'retained-paver-owner');
  };
  check(isCurrent() === true,'stale-lease');
  await inspectSavedVillageStage(priorPaving,readRoad,{ allowCompactPack1:true });
  check(isCurrent()===true,'stale-lease');
  const result = state => Object.freeze({ schema:retainedRoadEnvelopeSchema, state, site:scope.site,
    pavers:paved.road.length, reviewOnly:true, grantsPlacementAuthority:false, grantsAdmissionAuthority:false });
  if (!prospective) return result('verified-predecessor-only');
  check(isCurrent()===true,'stale-lease');
  await inspectSavedVillageStage(newPlacement,world=>{
    readRoad(world);
    check(hasWalkableSettlementEntrance(world,{ plan:{ entrances:[prospective.entrance] }, approaches:[prospective.lane] },
      prospective.entrance),'unconnected-retained-road');
  },{allowCompactPack1:true});
  check(isCurrent()===true,'stale-lease');
  return Object.freeze({...result('prospective-test-only-no-accreditation'),synthetic:true,newPlacementContinuityVerified:false});
}
