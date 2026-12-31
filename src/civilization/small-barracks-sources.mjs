// Only these exact Alpha originals receive the structural assembly below.
// The catalog verifies each source SHA-256 before loading. The stock fingerprint
// is an additional in-memory drift check for the synchronous materializer.
import {saveFingerprint} from '../persistence.mjs';
import {VILLAGE_ROAD_PAVING_ID} from './village-road.mjs';
const smallBarracks = [
  {canonicalId:'r3:barracks:enchanted-forest:medium:2', sourceVersion:'8e8aa0a86c4fb8804d97d6cf2850f614279c9ee37dd433f21ca13574a074a790',
    fingerprint:'005cb3f7', solidDeck:'builtin:wood', finish:'pack5:079', roles:{"equipment-store":6}},
  {canonicalId:'r3:barracks:mountain:medium:2', sourceVersion:'007e7eaf8fbe51361b40b63cb6c6dc9cd71da30441fa78f5a3122a03cdc766f7',
    fingerprint:'a328d2a4', finish:'pack5:079', roles:{"equipment-store":6}},
  {canonicalId:'r3:barracks:enchanted-forest:medium:1', sourceVersion:'d91bf9f271baeb37dbbeaf180b3eb59b02f025a0188cc1076e294e7b17665b03',
    fingerprint:'a02fbe3d', finish:'pack5:079', roles:{"equipment-store":6}},
  {canonicalId:'r3:barracks:enchanted-forest:medium:1', sourceVersion:'2b1fc6919b885432e276ec59c168dedafefa43ff8316176c46da7f97cb7c051f',
    fingerprint:'4d1ecfc5', finish:'pack5:079', roles:{"equipment-store":6}},
  {canonicalId:'r3:barracks:temperate:medium:1', sourceVersion:'98a32244cb6690149868edd484da0f841afa142a488b763d8eef50605c82a93b',
    fingerprint:'b084afbb', finish:'pack5:079', roles:{"equipment-store":6}},
  {canonicalId:'r3:barracks:desert:small:1', sourceVersion:'9a76bb72030012fba63166d1f085cec3c69510596168e912c263830924721da1',
    fingerprint:'2f23c766', finish:'pack5:080', roles:{"equipment-store": 4, "wall": 870, "room-bulkhead": 708}},
  {canonicalId:'r3:barracks:desert:small:2', sourceVersion:'d515a3b8ec4b493cfca6a988516b2877a8de1ed319fae6c73f26b7854ccc6e68',
    fingerprint:'220675e9', finish:'pack5:080', roles:{"equipment-store": 4, "wall": 1138, "room-bulkhead": 968}},
  {canonicalId:'r3:barracks:enchanted-forest:small:1', sourceVersion:'578b5d77675fd09d3c2b492a11913599854697d0e6678429b19fce07be185ce4',
    fingerprint:'279d8668', finish:'pack5:079', roles:{"equipment-store": 4}},
  {canonicalId:'r3:barracks:enchanted-forest:small:2', sourceVersion:'38ada84875abc66e3df08ef5b679f64c19cc8084c120ad471e760640e04cd961',
    fingerprint:'0372bd65', solidDeck:'builtin:wood', finish:'pack5:079', roles:{"equipment-store": 4}},
  {canonicalId:'r3:barracks:mountain:small:1', sourceVersion:'5a9340fae9821a527d83211a0249c3839d750d79a3b6b8aed555912817e57759',
    fingerprint:'6f323926', finish:'pack5:080', roles:{"equipment-store": 4}},
  {canonicalId:'r3:barracks:mountain:small:2', sourceVersion:'a974fbfa9e6a038e4fd4e7d8a03ef28699f24f90e3ea66d41192309d99142dda',
    fingerprint:'69503d83', finish:'pack5:080', roles:{"equipment-store": 4}},
  {canonicalId:'r3:barracks:temperate:small:2', sourceVersion:'7ebcb54efc3fdfadb5aae886d103b7309f37462c358920ea9609b7bbcc65f9fe',
    fingerprint:'5c1e595d', finish:'pack5:079', roles:{"equipment-store": 4}},
  {canonicalId:'r3:barracks:desert:medium:1', sourceVersion:'4daeb001d32edc89e94e785525efb87956ec4b69e17181a3a2cfeaf990550301',
    fingerprint:'00c66df2', finish:'pack5:079', roles:{"equipment-store":6}},
  {canonicalId:'r3:barracks:snow:medium:1', sourceVersion:'81c02fe97bbaea745de56e05a986a2c26efbb45688369c60a7761dbb9ac22e5d',
    fingerprint:'e25f9980', finish:'pack5:079', roles:{"equipment-store":6}},
  {canonicalId:'r3:barracks:snow:medium:2', sourceVersion:'863e6508169461265128d3b9979a0c1c5dcf6c83d3e2c20ae23a07b8d8fc68fb',
    fingerprint:'11bf6ab6', finish:'pack5:079', roles:{"equipment-store":6}},
  {canonicalId:'r3:barracks:temperate:medium:2', sourceVersion:'afc3cfd1b6b48832f70e7672d09db71c916995d4ff07bb58ce469d42abd7afb6',
    fingerprint:'eaf93202', finish:'pack5:079', roles:{"equipment-store":6}},
];

