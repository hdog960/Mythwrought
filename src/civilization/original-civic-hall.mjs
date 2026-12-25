import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { observeGroundedService } from '../civilization/grounded-service-visit.mjs';
import { housePositions, resolveHearthCell } from '../civilization/hearth-materializer.mjs';
import { originalInstitutionPlacement } from '../civilization/original-institution.mjs';
import { inspectOriginalGroundedInstitutionCourse } from '../civilization/original-library-course.mjs';
import { settlementClassForSite, settlementLandmarkId } from '../civilization/settlement-identity.mjs';
import { openWorkplaceCitizen } from '../civilization/workplace-citizen.mjs';
import { readVillageCohortPlacements,villagePlacementReceiptReference } from '../civilization/placement-stage.mjs';
import { settlementRegionContains } from '../civilization/site-discovery.mjs';
import { verifyPavedVillageConnections } from '../civilization/village-connection.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../civilization/village-road.mjs';
import { traverseRetainedDescent } from '../living-underworld/retained-switchback-descent-route.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR as generator } from '../environment-ground.mjs';
export const villageCivicHallSources=Object.freeze([
 Object.freeze({canonicalId:'r4:civic-hall:temperate:small:01',sourceVersion:'660a7f9b405c6ec758bb154ea1b4102506131e106a280d7847c13d47eb7b6a86',biome:'temperate',placementSha256:'cabbef6485e2273370471c6bf348c19dc8b2b41ce5381414ea755dc94b2072e4'}),
 Object.freeze({canonicalId:'r4:civic-hall:snow:small:01',sourceVersion:'5d17ae1c4c6a9ec1c8f090c493245895797641ba243a404ba39f540cdaf738c2',biome:'snow',placementSha256:'fdc64f26289871c304b6f4ac332c656b48ceecd070b0d57c97637473a51f3e38'}),
 Object.freeze({canonicalId:'r4:civic-hall:desert:small:01',sourceVersion:'52c5ef95e27f25670350194c3c51a7fc2131b71a669fb1c559140caad0f44061',biome:'desert',placementSha256:'c7ddf19bf6603b1d011ad12e64dec12d1ea64a5b7f8e630312ed6b7c671d5a96'}),
 Object.freeze({"canonicalId":"r4:civic-hall:enchanted-forest:small:01","sourceVersion":"1dbb51b764673db5289ea8dfe06bc209a7fa0666bdab8db808c5ee31ba08726c","biome":"enchanted-forest","placementSha256":"5ee9338601bbbfdac986d8b004e73085eae2cd1d635f7b92e77fcd06078707e8"}),
 Object.freeze({"canonicalId":"r4:civic-hall:mountain:small:01","sourceVersion":"a7796a04bc584e3af30265011c36e12a4657570054e56ebf8978a43064917939","biome":"mountain","placementSha256":"f3fdb7bb47f21d105ffb578f56c4039d9ce7c8bf0fe3f10365768eff82970d51"}),
 Object.freeze({"canonicalId":"r4:civic-hall:temperate:medium:01","sourceVersion":"f355704d98884a8e39c856b0ce29f9f97688be20d71d09bf996587f2143b39b1","biome":"temperate","placementSha256":"a2172f882e30bf66d13ef833284140a0463f34cf2d71607aadd778ea52faac2f"}),
 Object.freeze({"canonicalId":"r4:civic-hall:mountain:medium:01","sourceVersion":"05b5ee50c4aaa13c37b6014e5dc3892db95bd29ca67e2530be822e90b9fa2c51","biome":"mountain","placementSha256":"175020608a2522daddf4545c55fecfb016482e10c0931d755975e0e8d422955c"}),
 Object.freeze({"canonicalId":"r4:civic-hall:enchanted-forest:medium:01","sourceVersion":"b25a341e2928cf5b58811dc7d6045fa29559279f0ba9796484772178f58cebc8","biome":"enchanted-forest","placementSha256":"1dab08b3a08efd167fae157cc474cc0f3950b0983be1d9d8d7aec7629ae0d7e3"}),
 Object.freeze({"canonicalId":"r4:civic-hall:temperate:medium:02","sourceVersion":"bf9d5490d39cc6512349551d7d43c079108f1c5453c71445e5e34e4a75c41305","biome":"temperate","placementSha256":"0be0b19bb5ce0b39cfa14d5ca5e90b7b1219e89a5c228bf7a5f85e9eedc090e3"}),
 Object.freeze({"canonicalId":"r4:civic-hall:temperate:small:02","sourceVersion":"baf41ba77eb9c244ea21f6297c3245a4f493b82fd4cd61cf3b7b7201df529530","biome":"temperate","placementSha256":"f3ac3693ece5f6d20cb6ecbe714a6cd8da5a01e10466cba36fdcd6ad498d2b67"}),
 Object.freeze({"canonicalId":"r4:civic-hall:snow:small:02","sourceVersion":"93fceeecc2123b95298d089b8a086cb2c70f93f326dbb3f92be63e8aed0ffd1a","biome":"snow","placementSha256":"b01cf4916ae1baaf54ca21993fa949ec0c03f8e863e8c410007877e054540ac8"}),
 Object.freeze({"canonicalId":"r4:civic-hall:desert:small:02","sourceVersion":"95b041c27e2220982372bf215ef2fa3e7c21d68927b78e7b5741145a22e3742f","biome":"desert","placementSha256":"18eaccb6549686d1dd4d276e62f556d82817194ade902a3aa5c9e9e02599d1f0"}),
 Object.freeze({"canonicalId":"r4:civic-hall:enchanted-forest:small:02","sourceVersion":"fa2ec3ad21359c83646d486666cd0cdc15d733e8f39bb9ddf5aaf2c2ef6ae0d4","biome":"enchanted-forest","placementSha256":"36116b26fd398ab8ef9c2ad7b6a9b8fbbe9d337db068ac9ade89cf18ea47d673"}),
 Object.freeze({"canonicalId":"r4:civic-hall:mountain:small:02","sourceVersion":"7a3e61ba466bbfb0f66cc36755b75257716b8b7a4e56089e0be04d16682db866","biome":"mountain","placementSha256":"02f78f64401f537faae0bd1351a6a7bd1370354c4cd60d099638f4b803d7f8d2"}),
 Object.freeze({"canonicalId":"r4:civic-hall:snow:small:04","sourceVersion":"fb0c51b3c41aa5d9c40663cb39f1fc1cd0a27ea89e649d2872796b4cba1fc146","biome":"snow","placementSha256":"baaf00b06043a99f21a6e56f0c55a25bc291297609077910e24967d5cd14a21f"}),
 Object.freeze({"canonicalId":"r4:civic-hall:desert:medium:02","sourceVersion":"0379c865c38e020329530ba033db4da0d6426452ebb7429b5073718a4ddb0810","biome":"desert","placementSha256":"2d72421e320cb5f8e751239517570f180999a505f97aeb7830fb1e4ed52fecbd"}),
 Object.freeze({"canonicalId":"r4:civic-hall:enchanted-forest:medium:03","sourceVersion":"d276d08ea352bd4be960992c8cbea01fdcea3bbf1394d1d793b5ef175daab8b1","biome":"enchanted-forest","placementSha256":"5272cc54b887cff5117a9d5e06e2a3e47bb2775e75cf66b623cae6efe2dd2a26"}),
 Object.freeze({"canonicalId":"r4:civic-hall:snow:medium:02","sourceVersion":"c1fe928013bd0cd646e7578335852b859d07b0551a7b56d0aef66cd0f7ec19bb","biome":"snow","placementSha256":"1190c3b74ea460f408e4c4b5b29718a799d59508f08822156c6f35d007c4c0aa"}),
 Object.freeze({"canonicalId":"r4:civic-hall:mountain:medium:04","sourceVersion":"96c87ff5eee9ae70d2a976b27b7a02194312e4dd493fc696f7ec00f0d643fc57","biome":"mountain","placementSha256":"7caefc6b989d3f831ed99d9b7ef9ded176e2cc2deb2cf8065e6bb8e671c11864"})
]);
const villageSource=plot=>villageCivicHallSources.find(s=>s.canonicalId===plot?.canonicalId&&s.sourceVersion===plot.sourceVersion&&plot.turns===0);
export const townCivicHallSources=Object.freeze([
 Object.freeze({"canonicalId":"r4:civic-hall:temperate:large:01","sourceVersion":"9817d37fd38cb821b2956541e313464f0e0db430bcad198025dbad14a9c1b181","biome":"temperate","placementSha256":"ff56ff7cb8eacf7b5a19a634039eb6a731fb5746032e602aff0dd1f074a047d6"}),
 Object.freeze({"canonicalId":"r4:civic-hall:mountain:large:01","sourceVersion":"952f13b247d863d107a42c01694bd65bd4086c26e7ccd7b462a8a121d7c01b3e","biome":"mountain","placementSha256":"7782964fe150ee5442a98c6a39b20d13abe3b1cdfb47ca1c202f49ea48b71acc"}),
 Object.freeze({"canonicalId":"r4:civic-hall:enchanted-forest:large:01","sourceVersion":"d387c3a7374004704549f278d822bda8ee06c6dec8fc482a1d5f4562db562e1b","biome":"enchanted-forest","placementSha256":"097055ce19006a91ea186d73c09c47c72d273b3d7fc576255d45b6ca8242da6e"}),
 Object.freeze({"canonicalId":"r4:civic-hall:temperate:large:02","sourceVersion":"f937e5e57499e8d7ea2b40d3600a41c2b0a143a33fa83c06c2fe2fa3f3797f44","biome":"temperate","placementSha256":"d3f207091709d60c89151dd62a125af888a46123d0b5217612ef3cc0278ee67f"}),
 Object.freeze({"canonicalId":"r4:civic-hall:desert:large:02","sourceVersion":"08fe5fd19a154379db20d104e93e64ed72b12de2a82156a361f20df8922c1281","biome":"desert","placementSha256":"06cc0af97d89618b99ac88cb30bd7efe1ff739d593b5e1af7e8b0a10a781f4c1"}),
 Object.freeze({"canonicalId":"r4:civic-hall:enchanted-forest:large:02","sourceVersion":"b7efbdd49c19312bb901ea26c207852a33cf1d742daa603eec42a5a0a7a42c08","biome":"enchanted-forest","placementSha256":"f349fce545be8ec990fa46a606b1aa6e912ca74f381ceccc3fb8627daa18170f"}),
 Object.freeze({"canonicalId":"r4:civic-hall:desert:large:01","sourceVersion":"3f5de746dc757d5c0d27d62e11ba26210d8e88d6029e2f4f16ddeab91c423df2","biome":"desert","placementSha256":"571c928773e1b252dc5a8ad6d3a76c77c0aedda54bb2623156ee218065a72d52"}),
 Object.freeze({"canonicalId":"r4:civic-hall:snow:large:01","sourceVersion":"73e238c34c6e043f98c50b30771d38aeea9f7f054a3dc0bd5c2a62a37691cbe8","biome":"snow","placementSha256":"c5485ad1bf5d70089dcb3cd0d80e7d83dbc719e122e7edc716c40bc4419d83a3"}),
 Object.freeze({"canonicalId":"r4:civic-hall:mountain:large:02","sourceVersion":"26f5530be0d13e3122c4e9f93da6a8e4f178146ada3ca733dc0d45495aec548d","biome":"mountain","placementSha256":"ca2005639d0beda943533d63a2c50a37e885448234fb7a13a33cc41ad41a228d"}),
 Object.freeze({"canonicalId":"r4:civic-hall:snow:large:05","sourceVersion":"f3d89c0f27ebb074b574f83da381a0e436993c747aa5bb6482a7e9d45cdeb13a","biome":"snow","placementSha256":"7f23a920606c1563c482c12e9c86cc7190d420b2ffa9328517ba69afa348fe9e"})
]);
const townSource=plot=>townCivicHallSources.find(s=>s.canonicalId===plot?.canonicalId&&s.sourceVersion===plot.sourceVersion&&plot.turns===0);
const civicSizes=Object.freeze({village:['small','medium'],town:['large']});
export const ordinaryCivicHallSource=(plot,classification)=>classification==='village'?villageSource(plot):classification==='town'?townSource(plot):undefined;
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))),v=>v.toString(16).padStart(2,'0')).join('');


