import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {preflightTradeRoof as screen} from '../tools/civilization/prestige-stock-trade-roof-budget.mjs';
import {tradePlacementTransform,orientedTradeShape} from '../src/civilization/trade-materializer.mjs';
import {createPack3RuntimeStage,validatePack3ChunkVertexBudget} from '../src/builder-assets/pack3-runtime.mjs';
import {supportsStockPack3RoofInstancing} from '../src/builder-assets/pack3-live.mjs';
import {SettlementLayoutRefusal} from '../src/civilization/settlement-fit.mjs';
import {BLOCK,CHUNK_SIZE} from '../src/voxel.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';
const j=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const b=j('../docs/developer-checkpoints/evidence/2026-12-26/business-pool-03-finance-ii-iii/proofs/r2-bank-enchanted-forest-small-02/original.json'), receipt=j('../docs/developer-checkpoints/evidence/2026-12-26/business-pool-03-finance-ii-iii/proofs/r2-bank-enchanted-forest-small-02/job-ready-receipt.json'), pair=JSON.parse(JSON.parse(j('../docs/developer-checkpoints/evidence/2026-12-26/business-pool-03-finance-ii-iii/proofs/r2-bank-enchanted-forest-small-02/native-pair.json').placement).raw), plan=pair.plots[0];
assert.equal(createHash('sha256').update(fs.readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-26/business-pool-03-finance-ii-iii/proofs/r2-bank-enchanted-forest-small-02/native-pair.json',import.meta.url))).digest('hex'),receipt.nativePairSha256);
assert.equal(createHash('sha256').update(fs.readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-26/business-pool-03-finance-ii-iii/proofs/r2-bank-enchanted-forest-small-02/original.json',import.meta.url))).digest('hex'),'00c25f3b7bceb27af94662a73163a24725ecd3680166710a73f638998cd3b884');
assert.equal(createHash('sha256').update(fs.readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-26/business-pool-03-finance-ii-iii/proofs/r2-bank-enchanted-forest-small-02/job-ready-receipt.json',import.meta.url))).digest('hex'),'e39faa88ef01908187db89275deaedd3d9d4a7ad23b7a81b2237cd73c899ac57');
const actual=JSON.parse(pair.staged.pack3[0]).entries.map(({cleared,...row})=>row);
const opts={allowIndexed:true,allowRoofInstancing:true};
const bucket=([x,y,z])=>[Math.floor(x/CHUNK_SIZE),Math.floor(z/CHUNK_SIZE),runtimeSectionForY(y)].join(',');
const pose=p=>({blueprint:b,plan:p,candidate:{plan:p},orient:tradePlacementTransform(b,p)});
const rows=q=>b.voxels.filter(v=>v.material.startsWith('pack3:')).map(v=>{const a=orientedTradeShape(v.material,v.orientation??0,q.plan.turns,v.physicalVariant);return {at:q.orient([v.x,v.y,v.z]),asset:v.material,orientation:a.orientation,...(a.authoredRoof&&{authoredRoof:true})}});
const canon=a=>a.map(x=>JSON.stringify(x)).sort();
const base=pose(plan), raised=pose({...plan,origin:[plan.origin[0],plan.origin[1]+1,plan.origin[2]]});
assert.deepEqual(canon(rows(base)),canon(actual)); assert.equal(actual.length,4795);
const grouped=new Map();for(const e of actual){const k=bucket(e.at);grouped.set(k,(grouped.get(k)??0)+1);}
const [k,num]=[...grouped].sort((a,b)=>b[1]-a[1])[0];assert.equal(num,520);
const [cx,cz]=k.split(',').map(Number),ret=[];
for(let y=35;y>=29;y--)for(let x=0;x<16;x++)for(let z=0;z<16;z++){const at=[cx*16+x,y,cz*16+z];if(bucket(at)===k&&ret.length<136)ret.push({at,asset:'pack3:026',orientation:0});}
assert.equal(ret.length,136);
function fixture(existing){const world={seed:pair.seed,base:{generationProfile:{generator:pair.generator}},get:()=>BLOCK.AIR,edits:new Map()};assert(supportsStockPack3RoofInstancing(world));const runtime=world.pack3Runtime=createPack3RuntimeStage(world,opts);if(existing.length)runtime.placeMany(existing);return {world,runtime};}
function outcome(f){try{f();return null}catch(e){if(!e.pack3Budget)throw e;return {sectionKey:e.sectionKey,budget:e.pack3Budget,type:e.constructor.name}}}
function run(name,p,existing,fail){
 const f=fixture(existing),o=fixture(existing), before=f.runtime.serialize();
 const t=performance.now(), screened=outcome(()=>screen(f.world,{runtime:f.runtime},[p])), ms=performance.now()-t;
 const oracle=outcome(()=>o.runtime.placeMany(rows(p),{allowAuthoredRoofs:true}));
 assert.equal(!!screened,fail);assert.equal(!!oracle,fail);
 if(fail){assert.equal(screened.type,'SettlementLayoutRefusal');assert.deepEqual(screened.budget,oracle.budget);assert.equal(screened.sectionKey,oracle.sectionKey);}
 assert.equal(f.runtime.serialize(),before);
 return {name,screened,ms};
}
const cases=[run('baseline',base,[],false),run('vertical+1',raised,[],true),run('135 retained',base,ret.slice(0,135),false),run('136 retained',base,ret,true),run('remote retained',base,ret.map(e=>({...e,at:[e.at[0]+160,e.at[1],e.at[2]]})),false)];
const collision=fixture([actual[0]]);assert.equal(screen(collision.world,collision,[base]),undefined);assert.equal(collision.runtime.size(),1);
const unsupported=fixture([]);assert.equal(screen(unsupported.world,unsupported,[raised,raised]),undefined);assert.equal(screen(unsupported.world,null,[raised]),undefined);
console.log(JSON.stringify({passed:true,cases,negativeGuards:['collision deferred','multiple plots deferred','no owner deferred'],actualRows:actual.length,sourceOnlyCheck:!outcome(()=>validatePack3ChunkVertexBudget(actual,opts)),claim:'no native, no role replay, no positive clearance'},null,2));
import {rankStockTradeRoofCandidates,screenStockTradeRoofCandidate} from '../tools/civilization/prestige-stock-trade-roof-budget.mjs';
const bank=fixture(ret.slice(0,135)),custody=bank.runtime.serialize();
let stockCalls=0;
const ranked=await rankStockTradeRoofCandidates({world:bank.world,rankedPlots:[raised,base],checkCurrent:()=>bank.runtime.serialize()===custody,fullStockDry:async p=>{stockCalls++;assert.equal(p,base);const exact=fixture(ret.slice(0,135));assert.equal(outcome(()=>exact.runtime.placeMany(rows(p))),null);return {clear:true,stockMaterializerPass:true,testFixtureStockGeometryOnly:true};}});
assert.equal(stockCalls,1);assert.equal(ranked.attempts.length,2);assert.equal(ranked.attempts[0].result.stockCompactBudgetRefusal,true);assert.equal(ranked.attempts[1].result.clear,null);assert.equal(ranked.clear,true);assert.equal(ranked.authority,false);assert.equal(bank.runtime.serialize(),custody);
const hold=await rankStockTradeRoofCandidates({world:bank.world,rankedPlots:[base,raised],checkCurrent:()=>true,fullStockDry:async()=>({clear:false,reason:'simulated owner discrepancy'})});assert.equal(hold.attempts.length,1);assert.equal(hold.hold,true);
await assert.rejects(()=>rankStockTradeRoofCandidates({world:bank.world,rankedPlots:[base],checkCurrent:()=>false,fullStockDry:async()=>{throw Error('should not run');}}),/Stale dry authority/);
assert.equal(screenStockTradeRoofCandidate(bank.world,base).clear,null);
console.log(JSON.stringify({ranked,stockCalls,hold,fixtureCallback:'Stock Pack3 placeMany geometry only; complete terrain/road/owner role intentionally not run. Production dry helper retains full writer and legal checks.'}));
import {rankStockCompactDry} from '../tools/civilization/prestige-stock-trade-roof-budget.mjs';
let fullStockFixtureCalls=0;
const dryRank=await rankStockCompactDry({rankedPoses:[raised,base],checkCurrent:()=>bank.runtime.serialize()===custody,preflight:async p=>{const q=screenStockTradeRoofCandidate(bank.world,p);if(q.stockCompactBudgetRefusal)return q;fullStockFixtureCalls++;const exact=fixture(ret.slice(0,135));assert.equal(outcome(()=>exact.runtime.placeMany(rows(p))),null);return {clear:true,stockMaterializerPass:true,stageBuiltInMemoryOnly:true,stockGeometryFixtureOnly:true};}});
assert.equal(dryRank.clear,true);assert.equal(dryRank.attempts.length,2);assert.equal(fullStockFixtureCalls,1);
const dryHold=await rankStockCompactDry({rankedPoses:[base,raised],checkCurrent:()=>true,preflight:async()=>({clear:false,reason:'simulated road discrepancy'})});assert.equal(dryHold.hold,true);assert.equal(dryHold.attempts.length,1);
const counterfeit=await rankStockCompactDry({rankedPoses:[base,raised],checkCurrent:()=>true,preflight:async()=>({clear:false,stockCompactBudgetRefusal:true,pack3Budget:{category:'other'},sectionKey:'x'})});assert.equal(counterfeit.attempts.length,1);
console.log(JSON.stringify({dryRank:{clear:dryRank.clear,attempts:dryRank.attempts.map(a=>({origin:a.pose.plan.origin,result:a.result}))},fullStockFixtureCalls,dryHold:dryHold.hold,counterfeitHeld:counterfeit.hold,fixtureOnly:true}));
