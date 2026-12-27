// node check-caravan.mjs PATH_TO_RIMEBOUND_DIRECTORY
// Offline evidence check for one exact trial. This neither runs a game nor grants admission.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const folder = process.argv[2], eq = assert.deepEqual;
assert(folder,'Supply the Rimebound evidence directory');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = value => sha(JSON.stringify(value));
const digests = {};
function read(key, pin) {
  const bytes = readFileSync(join(folder,key+'.json'));
  digests[key] = sha(bytes);
  if(pin) eq(digests[key],pin,key+' differs from the recorded trial');
  return JSON.parse(bytes);
}
const id = 'r1:stable:snow:small:005';
const version = '5c635adecb096c991de41478f2f5a1bcd3319ea2cbf11659c7c5649998455745';
const b = read('original-source',version);
const n = read('native-report','0a790d40f2dac7b04b51c248f362d2d2fb0cc9dd989eee7a4a89f40cf789de32');
const pair = read('native-pair','04881117a5c7511bc83805a669a72ffbce7798eca0706b367399a864dd8dea6c');
const intrinsic = read('intrinsic-report','4cdf4deb99e138b733055b7dfd93283c60bee992cfd34c1897b4080f3c77084c');
const manifest = read('private-manifest','95ac75e6a0897ec82944ef28e6b66be706c24efa6bd1d04b4e3057b1034b94bd');
const plan = read('plan','14627fdcf4adc0d75a7320ffe4fa2d604d1f31e904f2a4d78707a4d1604056b9');
const {scope,plot} = plan, [row] = n.results, [source] = intrinsic.results, s = source.shelter;
const a = row.accepted, c = a.publicApproachCourse, w = c.winner;
const world = pos => pos.map((v,i)=>v+plot.origin[i]);
eq([b.id,hash(b),b.category,b.biome,b.title],[id,version,'stable','snow','Rimebound Twin-Arc Snow Corrals']);
assert(!b.jobs?.length && !b.workers?.length && !b.animals?.length && !source.fixtureOverrides.length);
eq([n.builderHead,n.builderTree],['adcdef7351e4c18a0129c50624cad4f7889e828b','37724a4ae58188243c8482dc97f36ba1cdc39b37']);
eq([intrinsic.builderHead,intrinsic.builderTree,intrinsic.results.length,n.results.length],[n.builderHead,n.builderTree,1,1]);
eq([n.saveUnchanged,n.productionQualified,n.pristineTownShelterProbe,n.site.classification,n.site.biome],[true,false,true,'town',b.biome]);
eq([n.seed,n.site.id,n.generator,n.site.center],[-1828312652,'civ:surface-v1:-1828312652:12:-15','mythwrought-world-ascension-v120',[9583,9,-11168]]);
eq(scope,{site:n.site.id,seed:n.seed,generator:n.generator});
eq(plot,{canonicalId:id,sourceVersion:version,origin:[9684,9,-11135],turns:0});
eq([row.canonicalId,row.sourceVersion,row.state,a.origin,a.turns],[id,version,'native-placement',plot.origin,0]);
eq([source.canonicalId,source.sourceVersion,source.state,source.turns,s.animal,s.liveCoverage],[id,version,'native-compatible',0,'cow',true]);
eq(source.nativeAccess,{walkableCellsChecked:b.walkable.length,doorPairsChecked:0});
eq(a.interiors,{shelter:'cow',exactColdShelter:true});
eq([c.scope,c.plot,c.classification,c.contractSha256,c.walkedStage],[scope,plot,'town',hash(source.placement),'placement']);
eq(c.contractSha256,'a3fc859f84cd573ca18ecdaae3f76a84d8932ca909b4bf92a5dc88657269581f');
const expected = [sha(pair.placement),sha(pair.paving)];
eq([c.placementSha256,c.companionPavingSha256],expected);
eq([a.stageSha256,a.pavedStageSha256],expected);