const facings = ['north', 'east', 'south', 'west'];
const roadVectors = [[0,-1],[1,0],[0,1],[-1,0]];
// Road direction is the stock placed contract's exterior vector. A legacy
// raw civic opening faces inward and cannot authorize street custody.
export function civicVillageRoadDirection(localOutward,turns) {
  const facing=facings.indexOf(localOutward);
  if(facing<0||!Number.isInteger(turns)||turns<0||turns>3)return null;
  return roadVectors[(facing+turns)%4].slice();
}
export function civicVillageRoadThreshold(blueprint,plot) {
  const {overlay,placement}=originalInstitutionPlacement(blueprint,plot.sourceVersion);
  const exterior=placement.entrances[0];
  const outward=civicVillageRoadDirection(exterior?.facing,plot.turns);
  if(!outward)return null;
  const {at}=housePositions(overlay,{...plot,entrances:[{facing:facings[plot.turns]}]});
  return {start:at(exterior.at),outward};
}
const intents = { travel: ['walk-to-council', 'return-to-records'], rest: ['attend-council', 'staff-municipal-records'] };

// One authored Snow original whose records and council rooms match the Desert clerk's course.
// Builder adcdef73, roadmap-4a/m1-blueprints.mjs blob 14ecb6fc, buildM1('civic-hall','snow','medium').
export const snowCivicHallSource = Object.freeze({
  canonicalId: 'r4:civic-hall:snow:medium:01',
  sourceVersion: 'e104fbaae7a122bb862c2a42a37701403c107106982b13a8616c7455cc1f6efc',
});
const isSnowCivicHall = (blueprint, plot) => blueprint.biome === 'snow' &&
  plot.canonicalId === snowCivicHallSource.canonicalId && plot.sourceVersion === snowCivicHallSource.sourceVersion;

