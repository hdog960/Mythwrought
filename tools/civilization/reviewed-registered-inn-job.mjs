import {requiresReviewedInnSegmentedVisual,verifyReviewedInnSegmentedVisual} from './reviewed-inn-segmented-visual.mjs';
import {standingInnFixture} from './original-service-workday.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {originalRegionalInns} from '../../src/civilization/original-regional-inns.mjs';
import {readLodgingPolicy} from '../../src/civilization/lodging-policy.mjs';
import {guestBeds} from '../../src/civilization/village-lodging.mjs';
import {readLodgingBinding} from '../../src/age-of-integration/shared-lodging-plan.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {settlementBiomeAt,settlementClassAtRegion,settlementRegionContains} from '../../src/civilization/site-discovery.mjs';
import {saveFingerprint} from '../../src/persistence.mjs';
import {routePosition} from '../../src/civilization/workplace-citizen.mjs';
import {tradePlacementTransform} from '../../src/civilization/trade-materializer.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v));
export const registeredInnFor=({canonicalId,sourceVersion})=>originalRegionalInns.find(r=>r.canonicalId===canonicalId&&r.sourceVersion===sourceVersion);
/** Catalog admission still takes two installed sites with different seeds. */
export const verifyReviewedRegisteredInn=args=>verifyInnSites(args,2);
/** The same checks for one installed site: job readiness only. It approves no catalog entry. */
export const verifyReviewedRegisteredInnJob=args=>verifyInnSites(args,1);

// In-person reception has no counter. Bind the physical witness, three worker
// stops and the guest's actual walking records to this exact installed plot.
function verifyStandingVisit(report, role, plot, seed, nativePin) {
  assert.equal(report.installed, true);
  assert.equal(report.nativeSha256, nativePin);
  const at = tradePlacementTransform(role, plot);
  const lamp = report.warmOwners.desk, cell = at(role.fixture.at);
  const facing = (role.fixture.orientation + plot.turns) % 4;
  const outward = [[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]][facing];
  const backing = cell.map((value, axis) => value - outward[axis]);
  assert.deepEqual([lamp.at, lamp.asset, lamp.orientation, lamp.supports],
    [cell, role.fixture.asset, facing, [backing]], 'Different arrival lamp or support');
  const centre = local => at(local).map((v, axis) => axis === 1 ? v : v + .5);
  const near = ([x,y,z], [tx,ty,tz]) => Math.hypot(x-tx,z-tz) < .18 && Math.abs(y-ty) <= .025;
  assert.equal(report.shift?.length, 3);
  for (const [i, stop] of report.shift.entries()) {
    assert.equal(stop.intent, role.intents.rest[i%2]);
    assert(near(stop.position, centre(role.route.at(i%2 ? 0 : -1))));
    assert(Number.isFinite(stop.seconds) && stop.seconds >= 0 && (!i || stop.seconds > report.shift[i-1].seconds));
  }
  for (const [walk, target] of [[report.walkedIn, null], [report.walkedToDesk, centre(role.publicCell)],
      [report.walkedToOther, at(role.rooms[1].stance, 0)], [report.walkedToPaid, at(role.rooms[0].stance, 0)]]) {
    assert(Number.isSafeInteger(walk?.stops) && walk.stops > 0, 'Missing completed guest walk');
    const p = walk.reached;
    assert(p.seed === seed && p.onGround && p.creative === false && [p.x,p.feet,p.z].every(Number.isFinite));
    if (target) assert(near([p.x,p.feet,p.z], target), 'Guest stopped outside the named service or bedroom');
  }
}