// Expand the version 8 base journals and independently reconstruct all six bank hashes.
function stage(record,format) {
  const envelope = JSON.parse(record), x = JSON.parse(envelope.raw);
  eq([envelope.version,x.format,x.seed,x.site,x.generator,x.plots],[8,format,scope.seed,scope.site,scope.generator,[plot]]);
  const ref = x.before.base[0];
  const expand = value => Array.isArray(value) ?
    ref.slice(0,value[0])+value[2]+ref.slice(ref.length-value[1]) : value;
  for(const bank of [x.before,x.staged]) {
    const [primary,header,backup] = bank.base, bytes = expand(primary);
    bank.base = [bytes,JSON.stringify({...header,raw:bytes}),backup===false ? ref : expand(backup)];
  }
  return x;
}
const built = stage(pair.placement,1), paved = stage(pair.paving,2);
eq(hash(built.staged),c.mountedImageSha256);
eq(built.staged,paved.before);
eq(JSON.parse(built.before.base[0]).edits,[]);
assert(!built.road);
eq(paved.road,[{at:[9716,7,-11138],prior:272,state:{id:71,rotation:1}}]);
eq(JSON.parse(paved.staged.pack2[0]).cells,[[9716,7,-11138,71,{id:71,rotation:1}]]);
const banks = Object.fromEntries(Object.entries(paved.staged).map(([k,v])=>[k,hash(v)]));
eq(Object.keys(banks).sort(),['base','manual14','pack2','pack3','pack5','profile']);
const edits = JSON.parse(paved.staged.base[0]).edits;
const base = new Map(edits.map(([x,y,z,block])=>[[x,y,z].join(),block]));
eq(base.size,edits.length);
const authored = new Map(b.placements.map(cell=>[cell.at.join(),cell]));
const roofs = new Map();
const byPosition = key => new Map(JSON.parse(paved.staged[key][0]).entries.map(e=>[e.at.join(),e]));
const mounted = byPosition('pack3'), manual = byPosition('manual14');
for(const cell of b.placements) {
  const {at,asset,role,orientation} = cell, [x,y,z] = at, key = world(at).join();
  if(asset==='live:stone' || asset==='live:wood') eq(base.get(key),asset==='live:stone'?3:4);
  else if(role==='roof') {
    eq([orientation,mounted.get(key)],['north',{at:world(at),asset,orientation:0}]);
    const under = authored.get([x,y-1,z].join());
    eq([under.role,under.asset,under.rimeboundActuallyDirectOriginalPack3Backing],['support','live:stone',true]);
    assert(!roofs.has([x,z].join()));
    roofs.set([x,z].join(),cell);
  } else {
    const fixture = manual.get(key);
    eq([asset,fixture.asset,fixture.orientation],['pack4:030',asset,['north','east','south','west'].indexOf(orientation)]);
  }
}
eq([roofs.size,mounted.size,manual.size],[2674,2674,45]);
function footing([x,y,z]) {
  const at = [x,y-1,z], floor = authored.get(at.join());
  eq([floor.role,floor.asset,floor.rimeboundTrueOriginalContiguousStoneYard,base.get(world(at).join())],['foundation','live:stone',true,3]);
  for(const h of [y,y+1]) {
    const key=world([x,h,z]).join();
    assert(!(base.get(key)??0) && !manual.has(key) && !mounted.has(key));
  }
}

// The two north apron cells are the original stone yard, one level above the approach.
eq([s.entrance,s.aisle],[[32,1,5],[32,1,10]]);
eq(w.entrance,{index:0,at:world(s.entrance),facing:'north'});
eq(a.mountedEntrances,[{at:world(s.entrance),facing:'north',road:true}]);
for(const z of [3,4]) footing([32,1,z]);
const course = [[32,0,0],[32.1,0,0],[32.1,0,1],[32.1,0,2],[32.1,1,3],[32.1,1,4],[32.1,1,5],[32,1,6]]
  .map(world).map(([x,feet,z])=>({x,feet,z}));
eq(w.course,course);
eq([w.roadStart,w.approachRoadEnd,w.offset],[course[0],course[0],.1]);
for(const [trip,frames] of [[w.forward,88],[w.reverse,106]]) eq(trip,{ok:true,frames,reached:course.length,reason:null});

// Derive the complete non-portal sets from the source rooms and the unique roof-wing tags.
const walk = new Set(b.walkable.map(p=>p.join())), covered = new Map();
const portals = new Map(b.portals.map(p=>[p.at.join(),p]));
const wings = [['west-feeding-refuge','west-tack-and-fir-gallery',152,57,[19,1,48]],
               ['east-dry-hoof-hall','east-snowshoe-ledger',144,60,[48,1,48]]];