export const smallBarracksIds = Object.freeze([...new Set(smallBarracks.map(s=>s.canonicalId))]);
export function smallBarracksSource(id, version, biome) {
  return smallBarracks.some(s=>s.canonicalId===id && s.sourceVersion===version && id.split(':')[2]===biome);
}

export function hasBarracksPaving(world, roads) {
  return Array.isArray(roads) && roads.length>0 && roads.every(key=>{
    if(typeof key!=='string'||!/^-?\d+,-?\d+,-?\d+$/.test(key))return false;
    const cell=key.split(',').map(Number);
    return cell.every(Number.isSafeInteger)&&world?.get?.(...cell)===VILLAGE_ROAD_PAVING_ID;
  });
}

// Geometry only. No new ordinary site, job or placement entitlement.
const privateSporebranch={canonicalId:'r3:barracks:enchanted-forest:small:2', sourceVersion:'2f688bdeb66f263b1e3749668a8ec3ca0f582038cfaaa7c9c4165e48f58a40d1',
    fingerprint:'b22e6134', solidDeck:'builtin:wood', finish:'pack5:079', roles:{"equipment-store": 4}};
export function smallBarracksSurfaces(blueprint, sourceVersion) {
  const local=blueprint?.id===privateSporebranch.canonicalId&&blueprint.biome==='enchanted-forest'&&blueprint.size==='small'&&sourceVersion===privateSporebranch.sourceVersion;
  if(blueprint?.type!=='barracks' || !local && !smallBarracksSource(blueprint.id,sourceVersion,blueprint.biome))return null;
  const source=local?privateSporebranch:smallBarracks.find(s=>s.canonicalId===blueprint.id&&s.sourceVersion===sourceVersion);
  const bindings=new Map(), counts={};
  for (const {role,cells} of blueprint.modules) for (const [x,y,z,asset,...extra] of cells) {
    if (!asset.startsWith('pack5:')) continue;
    const key=[x,y,z].join();
    if(asset!==source.finish || extra.length || !Object.hasOwn(source.roles,role) || bindings.has(key))
      throw Error('Foreign barracks surface');
    counts[role]=(counts[role]??0)+1;
    const [orientation,variant] = asset==='pack5:079' ? ['east','chalk-lime-oak-backed'] :
      ['north','hearth-running-bond'];
    bindings.set(key,{asset,role,orientation,variant});
  }
  if(Object.entries(source.roles).some(([role,n])=>counts[role]!==n))throw Error('Changed barracks surface count');
  if (saveFingerprint(JSON.stringify(blueprint)) !== source.fingerprint)
    throw Error('Barracks source changed after verification');
  // A wall must bear on the full paired variant of the original slab. Keep the
  // door, muster course and every other circulation cell on their half slab.
  const loaded = new Set();
  for(const {role,cells} of blueprint.modules) {
    if(!['wall','room-bulkhead','equipment-store','regional-eave-pier'].includes(role))continue;
    for(const [x,y,z] of cells)if(y===2)loaded.add([x,1,z].join());
  }
  for(const [x,y,z,asset,...extra] of blueprint.modules.find(m=>m.role==='floor').cells){
    const key=[x,y,z].join();
    if(asset==='pack1:007'&&loaded.has(key)){
      if(extra.length || bindings.has(key))throw Error('Unexpected occupied barracks floor');
      bindings.set(key,{asset,role:'floor',orientation:'north',variant:'paired-stone-slab'});
    }
  }
  bindStructuralSeats(blueprint.modules, bindings, source.solidDeck);
  // Existing lintels and adjacent rails retain their original stock shapes around three new service recesses.
  if(source.sourceVersion==='2f688bdeb66f263b1e3749668a8ec3ca0f582038cfaaa7c9c4165e48f58a40d1'){
    for(const [x,z] of [[2,16],[3,1],[30,34]])for(const y of [4,5]){
      const k=[x,y,z].join();
      if(bindings.has(k))throw Error('Unexpected Sporebranch lintel');
      bindings.set(k,{asset:'builtin:wood',originalAsset:'pack2:015',role:'room-bulkhead',orientation:'north'});
    }
    for(const [x,z] of [[3,16],[31,34]])for(const y of [3,4,5]){
      const k=[x,y,z].join(),r=bindings.get(k);
      if(r?.asset!=='builtin:wood'||r.role!=='room-bulkhead'||r.originalAsset!=='pack2:015')throw Error('Unexpected Sporebranch rail');
      bindings.delete(k);
    }
  }
  return bindings;
}