async function verifyInnSites({entry,prefab,sites,readArtifact,expectedPayloadSha256=entry.sourceVersion},siteCount){
 const role=registeredInnFor(entry);assert(role&&typeof readArtifact==='function');assert.equal(entry.role,'innkeeper');assert(entry.classes.length===1&&['village','town'].includes(entry.classes[0]));const classification=entry.classes[0];assert.equal(prefab.evidence.authoredRole.artifactSha256,expectedPayloadSha256);assert(sites.length===siteCount&&new Set(sites.map(s=>s.scope.seed)).size===siteCount);
 const bytes=async p=>{assert.match(p??'',/^[a-f0-9]{64}$/);const b=await readArtifact(p);assert(b&&sha(b)===p);return Buffer.from(b);},json=async p=>JSON.parse(await bytes(p)),pins=[];
 const bp=await json(expectedPayloadSha256),basis=await json(prefab.evidence.structure.artifactSha256);
 assert.equal(bp.id,entry.canonicalId);assert.equal(bp.category,'inn');if(classification==='town')assert(bp.size==='large'&&bp.biome===entry.biome&&entry.canonicalId.startsWith('r1:inn:'));
 const beds=bp.placements.filter(p=>p.role==='furnishing'&&p.asset==='pack5:082');
 const physicalRooms=role.rooms.concat(role.nonGuestRooms ?? []);
 const expectedBeds=physicalRooms.flatMap(guestBeds);
 assert.equal(beds.length,expectedBeds.length);
 assert.equal(new Set(physicalRooms.map(room=>room.id)).size,physicalRooms.length);
 assert.equal(new Set(expectedBeds.map(b=>b.bed.join())).size,beds.length);
 for(const room of physicalRooms) for(const bed of guestBeds(room))
   assert(beds.some(b=>b.at.join()===bed.bed.join()&&b.room===room.id&&b.variant===bed.variant));
 if(role.fixture.asset==='pack4:064'){
   assert.equal(hash(bp),role.sourceVersion);
   assert.deepEqual(standingInnFixture(bp),role.fixture,'Standing reception requires the original independently mounted lamp');
 }else assert(bp.placements.some(p=>p.at.join()===role.fixture.at.join()&&p.asset===role.fixture.asset&&p.role==='furnishing'));
 assert(basis.siteArtifacts?.length===siteCount);
 for(const {scope:s,evidence:e}of sites){
  const a=basis.siteArtifacts.find(x=>x.site===s.site);assert(a);const pairPin=e.bearing.artifactSha256,reportPin=e.gameplay.artifactSha256,manifestPin=s.runtimeDependenciesSha256;assert.equal(e.road.artifactSha256,pairPin);assert.equal(e.settingsSave.artifactSha256,reportPin);assert.equal(e.offlineRecovery.artifactSha256,a.cold??reportPin);
  const [pair,r,manifest,n,booked,ledger,dayBytes]=await Promise.all([json(pairPin),json(reportPin),json(manifestPin),json(a.native),json(a.booked),json(a.ledger),bytes(a.workday)]);
  const identity={site:s.site,seed:s.seed,generator:s.generator};assert.deepEqual([pair.scope,r.scope],[identity,identity]);assert.deepEqual([s.classification,s.turns,s.placementAuthority,s.servicePath],[classification,role.turns,'ordinary','ordinary']);assert.equal(s.biome,entry.biome);if(role.settlement)assert.equal(classification,role.settlement);if(classification==='village'&&!Array.isArray(n.results)){assert.equal(n.proposal.scope.site,s.site);assert(n.ok&&n.authority==='detached-only'&&!n.admitted&&n.pairSha256===pairPin);assert.equal(n.source.placementContractSha256,hash(entry.placement));}else{assert(n.saveUnchanged===true&&n.productionQualified===false&&n.site.id===s.site&&n.site.classification===classification&&n.site.biome===entry.biome&&n.seed===s.seed&&n.generator===s.generator);const nr=n.results.find(x=>x.canonicalId===entry.canonicalId&&x.sourceVersion===entry.sourceVersion);assert(nr?.state==='native-placement'&&nr.accepted.publicApproachCourse.winner.forward.ok&&nr.accepted.publicApproachCourse.winner.reverse.ok);const course=nr.accepted.publicApproachCourse;assert.deepEqual(course.scope,identity);assert.equal(course.contractSha256,hash(entry.placement));assert.equal(course.placementSha256,sha(pair.placement));assert.equal(course.companionPavingSha256,sha(pair.paving));assert.deepEqual(course.plot,r.plot);}const [seed,rx,rz]=s.site.split(':').slice(2).map(Number);assert(seed===s.seed&&settlementClassAtRegion(seed,rx,rz)===classification&&settlementRegionContains(rx,rz,s.origin[0],s.origin[2])&&settlementBiomeAt(s.origin[0],s.origin[2],seed)===entry.biome);
  const plot={canonicalId:role.canonicalId,sourceVersion:role.sourceVersion,origin:s.origin,turns:role.turns},p=openVillagePlacementStage(pair.placement,identity).stage,q=openVillagePlacementStage(pair.paving,identity).stage;
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,identity));assert.deepEqual([p.plots,q.plots,r.plot],[[plot],[plot],plot]);assert.deepEqual([sha(pair.placement),sha(pair.paving),hash(p.before),r.pairSha256,r.manifestSha256],[s.placementSha256,s.pavingSha256,s.baselineSha256,pairPin,manifestPin]);assert.deepEqual(r.role,role);assert(r.candidateOnly&&!r.admitted&&r.errors.length===0&&r.saved==='World edits verified and saved'&&r.wrongRoomRefused&&r.repeatRefused);
  if (role.fixture.asset === 'pack4:064') verifyStandingVisit(r, role, plot, s.seed, a.native);
  assert.deepEqual(r.warmOwners.receipt,{placementSha256:s.placementSha256,pavedStageSha256:s.pavingSha256,plots:[plot]});assert.deepEqual(r.warmOwners.road,q.road.map(()=>71));const normalize=raw=>{const v=JSON.parse(raw);return{...v,edits:[...v.edits].sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3])}};assert.deepEqual(r.warmOwners.banks,{base:hash(normalize(q.staged.base[0])),...Object.fromEntries(Object.entries(q.staged).filter(([k])=>k!=='base').map(([k,v])=>[k,hash(v)]))});
  assert.equal(r.native.rooms.rooms.length,role.rooms.length);assert.equal(r.native.workers.length,1);assert.deepEqual(r.native.workers[0].contract,role);assert.equal(r.warmOwners.desk.numericId,role.fixture.numericId);
  const move=tradePlacementTransform(role,plot);
  assert.equal(r.warmOwners.beds.length,expectedBeds.length);
  for(const [i,room]of expectedBeds.entries()){const bed=r.warmOwners.beds[i];assert.deepEqual([bed.symbolicId,bed.variant,bed.anchor],['pack5:082',room.variant,move(room.bed)]);}
  const [paid] = role.rooms;
  if (paid.extraBeds?.length || role.nonGuestRooms?.length) {
    const reached = (walk, stance) => {
      const target = move(stance, 0), p = walk?.reached;
      assert(Number.isSafeInteger(walk?.stops) && walk.stops > 0 && p?.onGround && p.creative === false && p.seed === s.seed);
      assert(Math.hypot(p.x-target[0],p.z-target[2]) < .18 && Math.abs(p.feet-target[1]) <= .025);
    };
    if (role.nonGuestRooms?.length) {
      assert.deepEqual(r.offers, role.rooms.map(room => room.id));
      assert.deepEqual(r.native.rooms.rooms.map(room => room.id), r.offers);
      assert.deepEqual(r.native.rooms.nonGuestRooms?.map(room => room.id), role.nonGuestRooms.map(room => room.id));
      reached(r.walkedToOther, role.rooms[1].stance);
      reached(r.walkedToPaid, paid.stance);
      for (const [check, available, pin] of [[r.nonGuestBefore, true, a.booked], [r.nonGuestCold, false, a.ledger]]) {
        assert.equal(check?.visits?.length, role.nonGuestRooms.length);
        for (const [index, room] of role.nonGuestRooms.entries()) {
          const visit = check.visits[index];
          assert.deepEqual([visit.room, visit.bed, visit.offered, visit.ledgerSha256], [room.id, move(room.bed), false, pin]);
          reached(visit.arrived, room.stance);
        }
        reached(check.returned, paid.stance);
        assert.equal(check.paidAvailable, available);
      }
    }
    if (paid.extraBeds?.length) for (const [visits, available] of [[r.beforeRest, true], [r.afterRest, false]]) {
      assert.equal(visits?.length, paid.extraBeds.length);
      for (const [i, bed] of paid.extraBeds.entries()) {
        const visit = visits[i];
        assert.deepEqual(visit.bed, move(bed.bed));
        assert.equal(visit.available, available);
        reached(visit.arrived, bed.stance);
        reached(visit.returned, paid.stance);
      }
    }
  }
  const id=s.site+':'+role.key+':innkeeper',station=move(role.route.at(-1)).map((v,i)=>i===1?v:v+.5),publicAt=move(role.publicCell).map((v,i)=>i===1?v:v+.5),w=r.innkeeper;assert(w.id===id&&w.registrationRevision===1&&w.placementRevision===1&&w.actor.grounded&&w.intent===role.intents.rest[role.publicShift]&&Math.hypot(w.actor.position[0]-station[0],w.actor.position[2]-station[2])<.18&&Math.abs(w.actor.position[1]-station[1])<=.025);assert(r.publicStance.onGround&&!r.publicStance.creative&&Math.hypot(r.publicStance.x-publicAt[0],r.publicStance.z-publicAt[2])<.18);
  const b=JSON.parse(booked.state),l=JSON.parse(ledger.state),policy=readLodgingPolicy(plot);assert(policy&&policy.tariff===120);assert.equal(b.merchantOffer,undefined);assert.equal(l.merchantOffer,undefined);assert.equal(b.lodgingWallet,880);assert.equal(l.lodgingWallet,880);assert.deepEqual(l.lodging,{funds:120,stay:null});assert.equal(b.lodging.funds,120);assert(b.lodging.stay&&b.lodging.stay.binding.canonicalId===entry.canonicalId&&b.lodging.stay.binding.sourceVersion===entry.sourceVersion&&b.lodging.stay.binding.room===role.rooms[0].id);
  const parts=JSON.parse(ledger.scope),ls={worldId:parts[0],profileId:parts[1],generation:parts[2]};assert.equal(ls.worldId,'world:'+s.seed+':'+s.site);assert.equal(ls.profileId,s.generator);assert.equal(ls.generation,'combined-civ-placement-v1');assert(readLodgingBinding(booked.receipts,s.site,ls,b.lodging.stay.binding));assert.equal(ledger.revision,booked.revision+1);assert.deepEqual(ledger.receipts.slice(0,-1),booked.receipts);assert.deepEqual(ledger.receipts.filter(x=>x.request.source.startsWith('civ:lodging:')).map(x=>x.request.source),['civ:lodging:check-in','civ:lodging:rest']);assert.equal(JSON.parse(booked.receipts.at(-1).outcome).units,120);
  const env=JSON.parse(dayBytes),day=JSON.parse(env.payload),route=role.route.map(p=>move(p).map((v,i)=>i===1?v:v+.5));assert.equal(env.checksum,saveFingerprint(env.payload));assert.deepEqual([day.id,day.placement],[id,s.placementSha256]);assert(routePosition(day.movement,route[0],[route.slice(1),route.slice(0,-1).reverse()]));
  let cold=r.cold;if(a.cold){const c=await json(a.cold);assert(c.verified&&c.repeatRefused&&c.errors.length===0&&c.priorReportSha256===reportPin&&c.pairSha256===pairPin&&c.manifestSha256===manifestPin);assert.deepEqual(c.scope,identity);cold=c.cold; }else assert(r.verified&&r.jobReady);
  assert(cold.originState==='ECONNREFUSED'&&cold.sameWorker&&cold.exactOwners&&cold.offline&&cold.glError===0&&!cold.contextLost);assert.equal(cold.ledgerSha256,a.ledger);assert.equal(cold.workdaySha256,a.workday);
  const rolePath='./src/civilization/original-regional-inns.mjs';assert.match(manifest.assets[rolePath],/^[a-f0-9]{64}$/);for(const v of ['exterior','interior'])await bytes(r[v]);pins.push(reportPin,pairPin,manifestPin,a.native,a.booked,a.ledger,a.workday,r.exterior,r.interior);if(a.cold)pins.push(a.cold);
 }
 if(siteCount===2&&requiresReviewedInnSegmentedVisual(entry))pins.push(...await verifyReviewedInnSegmentedVisual({entry,blueprint:bp,sites,basis,readArtifact}));
 return pins;
}