export function inspectOriginalCivicHall(world, blueprint, plot) {
  if (blueprint.type !== 'civic-hall' || blueprint.id !== plot.canonicalId ||
      blueprint.biome !== 'desert' && !isSnowCivicHall(blueprint, plot) && (villageSource(plot)??townSource(plot))?.biome!==blueprint.biome) return null;
  const course = inspectOriginalGroundedInstitutionCourse(world, blueprint, plot, 'administration', 'meeting');
  if (!course) return null;
  const { materials, overlay } = originalInstitutionPlacement(blueprint, plot.sourceVersion);
  const { at } = housePositions(overlay, { ...plot, entrances: [{ facing: facings[plot.turns] }] });
  const byMaterial = new Map(materials.map(({ ref, numericId }) => [ref, numericId]));
  const fixtures = overlay.staticPlacements.filter(cell => byMaterial.has(cell.asset)).map(cell => ({
    at: at(cell.at), numericId: byMaterial.get(cell.asset), orientation: (resolveHearthCell(cell).orientation + plot.turns) % 4,
  }));
  if (!fixtures.length || !fixtures.every(expected => {
    const actual = world.manual14Layer?.get(expected.at);
    return actual?.numericId === expected.numericId && actual.orientation === expected.orientation;
  })) return null;
  const records = course.route[0].map(Math.floor), council = course.route.at(-1).map(Math.floor);
  if (![records, council].every(([x, y, z]) => world.get(x, y - 1, z) === BLOCK.STONE)) return null;
  if(villageSource(plot)||townSource(plot)){
    const lane=course.route.map(([x,feet,z])=>({x:x-.5,feet,z:z-.5}));
    if(!traverseRetainedDescent(world,lane).ok||!traverseRetainedDescent(world,lane.toReversed()).ok)return null;
  }
  return { ...course, records, council, fixtures };
}

