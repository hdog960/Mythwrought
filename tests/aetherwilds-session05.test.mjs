import assert from 'node:assert/strict';
import {BIOMES,createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {regionalForm,regionalCave,secondAerial} from '../src/aetherwilds/regional-geometry.mjs';
import {treePlan,treeCell,TREE_HARVEST_PROPOSALS} from '../src/aetherwilds/verdant-trees.mjs';
import {SYMBOLS} from '../src/aetherwilds/material-port.mjs';
import {planGatewaySite,planBoundGateway,planRelicEligibility,ROD_RECIPE_PROPOSAL} from '../src/aetherwilds/gateway.mjs';
let checks=0;const ok=(v,label)=>{assert.ok(v,label);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const ff=new Set(),cf=new Set(),af=new Set(),species=new Set(),treeMats=new Set(),actualForms=new Set(),actualCaves=new Set(),actualIslands=new Set();
let formSamples=0,caveSamples=0,islandSamples=0,treeCount=0,arrivals=0;
for(let b=1;b<6;b++){const a=[];for(let z=16;z<160;z+=4)for(let x=16;x<160;x+=4){const v=regionalForm(b,x,z);ok(Number.isFinite(v)&&Math.abs(v)<=26,'form');a.push(Math.round(v*100));formSamples++;}ok(a.some(v=>v!==0));ff.add(JSON.stringify(a));}eq(ff.size,5);
for(let b=0;b<6;b++){const c=[],a=[];for(let z=-30;z<=30;z+=2)for(let x=-30;x<=30;x+=2){
 for(let y=-75;y<=-15;y+=3){c.push(+regionalCave(111,x+32,y,z+32,BIOMES[b],40));caveSamples++;}
 for(let y=140;y<=195;y+=3){a.push(+!!secondAerial(b,x,z,y,175,'top'));islandSamples++;}
 }ok(c.includes(1),'cave');ok(a.includes(1),'island');cf.add(JSON.stringify(c));af.add(JSON.stringify(a));}eq(cf.size,6);eq(af.size,6);
const tops=['aw:verdant-island-turf','aw:root-island-bark','aw:fungal-island-cap','aw:dread-island-slate','aw:prism-island-crystal','aw:savannah-island-sandstone'];
for(let seed=400;seed<412;seed++){
 const base=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),w=createComposedWorld(base),a=w.arrival(),ax=Math.floor(a.x),az=Math.floor(a.z);arrivals++;
 eq(w.cell(ax,a.feet,az),'aw:air');eq(w.cell(a.rod.x,a.rod.y,a.rod.z),'aw:air');
 for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){const x=i*192+96,z=j*192+96,p=w.surface(x,z),b=BIOMES.indexOf(p.biome);
 if(b>0&&Math.abs(p.height-Math.floor(base.surface(x,z).elevation))>0)actualForms.add(p.biome);
 for(let y=-75;y<=-20;y+=3)if(regionalCave(base.metadata.seed,x,y,z,p.biome,p.height)&&w.cell(x,y,z)==='aw:air')actualCaves.add(p.biome);
 for(let y=145;y<=205;y++)for(const dx of [0,20,-20]){const v=w.aerial(x+dx,y,z);if(tops.includes(v)){eq(v,tops[b]);actualIslands.add(v);}}
 }
 for(let j=Math.floor(az/16)-5;j<=Math.floor(az/16)+5;j++)for(let i=Math.floor(ax/16)-5;i<=Math.floor(ax/16)+5;i++){const p=treePlan(base.metadata.seed,i,j,w.surface);if(!p)continue;treeCount++;species.add(p.species);
 for(let y=0;y<=11;y++){const v=treeCell(p,p.x,p.y+y,p.z);if(v){eq(w.cell(p.x,p.y+y,p.z),v);ok(SYMBOLS.includes(v));treeMats.add(v);}}
 }
}
eq(species.size,3);eq(treeMats.size,6);eq(actualForms.size,5);eq(actualCaves.size,6);eq(actualIslands.size,6);
eq(TREE_HARVEST_PROPOSALS.length,3);eq(ROD_RECIPE_PROPOSAL.inputs.length,3);
const auth=()=>({newGeneration:true,ownerApproved:true,caveReachable:true,unedited:true,reservationClear:true,supported:true,clearVolume:true});
let seedDifferences=0,admitted=0,relics=0;
for(let i=0;i<1024;i++){const site={x:i*37,y:-50,z:-i*29},seed=17;
 const a=planGatewaySite({seed,site,observe:auth}),b=planGatewaySite({seed:seed+4294967296,site,observe:auth});if(a.ok!==b.ok)seedDifferences++;
 if(!a.ok)continue;admitted++;
 const bound=planBoundGateway({seed,site,revision:5,observe:(o,s,id)=>({...auth(),siteId:id,revision:5,caveSourceId:'fixture:cave'})});ok(bound.ok);
 ok(!planBoundGateway({seed,site,revision:5,observe:(o,s,id)=>({...auth(),siteId:id,revision:4,caveSourceId:'fixture:cave'})}).ok);
 if(bound.artifactEligible){relics++;const o={siteId:bound.id,revision:5,loaded:true,pedestalReachable:true,claimed:false};ok(planRelicEligibility({gateway:bound,observation:o}).ok);ok(!planRelicEligibility({gateway:bound,observation:{...o,claimed:true}}).ok);}
}ok(seedDifferences>0&&admitted>0&&relics>0);
console.log(JSON.stringify({checks,formSamples,caveSamples,islandSamples,treeCount,arrivals,seedDifferences,admitted,relics,actualForms:[...actualForms],actualCaves:[...actualCaves],actualIslands:[...actualIslands]}));
