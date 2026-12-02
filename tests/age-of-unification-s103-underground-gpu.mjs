import {openS103Gpu,decode} from './uni-s103-gpu-harness.mjs';
import {packFaceIds} from '../src/age-of-integration/aw-section-gpu-probe.mjs';
import {buildUndergroundSectionMesh} from '../src/age-of-integration/aw-underground-section-mesh.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createAetherwildsProvider} from '../aw-source/src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../aw-source/src/aetherwilds/composed-world.mjs';
import {planUnderground24,undergroundOverlay24} from '../aw-source/src/aetherwilds/underground-placement-twentyfour.mjs';
import {SYMBOLS,CANDIDATE_MATERIALS} from '../aw-source/src/aetherwilds/material-port.mjs';
import {createUndergroundSections} from '../src/age-of-integration/aw-underground-sections.mjs';
const sourceCommit='8540637a96455919916bc54a32531982a2790ffb',rows=[{"biome":"elderwood","kind":"dungeon-entry","building":"aw:dungeon-room:1:entry","authored":1548,"sourceHash":"e31d1f67ba5cd51c0a0eb71acc51100a334ad7f03acbc08b24e562e8c0c9488b","x":192,"y":-39,"z":-544,"volume":5670,"carved":2587,"lined":2940,"localAttempts":31,"seed":9705},{"biome":"fungal-expanse","kind":"dungeon-entry","building":"aw:dungeon-room:2:entry","authored":1476,"sourceHash":"213e3b411de93d62da5185079c77d06c659afae2701ed3dd049bb459c7cfdef1","x":1632,"y":-59,"z":-400,"volume":5175,"carved":1530,"lined":2784,"localAttempts":181,"seed":9705},{"biome":"prismatic-valley","kind":"dungeon-entry","building":"aw:dungeon-room:4:entry","authored":1444,"sourceHash":"5ba3df5e4025fbacf062c4ab1ff88e543880469d7b37cf52fd08e79348a83fdc","x":1536,"y":-39,"z":288,"volume":6325,"carved":3176,"lined":2976,"localAttempts":68,"seed":9705},{"biome":"golden-savannah","kind":"dungeon-entry","building":"aw:dungeon-room:5:entry","authored":1440,"sourceHash":"0d6b2d8e0f2ce4afc0d1c84ae7accafb91205710b304cf1021e778a89c2d8dc2","x":-1248,"y":-53,"z":960,"volume":4959,"carved":1614,"lined":2724,"localAttempts":2,"seed":9705},{"biome":"golden-savannah","kind":"crypt","building":"aw:architecture9:5:below","authored":762,"sourceHash":"be900e93f71f865a2c71061afe0d2ff7435d70c6b46f197e7f1403b0cf4803e1","x":-1336,"y":-64,"z":1000,"volume":2142,"carved":666,"lined":1476,"localAttempts":56,"seed":9705},{"biome":"verdant-highlands","kind":"dungeon-entry","building":"aw:dungeon-room:0:entry","authored":1190,"sourceHash":"4d9d4e69c2df1c0dc82fe8ddba92c6383cb74e4099df2ac5c60630e7f835cfac","x":-160,"y":-60,"z":3188,"volume":3864,"carved":958,"lined":2258,"localAttempts":1,"seed":9901},{"biome":"dreadmire","kind":"dungeon-entry","building":"aw:dungeon-room:3:entry","authored":1282,"sourceHash":"8219e256e9e73b6d0c1ea0c9f4c0dfd658565787493f078b70c84c6cfc9df5a4","x":-3292,"y":-39,"z":-3732,"volume":4104,"carved":925,"lined":2408,"localAttempts":1,"seed":9901},{"biome":"elderwood","kind":"crypt","building":"aw:architecture9:1:below","authored":630,"sourceHash":"e8b9b6636ebc38c68be2f2c9007709ae22f80e99ff07b70b646d3b8c8a290afe","x":672,"y":-52,"z":-3462,"volume":1890,"carved":592,"lined":1298,"localAttempts":1,"seed":10001},{"biome":"fungal-expanse","kind":"crypt","building":"aw:architecture9:2:below","authored":690,"sourceHash":"7ea2d5e0043ff52304da543515d777961923983a2610bd64be9fdb0ad7c8e711","x":532,"y":-48,"z":1133,"volume":1938,"carved":588,"lined":1350,"localAttempts":1,"seed":10001},{"biome":"dreadmire","kind":"crypt","building":"aw:architecture9:3:below","authored":610,"sourceHash":"328aec48544ed2c9205724763f60aba0a42d1c9a488a04189c5f17a9b975b343","x":-1740,"y":-51,"z":-4312,"volume":1710,"carved":498,"lined":1212,"localAttempts":1,"seed":10001},{"biome":"verdant-highlands","kind":"crypt","building":"aw:architecture9:0:below","authored":474,"sourceHash":"cf73d0a56d5cf203fd0f1a97ed96d7a6d5cde9fdad7e36756d28295d917d8b74","x":-171,"y":-58,"z":3181,"volume":1326,"carved":354,"lined":972,"localAttempts":1,"seed":9901},{"biome":"prismatic-valley","kind":"crypt","building":"aw:architecture9:4:below","authored":598,"sourceHash":"a24bdcfadeeb8768b1e2ed8b39f40d655069cdcbf97634196359be6b5423586a","x":1534,"y":-38,"z":291,"volume":1794,"carved":544,"lined":1250,"localAttempts":1,"seed":9705}],eq=(a,b)=>{assertions++;assert.deepEqual(a,b);},sha=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
let assertions=0;
const gpu=await openS103Gpu();let pixels=0,selected=0,misses=0,depthMax=0,depthPairs=0,sectionCount=0,revocations=0;
try{
let faces=0,triangles=0,oracleReads=0,meshBytes=0,sourceReads=0,overlayReads=0,cellChecks=0,changedChecks=0,authorityChecks=0,sectionLoads=0,evictions=0,maxResident=0,reloads=0,denials=0;const sites=[];
for(const r of rows){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:r.seed,isolatedCandidate:true}),{expandedMorphology:true}),p=planUnderground24(w,r.x,r.y,r.z,{experimental:true,kind:r.kind});eq(!!p,true);eq(p.building,r.building);eq(p.volume,r.volume);eq(p.carved,r.carved);eq(p.lined,r.lined);
 const o=undergroundOverlay24(w,p,{experimental:true}),identity={siteId:p.id,revision:0,seed:r.seed},readBase=(...q)=>{sourceReads++;return w.cell(...q);},readOverlay=(...q)=>{overlayReads++;return o.cell(...q);};
 let permit=false;const opts={sourceCommit,identity,readBase,readOverlay,changes:o.changes,symbols:SYMBOLS,verifyOwner:a=>{authorityChecks++;return permit&&a.sourceCommit===sourceCommit&&JSON.stringify(a.identity)===JSON.stringify(identity)&&a.writeAuthorized===false;}};
 assert.throws(()=>createUndergroundSections(opts));assertions++;denials++;permit=true;
 const s=createUndergroundSections(opts),origins=new Map();for(const c of o.changes){const q=[c.x,c.y,c.z].map(v=>Math.floor(v/8)*8);origins.set(q.join(','),q);changedChecks++;}
 const coords=[...origins.values()],solidIds=new Set(CANDIDATE_MATERIALS.filter(m=>m.solid).map(m=>m.id)),solidOrdinal=n=>solidIds.has(SYMBOLS[n]);
 for(const q of coords){
  const m=buildUndergroundSectionMesh(s,q,solidOrdinal),packed=packFaceIds(m.vertices,i=>i+1),views=[],expected=[];
  const ids=new Map(m.faces.map((f,i)=>[f.slice(0,5).join(','),i+1]));
  for(let axis=0;axis<3;axis++)for(const direction of [-1,1]){
   const u=(axis+1)%3,v=(axis+2)%3,origin=[0,0,0];origin[axis]=direction===1?-1:9;const oracle=[];
   // Independently walk every column through actual overlay cells and neighboring halo.
   for(let j=0;j<8;j++)for(let i=0;i<8;i++){
    let nearest=null;
    for(let k=0;k<8;k++){const p=[0,0,0];p[axis]=k;p[u]=i;p[v]=j;if(!solidIds.has(o.cell(...p.map((x,l)=>x+q[l]))))continue;
     for(const sign of [-1,1]){const n=p.slice();n[axis]+=sign;if(solidIds.has(o.cell(...n.map((x,l)=>x+q[l]))))continue;
      const t=(k+(sign===1?1:0)-origin[axis])*direction,id=ids.get([...p,axis,sign].join(','));if(!id)throw Error('missing oracle face');if(!nearest||t<nearest.t)nearest={id,t};
     }
    }oracle.push(nearest);
   }
   for(const range of [12,96]){views.push({origin,axis,direction,span:8,range,width:8});expected.push(oracle);}
  }
  const result=await gpu.batch(packed,views);
  for(let j=0;j<views.length;j++)for(let i=0;i<64;i++){
   const r=decode(result[j],i,views[j].range),e=expected[j][i];pixels++;
   eq(r.id,e?.id??0);if(e){const err=Math.abs(r.depth-e.t);eq(err<=views[j].range*2/65535,true);depthMax=Math.max(depthMax,err);selected++;}else misses++;
   if(j%2){const first=decode(result[j-1],i,views[j-1].range);eq(r.id,first.id);if(e){eq(Math.abs(r.depth-first.depth)<=(views[j].range+views[j-1].range)*2/65535,true);depthPairs++;}}
  }
  eq(s.stats().resident<=4,true);eq(s.stats().bytes<=4096,true);sectionCount++;faces+=m.faces.length;
 }
 permit=false;assert.throws(()=>buildUndergroundSectionMesh(s,coords[0],solidOrdinal));revocations++;permit=true;assert.throws(()=>buildUndergroundSectionMesh(s,coords[0],solidOrdinal));revocations++;s.close();
}
eq(sectionCount,262);eq(faces,18664);assert.ok(selected>0&&misses>0);
console.log('S103 underground GPU raster',JSON.stringify({assertions,sectionCount,faces,pixels,selected,misses,depthPairs,depthMax,revocations,...await gpu.stats(),terrainWrites:0,liveOwnerGranted:false}));
}finally{await gpu.close();}