const clerkBiomes = {
  desert: { registryGeneration: 'civ-desert-municipal-clerk',
    accepts: ({ canonicalId }) => canonicalId.split(':')[2] === 'desert' },
  village: { registryGeneration: 'civ-village-municipal-clerk', accepts:plot=>!!villageSource(plot) },
  town: { registryGeneration: 'civ-town-municipal-clerk', accepts:plot=>!!townSource(plot) },
  snow: { registryGeneration: 'civ-snow-municipal-clerk',
    accepts: ({ canonicalId, sourceVersion }) => canonicalId === snowCivicHallSource.canonicalId &&
      sourceVersion === snowCivicHallSource.sourceVersion },
};

/** Bind the original municipal clerk to the existing Adventure Journal and citizen owners. */
export const openPlacedDesertCivicHall = (ports, receipts, plots, catalog) =>
  openPlacedCivicHall(ports, receipts, plots, catalog, 'desert');

/** The same clerk and council record, bound only to the exact authored Snow civic hall. */
export const openPlacedSnowCivicHall = (ports, receipts, plots, catalog) =>
  openPlacedCivicHall(ports, receipts, plots, catalog, 'snow');

// Only the original authenticated small civic Village sources. The ordinary
// owner supplies verified placement/paving receipts and live road rows.
export function civicVillageStreet(world,scope,plot,blueprint,roads){
 if(!Array.isArray(roads)||roads.length>4096||!roads.length)return false;
 const [,rx,rz]=scope.site.split(':').slice(2).map(Number),inside=(x,z)=>settlementRegionContains(rx,rz,x,z);
 const threshold=civicVillageRoadThreshold(blueprint,plot);if(!threshold)return false;
 const {start,outward:[dxOut,dzOut]}=threshold,[sx,sy,sz]=start;
 const frontage=(x,z)=>inside(x,z)&&(x-sx)*dxOut+(z-sz)*dzOut>=0&&Math.abs(x-sx)+Math.abs(z-sz)<=10;
 if(!frontage(sx,sz))return false;
 const pavers=new Map();
 for(const row of roads){
  if(typeof row!=='string'||!/^[-]?\d+,[-]?\d+,[-]?\d+$/.test(row))return false;
  const [x,y,z]=row.split(',').map(Number);
  if(![x,y,z].every(Number.isSafeInteger)||!inside(x,z))return false;
  if(frontage(x,z)&&world.get(x,y,z)===VILLAGE_ROAD_PAVING_ID&&world.getPack2State?.(x,y,z)?.id===VILLAGE_ROAD_PAVING_ID)pavers.set(x+','+z,[x,y+1,z]);
 }
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]],key=p=>p.join(',');
 const queue=[[start]],seen=new Set([key(start)]);
 for(const path of queue){
  const [x,y,z]=path.at(-1),paver=pavers.get(x+','+z);
  if(paver&&paver[1]===y)for(const [dx,dz] of dirs){
   const neighbor=pavers.get((x+dx)+','+(z+dz));
   if(neighbor&&frontage(neighbor[0],neighbor[2])&&verifyPavedVillageConnections(world,[path.concat([neighbor])]).ok)return true;
  }
  if(path.length>=12)continue;
  for(const [dx,dz] of dirs)for(const h of [y,y+1,y-1]){
   const nx=x+dx,nz=z+dz,next=[nx,h,nz];
   if(seen.has(key(next))||!frontage(nx,nz))continue;
   if(!pavers.has(nx+','+nz)&&(collides(world,nx+.5,h,nz+.5)||!collides(world,nx+.5,h-.002,nz+.5)))continue;
   if(!verifyPavedVillageConnections(world,[[path.at(-1),next]]).ok)continue;
   seen.add(key(next));queue.push(path.concat([next]));
  }
 }
 return false;
}
export async function readVillageCivicCustody(world,receipts,roads,catalog,isCurrent){
 const {scope,placement,paving,placementSha256:placed,pavedStageSha256:paved}=receipts??{};
 if(!isCurrent()||scope?.generator!==generator||world?.seed!==scope.seed||world.base?.generationProfile?.generator!==generator||!['village','town'].includes(settlementClassForSite(scope.site))||! /^[a-f0-9]{64}$/.test(placed??'')||! /^[a-f0-9]{64}$/.test(paved??'')||placed===paved)return null;
 const ref=villagePlacementReceiptReference(scope,placed,'placement'),road=villagePlacementReceiptReference(scope,paved,'road');
 if(placement?.revision!==1||placement.claim!==scope.site||placement.request?.source!=='civ:placement'||placement.request.evidence!==ref||
    paving?.revision!==2||paving.claim!==scope.site+':road'||paving.request?.source!=='civ:road'||paving.request.expectedRevision!==1||paving.request.evidence!==road||paving.outcome!==road)return null;
 const classification=settlementClassForSite(scope.site),sourceFor=plot=>ordinaryCivicHallSource(plot,classification);
 const plots=readVillageCohortPlacements(ref,placement.outcome),matches=plots?.filter(sourceFor)??[];
 if(matches.length!==1)return null;
 const plot=matches[0],source=sourceFor(plot),entry=catalog?.get(plot.canonicalId);
 const [scopeSeed,rx,rz]=scope.site.split(':').slice(2).map(Number);
 if(scopeSeed!==scope.seed||!Array.isArray(plot.origin)||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2]))return null;
 if(!plots.every(p=>p.canonicalId.split(':')[2]===source.biome)||entry?.canonicalId!==source.canonicalId||entry.sourceVersion!==source.sourceVersion||entry.category!=='civic-hall'||entry.biome!==source.biome||entry.size!==source.canonicalId.split(':')[3]||!civicSizes[classification].includes(entry.size)||!entry.settlements?.includes(classification)||await digest(entry.placement)!==source.placementSha256||!isCurrent())return null;
 const blueprint=await catalog.loadBlueprint(plot.canonicalId,{settlement:classification,version:plot.sourceVersion});
 if(!blueprint||await digest(blueprint)!==source.sourceVersion||!isCurrent()||!civicVillageStreet(world,scope,plot,blueprint,roads))return null;
 return {plot,source,blueprint,roads:roads.slice(),classification};
}
export async function openPlacedVillageCivicHall(ports,receipts,{roads,catalog}){
 const custody=await readVillageCivicCustody(ports.getWorld(),receipts,roads,catalog,ports.isCurrent);
 if(!custody)return null;
 return openPlacedCivicHall(ports,receipts,[custody.plot],catalog,custody.classification,custody);
}
async function openPlacedCivicHall(ports, { scope, placement, placementSha256 }, plots, catalog, biome,custody) {
  const { registryGeneration, accepts } = clerkBiomes[biome];
  if (biome === 'snow' && settlementClassForSite(scope.site) !== 'city') return null;
  const plot = plots.find(plot => catalog?.get(plot.canonicalId)?.category === 'civic-hall' && accepts(plot));
  if (!plot || !ports.isCurrent()) return null;
  const { canonicalId, sourceVersion } = plot;
  const blueprint = custody?.blueprint??await catalog.loadBlueprint(canonicalId, { settlement: 'city', version: sourceVersion });
  if (!blueprint || !ports.isCurrent()) return null;
  const { getWorld, readPlayer, readSchoolPlayer = readPlayer, readCitizen } = ports;
  const world = getWorld();
  const current = () => getWorld() === world && ports.isCurrent();
  const course = inspectOriginalCivicHall(world, blueprint, plot);
  if (!course) return null;
  const { route } = course;
  const sourceRevision = createMobSourceRevision(world);
  const expected = JSON.stringify(course);
  let lastRevision = sourceRevision(), clear = true;
  function participates() {
    if (!current()) return false;
    const revision = sourceRevision();
    if (revision !== lastRevision) {
      clear = JSON.stringify(inspectOriginalCivicHall(world, blueprint, plot)) === expected && (!custody||civicVillageStreet(world,scope,plot,blueprint,custody.roads));
      lastRevision = revision;
    }
    return clear && lastRevision === sourceRevision();
  }
  const records = { id: settlementLandmarkId(scope.site, 'municipal-records'), label: 'Municipal Records', point: course.records };
  const council = { id: settlementLandmarkId(scope.site, 'council-hall'), label: 'Council Hall', point: course.council };
  const id = scope.site + ':civic-hall:clerk';
  const worldScope = { worldId: 'world:' + scope.seed, profileId: scope.generator };
  const indexedDB = mountainV8DatabaseFactory(ports.indexedDB);
  const citizen = await openWorkplaceCitizen({ ...ports, indexedDB, scope: worldScope,
    placement: { scope, digest: placementSha256 }, placementReceipt: placement, reference: placement.request.evidence,
    isCurrent: current, participates, scopeToSite: true, registryGeneration, workplace: id,
    displayName: 'Municipal Clerk', appearance: 'aw:root-archivist', biome:custody?.source.biome??biome,
    assignment: { id, occupation: 'clerk', home: route[0], station: route.at(-1), placement: placementSha256 },
    shifts: [route.slice(1), route.slice(0, -1).reverse()], intents,
  });
  if (!citizen) return null;
  function observe() {
    const status = readCitizen(id), actor = status?.actor;
    if (status?.registrationRevision !== citizen.registrationRevision || status.placementRevision !== citizen.placementRevision ||
        !actor?.grounded || !['idle', 'active'].includes(actor.state)) return null;
    const shift = intents.rest.indexOf(status.intent);
    if (shift < 0) return null;
    const endpoint = shift === 0 ? route.at(-1) : route[0];
    if (Math.hypot(...endpoint.map((value, axis) => value - actor.position[axis])) > .18) return null;
    const landmark = shift === 0 ? council : records;
    return observeGroundedService({ getWorld, readPlayer: readSchoolPlayer, isCurrent: participates,
      point: landmark.point, floor: BLOCK.STONE, source: { id: landmark.id, label: landmark.label } })?.read() ?? null;
  }
  const name = 'File the council record';
  const instruction = 'Visit the council hall, then return to the municipal clerk to file the record.';
  return { citizen, lesson: { observe, title: 'Council record', trackingHint: instruction,
    recordedMessage: 'Council record filed in the Adventure Journal',
    async connect(readVisit, available) {
      const { openOriginalSchoolStudy } = await import('../age-of-integration/original-school-study.mjs');
      return openOriginalSchoolStudy({ indexedDB, scope: worldScope, readVisit, isCurrent: () => current() && available(),
        lesson: { id: 'discovery:quest:council-record' + scope.site.slice('civ:surface-v1'.length).replaceAll(':', '-'),
          name, description: instruction, instruction, studySource: 'adventure:civic:register',
          classroom: records, studyRoom: council, placement: placementSha256 },
      });
    },
  } };
}
