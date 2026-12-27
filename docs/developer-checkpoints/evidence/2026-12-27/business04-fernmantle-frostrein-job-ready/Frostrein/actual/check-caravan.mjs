// node check-caravan.mjs PATH_TO_ONE_STABLE_DIRECTORY
// Recheck the saved evidence offline. This does not run the game or confer admission.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const folder = process.argv[2];
assert(folder,'Supply a stable evidence directory');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = value => sha(JSON.stringify(value));
const digests = {};
function read(key) {
  const bytes = readFileSync(join(folder,key+'.json'));
  digests[key] = sha(bytes);
  return JSON.parse(bytes);
}
const b = read('original-source'), n = read('native-report'), pair = read('native-pair');
const intrinsic = read('intrinsic-report'), manifest = read('private-manifest'), plan = read('plan');
const eq = assert.deepEqual;
eq([b.category,n.results.length,n.site.classification,n.saveUnchanged,n.productionQualified],
  ['stable',1,'town',true,false]);
const {scope,plot} = plan, [row] = n.results;
const a = row.accepted, c = a.publicApproachCourse, w = c.winner;
const source = intrinsic.results.find(v=>v.canonicalId===b.id), s = source.shelter;
assert(n.saveUnchanged && n.productionQualified===false && n.results.length===1 && row.state==='native-placement');
eq(n.builderHead,'adcdef7351e4c18a0129c50624cad4f7889e828b');
eq(n.site.biome,b.biome);
eq(scope,{site:n.site.id,seed:n.seed,generator:'mythwrought-world-ascension-v120'});
eq(plot,{canonicalId:b.id,sourceVersion:hash(b),origin:a.origin,turns:0});
eq([row.canonicalId,row.sourceVersion,a.turns,n.generator],[b.id,hash(b),0,scope.generator]);
eq([c.scope,c.plot,c.classification,c.contractSha256],[scope,plot,n.site.classification,hash(source.placement)]);
eq([source.sourceVersion,source.state,s.animal,s.liveCoverage],[hash(b),'native-compatible','cow',true]);
eq(source.nativeAccess.walkableCellsChecked,b.walkable.length);
eq(source.nativeAccess.doorPairsChecked,b.placements.filter(cell=>cell.role==='door').length);
eq(a.interiors,{shelter:'cow',exactColdShelter:true});
const expected = [sha(pair.placement),sha(pair.paving)];
eq([c.placementSha256,c.companionPavingSha256],expected);
eq([a.stageSha256,a.pavedStageSha256],expected);
eq(w.course[0],w.roadStart);
eq(row.state,'native-placement');
const entrance = b.portals.find(p=>p.from==='outside');
eq(s.entrance,entrance.at);
const facing = s.entrance[0] < 4 ? 'west' : 'north';
eq(w.entrance.facing,facing);
eq(a.mountedEntrances,[{at:w.entrance.at,facing,road:true}]);
const world = pos => pos.map((v,i)=>v+plot.origin[i]);
eq(world(s.entrance),w.entrance.at);
for(const trip of [w.forward,w.reverse]) assert(trip.ok && trip.frames>0 && trip.reached===w.course.length && !trip.reason);

// Reconstruct both forms of the journal used by the stock placement owner.
// Version 13 shares unchanged save banks and derives terrain air beneath Pack 2 cobbles.
function stage(record,format) {
  const envelope = JSON.parse(record), raw = JSON.parse(envelope.raw);
  const x = envelope.version === 13 ? raw.packed : raw;
  eq([x.format,x.seed,x.site,x.generator,x.plots],[format,scope.seed,scope.site,scope.generator,[plot]]);
  const expand = (value,ref) => Array.isArray(value) ?
    ref.slice(0,value[0])+value[2]+ref.slice(ref.length-value[1]) : value;
  function journals(key) {
    const ref = x.before[key][0];
    for(const bank of [x.before,x.staged]) {
      const [primary,header,backup] = bank[key], bytes = expand(primary,ref);
      const journal=typeof header==='string'||header===null?header:JSON.stringify({...header,raw:bytes});
      bank[key] = [bytes,journal,backup===false ? ref : expand(backup,ref)];
    }
  }
  if(envelope.version===13) {
    eq([format,raw.encoding,raw.pack2Compacted,raw.constructionFence,raw.sharedBanks],
       [2,10,true,false,['profile','manual14','pack5','pack3']]);
    for(const key of raw.sharedBanks)x.staged[key]=x.before[key];
    journals('pack2');
    for(const slot of [0,2]) {
      const {seed,runs}=x.before.base[slot];
      eq(seed,scope.seed);
      const edits=[];
      for(const [a,b,c,id,count=1] of runs) {
        assert(Number.isSafeInteger(count)&&count>0&&edits.length+count<=1000000);
        for(let k=0;k<count;k++)edits.push([a,b,c+k,id]);
      }
      x.before.base[slot]=JSON.stringify({schema:1,seed,edits});
    }
    eq(x.staged.base[0],false);
    const base=JSON.parse(x.before.base[0]);
    for(const {at} of x.road)base.edits.push([...at,0]);
    base.edits.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
    x.staged.base[0]=JSON.stringify(base);
  } else eq(envelope.version,8);
  journals('base');
  return x;
}
const built = stage(pair.placement,1), paved = stage(pair.paving,2);
eq(hash(built.staged),c.mountedImageSha256);
eq(hash(built.staged),hash(paved.before));
assert(paved.road.length>0 && !built.road);
const banks = Object.fromEntries(Object.entries(paved.staged).map(([k,v])=>[k,hash(v)]));
eq(Object.keys(banks).sort(),['base','manual14','pack2','pack3','pack5','profile']);

