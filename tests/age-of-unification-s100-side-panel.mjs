import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../aw-source/src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../aw-source/src/aetherwilds/composed-world.mjs';
import {architecture21} from '../aw-source/src/aetherwilds/architecture-twentyone.mjs';
import {CANDIDATE_MATERIALS,VERDANT_PLANTS} from '../aw-source/src/aetherwilds/material-port.mjs';
import {EXTRA_VERDANT} from '../aw-source/src/aetherwilds/verdant-flora.mjs';
import {ELDER_FLORA} from '../aw-source/src/aetherwilds/regional-content.mjs';
import {ELDER_MORE,FUNGAL_FLORA} from '../aw-source/src/aetherwilds/content-seven.mjs';
import {FUNGAL_MORE,DREAD_FLORA} from '../aw-source/src/aetherwilds/content-eight.mjs';
import {FLORA9} from '../aw-source/src/aetherwilds/content-nine.mjs';
import {FLORA10} from '../aw-source/src/aetherwilds/content-ten.mjs';
import {reviewOrientedRaisedSurface} from '../src/age-of-integration/aw-oriented-raised-review.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:9801,isolatedCandidate:true}),{expandedMorphology:true}),materials=new Map([...CANDIDATE_MATERIALS,...VERDANT_PLANTS,...EXTRA_VERDANT,...ELDER_FLORA,...ELDER_MORE,...FUNGAL_FLORA,...FUNGAL_MORE,...DREAD_FLORA,...FLORA9.flat(),...FLORA10.flat()].map(m=>[m.id,m])),solid=v=>materials.get(v)?.solid===true,key=(x,y,z)=>[x,y,z].join(','),air='aw:air';
import {reviewSidePanel,crossesBox,overlaps} from '../src/age-of-integration/aw-side-panel-review.mjs';
const prior=[{"biome":"elderwood","x":-4993,"y":46,"z":-5010,"drop":4,"reason":"source-or-original-obstruction"},{"biome":"elderwood","x":-4991,"y":44,"z":-5023,"drop":2,"reason":"source-or-original-obstruction"},{"biome":"elderwood","x":-4993,"y":45,"z":-5010,"drop":3,"reason":"source-or-original-obstruction"},{"biome":"fungal-expanse","x":-4235,"y":44,"z":-4980,"drop":2,"reason":"source-or-original-obstruction"},{"biome":"golden-savannah","x":-3467,"y":44,"z":-5009,"drop":5,"reason":"source-or-original-obstruction"},{"biome":"golden-savannah","x":-3467,"y":43,"z":-5009,"drop":4,"reason":"source-or-original-obstruction"},{"biome":"golden-savannah","x":-3467,"y":41,"z":-5007,"drop":3,"reason":"source-or-original-obstruction"},{"biome":"golden-savannah","x":-3469,"y":41,"z":-5007,"drop":3,"reason":"source-or-original-obstruction"},{"biome":"golden-savannah","x":-3469,"y":40,"z":-5006,"drop":2,"reason":"source-or-original-obstruction"},{"biome":"dreadmire","x":4241,"y":24,"z":-4999,"drop":3,"reason":"source-or-original-obstruction"},{"biome":"dreadmire","x":4241,"y":23,"z":-4999,"drop":2,"reason":"source-or-original-obstruction"},{"biome":"prismatic-valley","x":-1895,"y":34,"z":-4999,"drop":4,"reason":"source-or-original-obstruction"},{"biome":"prismatic-valley","x":-1909,"y":34,"z":-4999,"drop":2,"reason":"source-or-original-obstruction"},{"biome":"prismatic-valley","x":-1895,"y":33,"z":-4999,"drop":3,"reason":"source-or-original-obstruction"},{"biome":"prismatic-valley","x":-1894,"y":32,"z":-4997,"drop":2,"reason":"source-or-original-obstruction"}];
let assertions=0,sourceBoxes=0,geometryComparisons=0,walkComparisons=0,crossingTests=0,cornerTests=0,blockedCrossings=0,blockedCorners=0,covered=0,panels=0,contactArea=0,positive=0,negative=0;
const eq=(a,b)=>{assertions++;assert.deepEqual(a,b);},sites=[],issues=[],dirs=[[1,0],[-1,0],[0,1],[0,-1]];
for(const [b,x,z,rotation] of [[1,-4992,-5016,0],[2,-4236,-4986,0],[5,-3468,-5016,0],[0,-1176,-5016,0],[3,4242,-4992,0],[4,-1902,-4998,1]]){
 const a=architecture21(b,0),p=reviewOrientedRaisedSurface({world:w,building:a,x,z,rotation,solid,experimental:true}).plan;eq(!!p,true);
 const m=new Map(p.cells.map(c=>[key(c.x,c.y,c.z),c.material])),cell=(x,y,z)=>m.get(key(x,y,z))??w.cell(x,y,z),walk=new Map(),routePoints=new Map(),sweeps=[];
 const turn=c=>{let {x,z}=c;for(let n=0;n<rotation;n++)[x,z]=[-z,x];return {...c,x,z};};
 const readBoxes=(x,y,z)=>{const v=cell(x,y,z);if(v===air)return [];const mat=materials.get(v);eq(!!mat,true);sourceBoxes+=mat.boxes.length;return mat.boxes.map(q=>({solid:mat.solid,material:v,box:[q[0]+x,q[1]+y,q[2]+z,q[3]+x,q[4]+y,q[5]+z]}));};
 for(const c of a.cells.filter(c=>c.y===0).map(turn)){const xx=x+c.x,zz=z+c.z,yy=p.y+1;if(cell(xx,yy,zz)===air&&cell(xx,yy+1,zz)===air)walk.set(key(xx,yy,zz),[xx+.5,yy,zz+.5]);}
 for(const v of walk.values()){sweeps.push([v,v]);for(const [dx,dz] of [[1,0],[0,1]]){const u=walk.get(key(Math.floor(v[0])+dx,v[1],Math.floor(v[2])+dz));if(u)sweeps.push([v,u]);}}
 for(const route of p.routes)for(let i=0;i<route.length;i++){const v=route[i],q=[v.x+.5,v.y,v.z+.5];routePoints.set(key(v.x,v.y,v.z),q);sweeps.push([q,q]);if(i){const u=route[i-1],r=[u.x+.5,u.y,u.z+.5],top=Math.max(r[1],q[1]),s=[r[0],top,r[2]],t=[q[0],top,q[2]];sweeps.push([r,s],[s,t],[t,q]);}}
 const ar=w.arrival(),protectedAt=(xx,zz)=>{if(w.surface(xx,zz).biome!==a.biome||Math.max(Math.abs(xx-Math.floor(ar.x)),Math.abs(zz-Math.floor(ar.z)))<=8)return true;const e=w.entrance(Math.floor(xx/256),Math.floor(zz/256));return !!(e&&xx>=e.start-2&&xx<=e.end+5&&Math.abs(zz-e.z)<=4||w.aerialSite(Math.floor(xx/192),Math.floor(zz/192))||w.wonderSite(Math.floor(xx/192),Math.floor(zz/192)));};
 const local=prior.filter(v=>v.biome===a.biome),accepted=[];let done=0;
 for(const t of local){const target=[t.x,t.y,t.z],faces=dirs.map(([dx,dz])=>[t.x+dx,t.y,t.z+dz]).filter(q=>walk.has(key(...q))||routePoints.has(key(...q)));if(!faces.length){issues.push({...t,reason:'no-walk-face'});continue;}
  let ok=true;const staged=[];for(const foot of faces){const r=reviewSidePanel({foot,target,readBoxes,protectedAt,experimental:true});geometryComparisons+=r.comparisons??0;if(r.reason!=='review-only'){issues.push({...t,foot,reason:r.reason,material:r.material});ok=false;break;}
   const panel=r.box;let obstructed=false;for(const [u,v] of sweeps){walkComparisons++;if(crossesBox(u,v,panel)){obstructed=true;break;}}if(obstructed){issues.push({...t,foot,reason:'walking-sweep'});ok=false;break;}
   // Every crossing along the one-cell face, including diagonally approaching
   // each corner, is blocked by the actual continuous collision envelope.
   const start=[foot[0]+.5,foot[1],foot[2]+.5],end=[target[0]+.5,target[1],target[2]+.5],tx=foot[2]===target[2]?0:1,tz=1-tx;
   for(const offset of [-.49,-.25,0,.25,.49]){const q=[end[0]+offset*tx,end[1],end[2]+offset*tz];crossingTests++;eq(crossesBox(start,q,panel),true);blockedCrossings++;}
   for(const offset of [-.49,.49]){const u=[start[0]+offset*tx,start[1],start[2]+offset*tz],v=[end[0]-offset*tx,end[1],end[2]-offset*tz];cornerTests++;eq(crossesBox(u,v,panel),true);blockedCorners++;}
   eq(crossesBox(start,end,panel),true);positive++;eq(crossesBox(start,start,panel),false);negative++;
   eq(r.writeAuthorized,false);eq(r.loadQualified,false);staged.push(r);
  }
  if(ok){done++;covered++;for(const r of staged){if(!accepted.some(q=>JSON.stringify(q.box)===JSON.stringify(r.box))){accepted.push(r);panels++;contactArea+=r.contactArea;}}}
 }
 let overlappingPairs=0;for(let i=0;i<accepted.length;i++)for(let j=i+1;j<accepted.length;j++)overlappingPairs+=overlaps(accepted[i].box,accepted[j].box);
 sites.push({biome:a.biome,residuals:local.length,covered:done,panels:accepted.length,overlappingPairs,boxes:accepted.map(r=>r.box)});
}
eq(prior.length,15);eq(covered<=15,true);eq(reviewSidePanel({}).reason,'boundary');
console.log('S100 AW side panel crossing review',JSON.stringify({assertions,sourceBoxes,geometryComparisons,walkComparisons,crossingTests,cornerTests,blockedCrossings,blockedCorners,covered,panels,contactArea,positive,negative,sites,issues,placementAuthorized:false,loadQualified:false}));
