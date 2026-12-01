import test from 'node:test';
import assert from 'node:assert/strict';
import {getHearthsSession13Houses} from '../src/building-pool/builder-b-hearths/session13-houses.mjs';
import {getHearthsSession14Houses} from '../src/building-pool/builder-b-hearths/session14-houses.mjs';
import {PACK3_ROOFING_ASSETS} from '../src/block-packs/pack-3/roofing-materials.mjs';
import {PACK5_SURFACE_VARIANTS,getPack5Surface} from '../src/block-packs/pack-5/architectural-surfaces.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
const key=p=>p.join(',');
const yaw={north:0,east:1,south:2,west:3};
const valid=b=>b.length===6&&b.every(Number.isFinite)&&[0,1,2].every(i=>b[i]>=0&&b[i]<b[i+3]&&b[i+3]<=1);
const roof=p=>PACK3_ROOFING_ASSETS.find(x=>x.roster===Number(p.asset.slice(6)));
test('HB6 S15 actual Pack5 brick bearing across all S13 unresolved variant contacts',()=>{
 let contacts=0,pairs=0,min=Infinity;
 for(const b of getHearthsSession13Houses()){
  const v=new Map(b.placements.map(p=>[key(p.at),p]));
  for(const p of b.placements.filter(p=>p.role==='roof')){
   const q=v.get(key([p.at[0],p.at[1]-1,p.at[2]]));
   if(q?.asset!=='pack5:080')continue;
   contacts++;const a=roof(p);assert.ok(a&&p.orientation==='north');
   for(const variant of q.variant?[q.variant]:PACK5_SURFACE_VARIANTS[q.asset]){
    const d=getPack5Surface(q.asset,variant),parts=orientedParts(d,yaw[q.orientation]);
    assert.equal(d.attachment,'none');assert.equal(parts.length,1);assert.equal(key(parts[0].cell),'0,0,0');
    assert.ok(parts[0].collisionBoxes.some(x=>key(x)==='0,0,0,1,1,1'));
    const bottom=a.boxes.filter(x=>x[1]===0);assert.ok(bottom.length>0);
    for(const x of parts[0].collisionBoxes.filter(x=>x[4]===1))for(const y of bottom){
     const area=Math.max(0,Math.min(x[3],y[3])-Math.max(x[0],y[0]))*Math.max(0,Math.min(x[5],y[5])-Math.max(x[2],y[2]));
     assert.ok(area>0);pairs++;min=Math.min(min,area);
    }
   }
  }
 }
 assert.equal(contacts,20);assert.equal(pairs,40);assert.equal(min,1);
});
test('HB6 S15 S14 actual roof source, Pack4 geometry and Pack5 occupied mounting',()=>{
 let roofs=0,roofBoxes=0,pack4=0,mounts=0,p4Collision=0,p4Visible=0,beds=0,shelves=0,parts=0,p5Collision=0,p5Visible=0;
 for(const b of getHearthsSession14Houses()){
  const v=new Map(b.placements.map(p=>[key(p.at),p])),walk=new Set(b.walkable.map(key));
  for(const p of b.placements){
   if(p.role==='roof'){
    const q=v.get(key([p.at[0],p.at[1]-1,p.at[2]]));assert.ok(q?.asset==='live:wood'&&q.occupancy.kind==='full-cell');
    const a=roof(p);assert.ok(a&&p.orientation==='north');assert.ok(a.boxes.some(x=>x[1]===0&&x[3]>x[0]&&x[5]>x[2]));roofs++;roofBoxes+=a.boxes.length;
   }else if(p.asset.startsWith('pack4:')){
    const q=pack4BuilderPlacement(p),a=q.physical;pack4++;assert.ok(a.hasRealPhysicalGeometry&&a.usableForIsolatedConstruction&&!a.registeredInLiveGame);
    for(const x of a.collision){assert.ok(valid(x));p4Collision++;}for(const x of a.visible){assert.ok(valid(x.bounds));p4Visible++;}
    if(q.supportAt){mounts++;assert.ok(v.has(key(q.supportAt)));}
   }else if(p.role==='furnishing'&&p.asset.startsWith('pack5:')){
    const rows=orientedParts(getResidentialFurniture(p.asset,p.variant),0),extra=rows.filter(x=>key(x.cell)!=='0,0,0').map(x=>x.cell.map((v,i)=>v+p.at[i]));
    assert.equal(p.orientation,'north');if(p.asset==='pack5:082'){beds++;assert.deepEqual(b.footprintReservations.find(x=>key(x.anchor)===key(p.at))?.extraCells,extra);}else{shelves++;assert.equal(extra.length,0);}
    for(const row of rows){parts++;const at=row.cell.map((v,i)=>v+p.at[i]);assert.equal(v.get(key([at[0],at[1]-1,at[2]]))?.role,'foundation');
     if(key(row.cell)!=='0,0,0')assert.ok(!v.has(key(at))&&!walk.has(key(at))&&!v.has(key([at[0],at[1]+1,at[2]])));
     for(const x of row.collisionBoxes){assert.ok(valid(x));p5Collision++;}for(const x of row.boxes){assert.ok(valid(x));p5Visible++;}
    }
   }
  }
 }
 assert.deepEqual([roofs,roofBoxes,pack4,mounts,p4Collision,p4Visible,beds,shelves,parts,p5Collision,p5Visible],[3786,30768,63,13,464,498,4,6,14,462,462]);
});