// Compare every authored floor, roof, and pen to the base and Pack 3 save banks.
const base = new Map(JSON.parse(paved.staged.base[0]).edits.map(([x,y,z,id])=>[[x,y,z].join(),id]));
const authored = new Map(b.placements.map(v=>[v.at.join(),v]));
const blocks = {'live:stone':3,'live:wood':4};
const roofs = new Map(JSON.parse(paved.staged.pack3[0]).entries.map(e=>[e.at.join(),e]));
const walk = new Set(b.walkable.map(p=>p.join())), covered = new Set();
assert(walk.has(s.aisle.join()));
assert(s.pens.length && new Set(s.pens.map(p=>p.room)).size===s.pens.length);
for(const pen of s.pens) {
  const room = b.rooms.find(o=>o.id===(pen.wing??pen.room));
  const path = pen.reversibleWaypoints;
  eq(path[0],s.entrance);
  eq(path.at(-1),pen.stance);
  assert(path.some(v=>v.join()===s.aisle.join()));
  let from = 'outside', via;
  for(const [i,point] of path.entries()) {
    assert(walk.has(point.join()));
    if(i) assert(point.reduce((n,v,j)=>n+Math.abs(v-path[i-1][j]),0)===1 && point[1]===path[i-1][1]);
    const portal = b.portals.find(p=>p.at.join()===point.join());
    if(portal) {
      assert(portal.from===from && portal.passable);
      via = from;
      from = portal.to;
    }
  }
  eq([from,via],[pen.wing??pen.room,pen.via]);
  if(pen.wing) {
    eq(b.id,'r1:stable:temperate:large:005');
    eq(s.pens.length,8);
    const [x,y,z]=pen.gate;
    const rails=b.placements.filter(c=>c.originalEmptyStallRail===pen.room);
    eq(rails.map(c=>c.at),[-1,0,1].map(dx=>[x+dx,y,z-2]));
    for(const rail of rails) {
      eq(rail.asset,'live:wood');
      eq(base.get(world(rail.at).join()),4);
    }
    eq(path.at(-2),pen.gate);
    eq(pen.stance,[x,y,z-1]);
    eq(pen.certified.map(c=>c.at).map(p=>p.join()).sort(),[-1,0,1].map(dx=>[x+dx,y,z-1].join()).sort());
  } else eq(pen.certified.length,b.walkable.filter(p=>p.every((v,i)=>v>=room.min[i]&&v<room.max[i])).length);
  assert(pen.certified.some(cell=>cell.at.join()===pen.stance.join()));
  for(const cell of pen.certified) {
    assert(cell.at.every((v,i)=>v>=room.min[i]&&v<room.max[i]) && walk.has(cell.at.join()));
    const [x,y,z]=cell.at, floor=[x,y-1,z], roofKey=world(cell.roof).join();
    const top = authored.get(cell.roof.join());
    eq([authored.get(floor.join()).asset,cell.floor,base.get(world(floor).join())],['live:stone',3,3]);
    eq([top.role,top.asset,top.at[0],top.at[2]],['roof',cell.roofAsset,x,z]);
    assert(top.at[1]>y+1);
    if(cell.roofAsset in blocks) eq(base.get(roofKey),blocks[cell.roofAsset]);
    else {
      const roof=roofs.get(roofKey);
      eq([roof.asset,roof.orientation],[cell.roofAsset,cell.roofYaw]);
    }
    covered.add(world(cell.at).join());
  }
}
eq(covered.size,s.pens.reduce((n,p)=>n+p.certified.length,0));
assert(covered.has(plan.fixturePosition.map(Math.floor).join()));
assert(manifest.assets['./assets/civilization/ordinary-desert-production/services/'+hash(b)+'.json.gz']);
assert(manifest.assets['./src/civilization/caravan-shelters.mjs']);
const r = read('actual-job-report');
eq(r.schema,'mythwrought.installed-regional-stable-controlled-receipt.v1');
for(const snapshot of [r.installedPair,r.saved,r.cold]) eq(snapshot,{verified:true,revisions:[1,2,2],pair:expected,faults:[],banks});
eq([r.scope,r.plot,r.expected,r.pairSha256,r.manifestSha256,r.animalPlanSha256],
   [scope,plot,expected,digests['native-pair'],digests['private-manifest'],digests.plan]);
assert(r.installed && !r.failure && !r.errors.length && r.offlinePageReasserted);
eq([r.settingsSave,r.originClosed],['World edits verified and saved','ECONNREFUSED']);
eq(r.animalOrigin,'stock-controlled-acceptance-fixture-not-natural');
const id = r.animal.id, actor = r.warmRoster.engine.entities.find(e=>e.id===id);
eq([actor.species,actor.position,r.animal.position],['cow',plan.fixturePosition,plan.fixturePosition]);
assert(r.warmRoster.tamed.some(([key,owner])=>key===id&&owner==='player') && r.warmRoster.stayingTames.includes(id));
for(const seen of [r.animalInPen,r.coldAnimal]) eq(seen,{position:plan.fixturePosition,insideAuthoredPen:true});
for(const status of [r.warmStatus,r.coldStatus]) assert(status.includes('Cow sheltered at '+b.title));
const {launches,origin} = r.browserCustody, [warm,cold] = launches;
eq(launches.map(v=>v.label),['warm','cold']);
assert(warm.startedMs<warm.closedMs && warm.closedMs<cold.startedMs && cold.startedMs<cold.closedMs);
assert(cold.responses.length && cold.responses.every(v=>v.url===origin+'/?alpha-preview' && v.status===200 && v.serviceWorker));
console.log(JSON.stringify({id:b.id,scope,cow:id,penCells:covered.size,frames:[w.forward.frames,w.reverse.frames],
  verifiedBanks:Object.keys(banks),digests},null,2));
