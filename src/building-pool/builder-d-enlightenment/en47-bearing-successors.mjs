// EN47: bounded immutable same-ID successors; producer clearance is fail-closed.
import {getEn43En45EffectiveBuildings} from './en45-bearing-successors.mjs';
import {getEn44Buildings} from './en44-buildings.mjs';
import {auditEn41Bearing} from './en41-bearing-successors.mjs';
import {auditEn13Pairs} from './en13-physical-overlays.mjs';
import {resolvePack2BuilderAsset} from '../../builder-assets/pack2.mjs';
import {pack4BuilderPlacement} from '../../block-packs/pack-4/builder-handoff.mjs';
import {getShopFixture} from '../../block-packs/pack-5/shop-workshop.mjs';
import {getWorkshopFixture} from '../../block-packs/pack-5/workshop-fixtures.mjs';
const sitesById=Object.freeze({"r2:magic-shop:temperate:large:02":[[77,22],[43,50],[53,71],[33,11],[61,17],[24,48],[50,18],[85,22],[49,45],[22,11],[78,29],[85,61],[23,59],[78,9],[16,17],[63,45]],"r2:potion-shop:mountain:large:02":[[81,20],[73,56],[22,64],[75,25],[18,18],[74,64],[26,17],[15,63],[82,26],[73,18],[78,56],[25,40],[69,63],[26,61],[85,17],[75,29],[15,67],[72,51],[52,24],[76,63],[51,65],[19,21],[30,10],[70,65],[41,66],[67,54],[14,15],[86,19],[45,20],[71,22],[27,31],[22,65],[82,9],[25,17],[57,18],[80,25],[79,46],[23,53]],"r2:bakery:snow:large:04":[[53,17],[85,61],[22,60],[45,18],[23,43],[20,65],[36,42],[84,67],[71,44],[82,42],[52,81],[43,69],[62,69],[88,59],[57,11],[46,21],[28,43],[41,37],[87,37],[54,31],[18,39],[78,39],[24,51],[88,60],[18,64],[49,64]]});
const key=(x,y,z)=>[x,y,z].join(','),dirs=[[0,-1],[1,0],[0,1],[-1,0]],hit=(a,b)=>[0,1,2].every(i=>a[i]<b[i+3]-1e-5&&a[i+3]>b[i]+1e-5),shift=(a,p)=>a.map((v,i)=>v+p[i%3]);
const fixtureVariant={'pack5:086':'ledger-service','pack5:087':'curio-arcade','pack5:089':'iron-tripod-cauldron','pack5:090':'ashstone-bake-oven'};
export function en47FixtureBoxes(bp){
 const m=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),floor=(x,z)=>m.get(key(x,1,z))?.kind==='floor',items=[];
 for(const v of bp.voxels.filter(v=>/^pack[45]:/.test(v.material))){
  const at=[v.x,v.y,v.z];let boxes,delta=0;
  if(v.material.startsWith('pack4:')){
   let rotation=0;if(v.kind==='window'){const normals=dirs.map(([dx,dz],i)=>({dx,dz,i})).filter(({dx,dz})=>!floor(v.x+dx,v.z+dz)&&floor(v.x-dx,v.z-dz));if(normals.length!==1)throw Error('window orientation');rotation=normals[0].i;}
   const p=pack4BuilderPlacement({at,asset:v.material,orientation:rotation});if(p.supportAt&&!m.has(p.supportAt.join(',')))throw Error('mount missing');boxes=p.physical.collision.map(b=>shift(b,at));
  }else{
   const variant=fixtureVariant[v.material];if(!variant)throw Error('unqualified fixture variant');
   const f=['pack5:089','pack5:090'].includes(v.material)?getWorkshopFixture(v.material,variant):getShopFixture(v.material,variant);
   if(f.parts.length!==1||f.parts[0].cell.some(x=>x!==0)||!floor(v.x,v.z))throw Error('fixture mount');
   const local=f.parts[0].collisionBoxes;delta=-Math.min(...local.map(b=>b[1]));boxes=local.map(b=>shift(b,[v.x,v.y+delta,v.z]));
  }
  items.push({at,ref:v.material,delta,boxes});
 }return items;
}
export function en47PhysicalPairs(bp){
 const pairs=auditEn13Pairs(bp,{resolvePack2BuilderAsset});if(pairs.some(p=>!p.qualified))throw Error('unqualified paired door');
 const fixtures=en47FixtureBoxes(bp).flatMap(x=>x.boxes);
 return pairs.map(p=>{const leaves=[false,true].flatMap(open=>p.leaves.flatMap(l=>resolvePack2BuilderAsset(l.symbol,l.rotation,{open}).shape.boxes.map(b=>shift(b,l.at))));
 if([...leaves,p.sweep].some(b=>fixtures.some(f=>hit(b,f))))throw Error('fixture and door collision');
 return {...p,physicalBoxes:leaves};});
}
export function reinforceEn47(bp){
 const sites=sitesById[bp.id];if(!sites||bp.id==='r2:magic-shop:temperate:large:02'&&!bp.en45Bearing)throw Error('unexpected predecessor');
 const before=auditEn41Bearing(bp),m=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),added=[],fixtures=en47FixtureBoxes(bp).flatMap(x=>x.boxes),doors=en47PhysicalPairs(bp).flatMap(p=>[...p.physicalBoxes,p.sweep]),physical=[...fixtures,...doors];
 let comparisons=0;const oak=resolvePack2BuilderAsset('pack2:013',0);if(oak.blockId!==59||oak.shape.boxes.length!==1||oak.shape.boxes[0].join(',')!=='0,0,0,1,1,1')throw Error('unexpected oak shape');
 for(const [x,z] of sites){if(m.get(key(x,0,z))?.material!=='pack1:002'||[1,6].some(y=>m.get(key(x,y,z))?.material!=='pack2:013'))throw Error('grounded contact');
  for(let y=2;y<=5;y++){const k=key(x,y,z);if(m.has(k))throw Error('occupied pier');const b=shift(oak.shape.boxes[0],[x,y,z]);for(const q of physical){comparisons++;if(hit(b,q))throw Error('physical pier conflict');}
  const v={x,y,z,kind:'wall',material:'pack2:013',role:'EN47 bearing pier'};m.set(k,v);added.push(v);}
 }
 const voxels=[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),walk=(x,z)=>m.get(key(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!m.has(key(x,y,z))),e=bp.openings.find(o=>o.type==='entrance'),q=[[e.x,e.z]],seen=new Set([key(e.x,1,e.z)]);
 if(!walk(e.x,e.z))throw Error('entry blocked');for(let i=0;i<q.length;i++)for(const [dx,dz] of dirs){const x=q[i][0]+dx,z=q[i][1]+dz,k=key(x,1,z);if(walk(x,z)&&!seen.has(k)){seen.add(k);q.push([x,z]);}}
 if(!voxels.filter(v=>v.kind==='floor').every(v=>!walk(v.x,v.z)||seen.has(key(v.x,1,v.z)))||![...bp.routeTargets,...bp.openings.filter(o=>o.type!=='window')].every(t=>seen.has(key(t.x,1,t.z))))throw Error('disconnected floor');
 const after=auditEn41Bearing({...bp,voxels});if(before.over5<=0||after.over5!==0||after.over8!==0||after.max>5)throw Error('bearing closure failed');
 return {...bp,voxels,sourceSupportAudits:[...bp.sourceSupportAudits,...sites.map(([x,z])=>({x,z,roofElevation:6}))],en47Bearing:{originalId:bp.id,quotaDelta:0,sourceOnly:true,sites,added,before,after,reachable:seen.size,comparisons,scope:'grounded oak Manhattan proxy and actual static fixture/door occupancy; no load certification'}};
}
export function getEn47BearingSuccessors(){const silver=getEn43En45EffectiveBuildings().find(b=>b.id==='r2:magic-shop:temperate:large:02');return [silver,...getEn44Buildings()].map(reinforceEn47);}