// A thin shingle or slate course can be the top skin, never a one-block
// load-bearing course. At a covered coordinate use the stock solid timber
// seat from the reviewed small barracks. Keep every exposed tile in situ.
// This is a recipe for new placements only. Never rewrite an existing bank.
// Sporebranch's dense canopy uses the native solid wood block for its deck and supporting piers.
// Neighboring full cubes can cull hidden faces within the stock upper mesh cap.
function bindStructuralSeats(modules, bindings, solidDeck = 'pack2:013') {
  const columns = new Map();
  const beamAt = new Set();
  const key = (x, z) => x + ',' + z;
  const isWall = role => role === 'wall' || role === 'room-bulkhead';
  for (const {role, cells} of modules) for (const [x, y, z, asset] of cells) {
    const column = key(x, z);
    columns.set(column, Math.max(y, columns.get(column) ?? -1));
    if (isWall(role) && asset === 'pack2:015') beamAt.add([x,y,z].join());
  }

  // The original ironbound beams run east-west. Stack full-height timber
  // at the end of each run, either jamb and every fourth column. The other
  // beams retain their shoulders and bear laterally on the same solid piers.
  const timberPiers = new Set();
  for (const at of beamAt) {
    const [x,y,z] = at.split(',').map(Number);
    if (x % 4 === 0 || !beamAt.has([x-1,y,z].join()) || !beamAt.has([x+1,y,z].join()))
      timberPiers.add(key(x,z));
  }
  for (const {role, cells} of modules) for (const [x, y, z, authored] of cells) {
    const column = key(x, z);
    let asset;
    if ((role === 'roof' || role === 'source-bearing-roof-mass') &&
        (authored === 'pack3:023' || authored === 'pack3:025') && y < columns.get(column)) {
      asset = solidDeck;
    } else if (authored === 'pack2:015') {
      if (role === 'regional-eave-pier' || role === 'roof-watch-spur') asset = 'pack2:022';
      else if (isWall(role)) {
        // Sporebranch carries the whole deck on continuous headers and sills.
        // Keep clear spans as the original ironbound rails between the piers.
        const bearingCourse = solidDeck === 'builtin:wood' && (y === 2 || y === 6);
        if (timberPiers.has(column) || bearingCourse) asset = solidDeck;
      }
    }
    if (asset) bindings.set([x,y,z].join(), {asset, originalAsset:authored, role, orientation:'north'});
  }
}
