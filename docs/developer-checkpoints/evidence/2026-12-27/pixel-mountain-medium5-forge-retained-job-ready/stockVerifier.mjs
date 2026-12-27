// One installed site's job evidence for a registered small forge, recomputed from its saved files. Job readiness only: it approves no catalog entry.
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {deliveryStockForPolicy,mountainBlacksmithStockPolicy} from '../../src/age-of-discovery/commerce-settlement.mjs';
import {smallForgeCandidates} from '../../src/civilization/original-blacksmith-workplace.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage,villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';
import {originalModuleStaticPlacements} from '../../src/civilization/settlement-materializer.mjs';
import {saveFingerprint} from '../../src/persistence.mjs';import {physicalRegionAt} from '../../src/world-height.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {checkRetainedUnpaidForgeCustody} from '../../forge-retained-unpaid-custody-verifier.mjs';
const sha=v=>createHash('sha256').update(typeof v==='string'||Buffer.isBuffer(v)?v:JSON.stringify(v)).digest('hex');
const receiver=['original-blacksmith-workplace','original-blacksmith-hearth','ordinary-desert-village','settlement-materializer'];
/** ARTIFACTS holds the pins of pair, native, manifest, witness, report, ledger, workday, coldAudit, front, anvil and coldAnvil; READ_ARTIFACT returns the bytes of a pin. */
export async function verifyRegisteredSmallForgeUnpaidResumeJob({canonicalId,sourceVersion,artifacts:a,readArtifact,priorReport,retainedManifest,resumedLedger,resumedWorkday}){
  const wanted=smallForgeCandidates.find(c=>c.canonicalId===canonicalId&&c.sourceVersion===sourceVersion),policy=familyForgeStockPolicy(canonicalId)??mountainBlacksmithStockPolicy(canonicalId);assert.ok(wanted&&policy,'Not a registered forge');
  const read=async pin=>{assert.match(pin??'',/^[a-f0-9]{64}$/);const bytes=Buffer.from(await readArtifact(pin));assert.equal(sha(bytes),pin,'Wrong forge evidence');return bytes;},open=async pin=>JSON.parse(await read(pin));
  const source=await open(sourceVersion),supply=deliveryStockForPolicy(policy),recipe=supply.crafting;assert.deepEqual([source.id,source.biome,source.type],[wanted.producerId??canonicalId,wanted.biome,'blacksmith']);assert.deepEqual([supply.canonicalId,supply.capacity,supply.foundingLots],[canonicalId,8,4]);
  // The signed placement, its road and the native report describe one site.
  const {placement,paving}=await open(a.pair),scope=villagePlacementStageScope(placement),pins=[sha(placement),sha(paving)];assert.ok(consecutiveVillageRoadStages(placement,paving,scope));const {stage}=openVillagePlacementStage(paving,scope),[plot]=stage.plots;
  assert.deepEqual([stage.plots.length,plot.canonicalId,plot.sourceVersion,plot.turns],[1,canonicalId,sourceVersion,0]);
  const native=await open(a.native),row=native.results.find(r=>r.canonicalId===canonicalId),{accepted}=row,{winner}=accepted.publicApproachCourse;
  assert.deepEqual([native.saveUnchanged,native.site.id,native.site.classification,native.site.biome,native.seed,native.generator,row.sourceVersion,row.state],[true,scope.site,wanted.classification,wanted.biome,scope.seed,scope.generator,sourceVersion,'native-placement']);
  assert.deepEqual([accepted.origin,accepted.turns,accepted.stageSha256,accepted.pavedStageSha256,accepted.publicApproachCourse.contractSha256],[plot.origin,0,...pins,wanted.placementContractSha256]);assert.ok(winner.forward.ok&&winner.reverse.ok);verifyExactForgeInteriors(source,accepted.interiors);
  // The installed run of exactly that pair in the sealed private build.
  const manifest=await open(a.manifest),witness=await open(a.witness),r=await open(a.report),{route,publicCell}=witness.route;for(const name of receiver)assert.match(manifest.assets['./src/civilization/'+name+'.mjs']??'',/^[a-f0-9]{64}$/);
  assert.deepEqual([witness.scope,witness.plot,r.scope,r.plot,r.expected,r.pairSha256,r.nativeSha256,r.manifestSha256],[scope,plot,scope,plot,pins,a.pair,a.native,a.manifest]);
  assert.deepEqual([r.candidateOnly,r.admitted,r.installed,r.verified,r.errors,r.settingsSave,r.originClosed],[true,false,true,true,[],'World edits verified and saved','ECONNREFUSED']);
  // A real smith at the authored anvil, with a customer who walked there from the road.
  const id=scope.site+':blacksmith',station=route.at(-1),smith=w=>assert.ok(w.id===id&&w.actor.grounded&&w.intent==='work-at-anvil'&&Math.hypot(w.actor.position[0]-station[0],w.actor.position[2]-station[2])<=.18),customer=p=>assert.ok(p.onGround&&!p.creative&&p.seed===scope.seed&&[p.x,p.z].map(Math.floor).join()===[publicCell[0],publicCell[2]].join());
  assert.ok(r.walkedIn>=winner.course.length);smith(r.warm.serving.w);customer(r.warm.serving.p);assert.ok(r.warm.serving.w.completedCycles>=1);smith(r.cold.restored);customer(r.cold.customer);assert.ok(r.cold.restored.restored===true);
  assert.ok(r.nextShift.off.available===false&&r.nextShift.off.w.id===id&&r.nextShift.off.w.completedCycles>r.nextShift.prior);
  // The saved ledger and workday, recomputed: one shard forges two flakes for each finished shift, and nothing else stocks the shelf.
  const ledger=await read(a.ledger),workday=await read(a.workday),doc=JSON.parse(ledger),state=JSON.parse(doc.state),of=name=>doc.receipts.filter(x=>x.request.source===name).map(x=>JSON.parse(x.outcome)),paid=of('civ:commerce:action'),forged=of('civ:commerce:restock'),{terms}=state.merchantOffer;
  assert.deepEqual([terms.merchantId,terms.itemId,terms.stock,terms.stockCapacity,terms.stockPolicyRevision,terms.placementVersion,terms.currencyRef],[canonicalId,supply.itemId,0,8,policy,sourceVersion,'adventure:coin']);
  assert.deepEqual(paid.map(x=>[x.side,x.merchantId,x.itemId,x.quantity,x.totalUnits]),[['buy',canonicalId,supply.itemId,1,120],['sell',canonicalId,supply.itemId,1,80]]);assert.deepEqual([r.trades.map(t=>t.actual),r.firstPaid.receipts],[paid,paid]);
  assert.ok(forged.length>=2&&forged.length<=supply.foundingLots&&forged.every((x,i)=>x.merchantId===canonicalId&&x.cycle===i+1&&x.quantity===2&&x.itemId===supply.itemId&&x.recipeId===recipe.id&&JSON.stringify(x.consumed)===JSON.stringify(recipe.ingredients)));assert.deepEqual(r.restock,forged);
  const {wallet,stock,lastSupplyCycle}=state.merchantAccount;assert.deepEqual([wallet,stock,lastSupplyCycle],[960,forged.length*2,forged.length]);
  const saved=JSON.parse(workday),day=JSON.parse(saved.payload);assert.deepEqual([saved.checksum,day.id,day.placement,r.saved.cycle],[saveFingerprint(saved.payload),id,pins[0],day.movement.completedCycles]);assert.ok(day.movement.completedCycles>=forged.length);assert.deepEqual([r.saved.ledgerSha256,r.saved.workdaySha256,r.saved.ownership],[a.ledger,a.workday,pins]);
  // A separate offline start after the server had stopped.
  assert.deepEqual([r.cold.exactLedger,r.cold.exactWorkday,r.cold.fromServiceWorker,r.cold.glError,r.cold.contextLost],[true,true,true,0,false]);assert.ok(r.cold.startedMs>r.warm.closedMs&&r.cold.restored.completedCycles>=r.saved.cycle);checkRetainedUnpaidForgeCustody(r.custody,await open(a.coldAudit),{r,priorReport,retainedManifest,resumedLedger,resumedWorkday,finalLedger:ledger,finalWorkday:workday});
  const regions=[...new Set(originalModuleStaticPlacements(source,sourceVersion).map(({at})=>physicalRegionAt(...at.map((v,i)=>v+plot.origin[i])).key))].sort(),{witness:seen}=r.frontage;assert.deepEqual(r.frontage.required,regions);if(r.frontage.views){const rows=originalModuleStaticPlacements(source,sourceVersion).map(({at})=>({at:at.map((v,i)=>v+plot.origin[i])})),covered=new Set();assert.ok(r.frontage.views.length>=1&&r.frontage.views.length<=6);for(const v of r.frontage.views){const judged=visualFrameHandoff(rows,v.frame,{target:v.view.target});assert.ok(judged.ready&&v.witness.n>=4&&judged.healthy);assert.deepEqual(v.witness.expected,judged.expected);for(const k of judged.expected)covered.add(k);}assert.deepEqual([...covered].sort(),regions);assert.deepEqual(r.frontage.uncovered,[]);assert.equal(r.frontage.views[0].sha256,a.front);}else {assert.ok(seen.ready&&seen.n>=4&&!seen.missing.length&&!seen.pending.length&&!seen.faults.length);}
  assert.deepEqual([r.frontage.sha256,r.anvilSha256,r.coldAnvilSha256],[a.front,a.anvil,a.coldAnvil]);for(const pin of [a.front,a.anvil,a.coldAnvil])assert.equal((await read(pin)).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  return {scope,plot,forged:forged.length,cycles:day.movement.completedCycles};
}

import {familyForgeStockPolicy} from '../../src/civilization/original-blacksmith-family-candidates.mjs';


// Every authored level edge and room is required; do not assume every exact forge has two edges.
export function verifyExactForgeInteriors(source,interiors){const {nodes,edges}=source.navigation,byId=new Map(nodes.map(n=>[n.id,n]));assert.ok(edges.length>0&&edges.every(e=>e.kind==='level'));assert.deepEqual(interiors.rooms,source.spaces.map(({id,accessNode})=>({id,accessNode})));assert.deepEqual(interiors.courses.map(({from,to,positions})=>({from,to,positions})),edges.map(({from,to})=>{const a=byId.get(from),b=byId.get(to);assert.ok(a&&b&&a.y===b.y);return{from,to,positions:Math.abs(a.x-b.x)+Math.abs(a.z-b.z)+1};}));assert.ok(interiors.courses.every(c=>c.movementTicks.length===2&&c.movementTicks.every(t=>Number.isInteger(t)&&t>0)));return true;}