eq(s.pens.map(p=>p.room),wings.map(w=>w[0]));
for(const [i,pen] of s.pens.entries()) {
  const [name,via,count,length,stance] = wings[i], room = b.rooms.find(o=>o.id===name);
  const cells = b.walkable.filter(p=>!portals.has(p.join()) && p.every((v,j)=>v>=room.min[j]&&v<room.max[j]) &&
    roofs.get([p[0],p[2]].join())?.rimeboundActualUniqueRoofWing===name);
  eq(cells.length,count);
  eq(pen.certified,cells.map(at=>{
    footing(at);
    const roof = roofs.get([at[0],at[2]].join()), key = world(at).join();
    assert(roof.at[1]>=at[1]+3 && !covered.has(key));
    covered.set(key,name);
    return {at,floor:3,roof:roof.at,roofAsset:roof.asset,roofYaw:0};
  }));
  const path = pen.reversibleWaypoints, chain = ['outside'];
  eq([pen.via,pen.stance,path.length,path[0],path.at(-1)],[via,stance,length,s.entrance,stance]);
  assert(path.some(p=>p.join()===s.aisle.join()));
  for(const [j,p] of path.entries()) {
    assert(walk.has(p.join()) && p[1]===1);
    footing(p);
    if(j) eq(p.reduce((sum,v,k)=>sum+Math.abs(v-path[j-1][k]),0),1);
    const door = portals.get(p.join());
    if(door) {
      eq([door.from,door.passable,door.opening],[chain.at(-1),true,'two-high-physical-opening']);
      chain.push(door.to);
    }
  }
  eq(chain,['outside','northern-rime-entry',via,name]);
  eq(covered.get(world(stance).join()),name);
}
eq(covered.size,296);
eq([plan.schema,plan.species,plan.fixturePosition,plan.stance],['mythwrought.regional-stable-controlled-animal-plan.v1','cow',world([19.5,1,50.5]),world([21.15,1,50.5])]);
assert(Math.hypot(...plan.stance.map((v,i)=>v-plan.fixturePosition[i]))<1.8);
const [cx,cy,cz] = plan.fixturePosition;
for(const dx of [-.47,.47]) for(const dz of [-.47,.47])
  eq(covered.get([Math.floor(cx+dx),cy,Math.floor(cz+dz)].join()),wings[0][0]);
for(const key of ['./assets/civilization/ordinary-desert-production/services/'+version+'.json.gz',
  './src/civilization/caravan-shelters.mjs','./src/civilization/village-connection.mjs','./src/civilization/icetrail-animal-shelter.mjs'])
  assert(/^[0-9a-f]{64}$/.test(manifest.assets[key]));

const r = read('actual-job-report','52b6f003bb82fe53e0677ebb996bed4a88d9f405cf7acef5236df21e9c8c1cd0');
eq(r.schema,'mythwrought.installed-regional-stable-controlled-receipt.v1');
for(const snapshot of [r.installedPair,r.saved,r.cold]) eq(snapshot,{verified:true,revisions:[1,2,2],pair:expected,faults:[],banks});
eq([r.scope,r.plot,r.expected,r.pairSha256,r.manifestSha256,r.animalPlanSha256],
   [scope,plot,expected,digests['native-pair'],digests['private-manifest'],digests.plan]);
assert(r.installed && !r.failure && !r.errors.length && r.offlinePageReasserted);
eq([r.settingsSave,r.originClosed],['World edits verified and saved','ECONNREFUSED']);
eq(r.animalOrigin,'stock-controlled-acceptance-fixture-not-natural');
const cow = r.animal.id, actor = r.warmRoster.engine.entities.find(e=>e.id===cow);
eq([actor.species,actor.position,actor.origin,actor.juvenile,r.animal.position],['cow',plan.fixturePosition,plan.fixturePosition,false,plan.fixturePosition]);
assert(actor.health>0 && r.warmRoster.tamed.some(([key,owner])=>key===cow&&owner==='player') && r.warmRoster.stayingTames.includes(cow));
for(const seen of [r.animalInPen,r.coldAnimal]) eq(seen,{position:plan.fixturePosition,insideAuthoredPen:true});
for(const status of [r.warmStatus,r.coldStatus]) assert(status.includes('Cow sheltered at '+b.title));
const {launches,origin} = r.browserCustody, [warm,cold] = launches;
eq(launches.map(v=>v.label),['warm','cold']);
assert(warm.startedMs<warm.closedMs && warm.closedMs<cold.startedMs && cold.startedMs<cold.closedMs);
assert(cold.responses.length && cold.responses.every(v=>v.url===origin+'/?alpha-preview' && v.status===200 && v.serviceWorker));
console.log(JSON.stringify({id,scope,cow,penCells:covered.size,backedRoofs:roofs.size,apronCells:2,
  routeLengths:s.pens.map(p=>p.reversibleWaypoints.length),frames:[w.forward.frames,w.reverse.frames],
  verifiedBanks:Object.keys(banks),digests},null,2));
