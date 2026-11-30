import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBlueprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {auditHearthsLintels,effectiveHearthsStatic} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
import {getHearthsSession14PriorResidualCohort,getHearthsSession14ResidualCohort,getHearthsSession14NextCohort,auditHearthsSession14NewPierClearance} from '../src/building-pool/builder-b-hearths/session14-support.mjs';
import {getHearthsSession13Houses} from '../src/building-pool/builder-b-hearths/session13-houses.mjs';
import {resolvePack3BuilderAsset} from '../src/builder-assets/pack3.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
const key=p=>p.join(',');
test('HB6 S14 bounded residual continuation and next cohort',()=>{
 const prior=getHearthsSession14PriorResidualCohort(),residual=getHearthsSession14ResidualCohort(),next=getHearthsSession14NextCohort(),all=[...residual,...next];
 assert.deepEqual(residual.map(s=>s.newPiers.length),[8,8,8]);assert.deepEqual(next.map(s=>s.piers.length),[8,8]);
 assert.deepEqual(all.map(s=>s.before.beyond5),[32,84,121,504,304]);assert.deepEqual(all.map(s=>s.after.beyond5),[1,29,45,176,86]);
 assert.deepEqual(all.map(s=>s.effective.walkable.length),[2661,2159,2331,2691,2391]);
 for(const s of all){assert.ok(validateBlueprint(s.effective));assert.equal(s.id,s.original.id);assert.equal(s.quotaDelta,0);assert.equal(s.effective.placements.length-s.original.placements.length,s.piers.length*3);assert.equal(s.effective.walkable.length,s.original.walkable.length-s.piers.length);assert.equal(s.before.deck,s.after.deck);assert.ok(auditHearthsLintels(s).every(x=>x.lintel&&x.left&&x.right));assert.ok(s.after.beyond5<=s.before.beyond5);}
 for(let i=0;i<prior.length;i++){assert.deepEqual(residual[i].effective.placements.slice(0,prior[i].effective.placements.length),prior[i].effective.placements);assert.deepEqual(residual[i].piers.slice(0,prior[i].piers.length),prior[i].piers);assert.ok(residual[i].newPiers.length<=8);}
});
test('HB6 S14 new pier cells versus individual original producer boxes',()=>{
 const audits=auditHearthsSession14NewPierClearance();assert.equal(audits.length,5);assert.ok(audits.every(a=>a.collisions.length===0));
 const sum=k=>audits.reduce((n,a)=>n+a.counts[k],0);
 assert.equal(sum('pierCells'),120);assert.equal(sum('collisionComparisons'),50328);assert.equal(sum('visibleComparisons'),53760);
});
test('HB6 S14 S13 actual roof producer bearing and furnishing shape scope',()=>{
 const valid=b=>b.length===6&&b.every(Number.isFinite)&&[0,1,2].every(i=>b[i]>=0&&b[i]<b[i+3]&&b[i+3]<=1);
 let roofs=0,roofBoxes=0,pack4=0,mounts=0,p4Collision=0,p4Visible=0,beds=0,shelves=0,parts=0,p5Collision=0,p5Visible=0;
 const cache=new Map();
 for(const b of getHearthsSession13Houses()){
  const v=new Map(b.placements.map(p=>[key(p.at),p])),walk=new Set(b.walkable.map(key));
  for(const p of b.placements){
   if(p.role==='roof'){const [x,y,z]=p.at,back=v.get(key([x,y-1,z]));assert.ok(back&&((back.asset==='live:wood'&&back.occupancy.kind==='full-cell')||back.asset==='pack5:080'));const k=p.asset+':'+p.orientation;if(!cache.has(k))cache.set(k,resolvePack3BuilderAsset(p.asset,p.orientation));const a=cache.get(k);assert.ok(a.physical&&a.builderUsable&&!a.livePlaceable);assert.ok(a.shape.boxes.some(b=>b[1]===0&&b[3]>b[0]&&b[5]>b[2]));roofs++;roofBoxes+=a.shape.boxes.length;}
   else if(p.asset.startsWith('pack4:')){const q=pack4BuilderPlacement(p),a=q.physical;pack4++;assert.ok(a.hasRealPhysicalGeometry&&a.usableForIsolatedConstruction&&!a.registeredInLiveGame);for(const box of a.collision){assert.ok(valid(box));p4Collision++;}for(const box of a.visible){assert.ok(valid(box.bounds));p4Visible++;}if(q.supportAt){mounts++;assert.ok(v.has(key(q.supportAt)));}}
   else if(p.role==='furnishing'&&p.asset.startsWith('pack5:')){const rows=orientedParts(getResidentialFurniture(p.asset,p.variant),0),extra=rows.filter(x=>key(x.cell)!=='0,0,0').map(x=>x.cell.map((v,i)=>v+p.at[i]));assert.equal(p.orientation,'north');if(p.asset==='pack5:082'){beds++;assert.deepEqual(b.footprintReservations.find(x=>key(x.anchor)===key(p.at))?.extraCells,extra);}else{shelves++;assert.equal(extra.length,0);}for(const row of rows){parts++;const at=row.cell.map((v,i)=>v+p.at[i]);assert.equal(v.get(key([at[0],at[1]-1,at[2]]))?.role,'foundation');if(key(row.cell)!=='0,0,0')assert.ok(!v.has(key(at))&&!walk.has(key(at))&&!v.has(key([at[0],at[1]+1,at[2]])));for(const box of row.collisionBoxes){assert.ok(valid(box));p5Collision++;}for(const box of row.boxes){assert.ok(valid(box));p5Visible++;}}}
  }
 }
 assert.deepEqual([roofs,roofBoxes,pack4,mounts,p4Collision,p4Visible,beds,shelves,parts,p5Collision,p5Visible],[3915,27405,65,15,524,581,4,6,14,462,462]);
});
