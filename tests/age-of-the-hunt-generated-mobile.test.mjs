import test from 'node:test';
import assert from 'node:assert/strict';
import {v6BiomeAt} from '../src/manual-biomes/v6-balanced-biomes.mjs';
import {classifyLiveBiome} from '../src/mobs/live-game.mjs';
import {calculateGripWidth} from '../src/layout.mjs';
import {createWildlifeFeedback} from '../src/age-of-the-hunt/mobile-feedback.mjs';
import {FourRegionWorld,fourRegionProfile,M8_MOUNTAIN_GENERATOR} from '../src/manual-biomes/profile-world.mjs';
import {resolveV6SkyBiome,hasValidatedV6SkyProfile} from '../src/sky-v6-adapter.mjs';
function generationTests(assert,{v6BiomeAt,classifyLiveBiome}){
 const expected={meadow:12,alpine:7,desert:7,snow:7,forest:7};
 let total=0;
 for(const seed of [179,0,-123,2147483647]){
  const counts={meadow:0,alpine:0,desert:0,snow:0,forest:0};
  for(let z=0;z<5;z++)for(let x=0;x<8;x++){
   const a=v6BiomeAt(x*512,z*512,seed);
   const name=classifyLiveBiome(a?.name??"plains",4,false);
   assert.equal(Object.hasOwn(counts,name),true);counts[name]++;total++;
   if(a){assert.equal(a.center[0],x*512);assert.equal(a.center[1],z*512);}
  }
  for(const name of Object.keys(expected))assert.equal(counts[name],expected[name]);
 }
 assert.equal(total,160);
 assert.equal(classifyLiveBiome("wetland",4,false),null);
 assert.equal(classifyLiveBiome("volcanic",4,false),null);
 assert.equal(classifyLiveBiome("plains",-10,true),"cave");
 return total;
}
function mobileTests(assert,create,calculateGripWidth){
 let writes=0;
 function element(tag){return {tag,children:[],attrs:{},style:{},append(...v){this.children.push(...v)},setAttribute(k,v){this.attrs[k]=v},remove(){this.removed=true},set textContent(v){this.text=v;writes++},get textContent(){return this.text}}}
 const parent=element("div"),document={createElement:element},s={worldId:"w",profileId:"p",generationId:"g",playerId:"player"};
 let state="tracking",patch={},fail=false;
 const ui=create({parent,document,scope:s,readPresentation:tick=>{if(fail)throw Error("unavailable");return {...s,version:1,tick,active:true,creative:false,reviewOnly:true,state,position:[100,100,100],speciesId:"secret",text:"fake XP",...patch}}});
 const root=parent.children[0],notice=root.children[1];
 assert.equal(parent.children.length,1);assert.equal(root.style.pointerEvents,"none");assert.equal(notice.attrs.role,"status");assert.equal(notice.attrs["aria-live"],"polite");
 assert.equal(ui.refresh(1),true);assert.equal(notice.textContent,"Local trail clue under review.");const before=writes;assert.equal(ui.refresh(2),true);assert.equal(writes,before);
 for(const value of ["hunting","stealth","bait","trap","review"]){state=value;assert.equal(ui.refresh(3),true);assert.equal(notice.textContent.includes("fake XP"),false);}
 for(const value of [{active:false},{creative:true},{reviewOnly:false},{worldId:"other"},{tick:0},{state:"awarded"},{state:"__proto__"}]){patch=value;assert.equal(ui.refresh(4),false);assert.equal(notice.textContent,"Wildlife action unavailable.")}
 patch={};fail=true;assert.equal(ui.refresh(5),false);fail=false;assert.equal(ui.refresh(4),false);
 for(const [w,h] of [[568,320],[667,375],[844,390],[932,430],[956,440],[1180,520]])for(const mode of ["regular","large"]){const grip=calculateGripWidth(w,h,mode);assert.equal(w-2*grip>=245,true);assert.equal(root.style.maxWidth,"100%");}
 ui.dispose();assert.equal(root.removed,true);assert.equal(ui.refresh(6),false);ui.dispose();assert.equal(root.removed,true);
}
test('WH6 generated seeded biome classifications preserve original quotas',()=>generationTests(assert,{v6BiomeAt,classifyLiveBiome}));
test('WH8 detached mobile status view denies stale, foreign and reward claims',()=>mobileTests(assert,createWildlifeFeedback,calculateGripWidth));
test('WH6 exact original M8 profile, host biome source and physical natural columns',()=>{
 const seed=179,base=new FourRegionWorld(seed,fourRegionProfile(seed,M8_MOUNTAIN_GENERATOR)),world={seed,base};
 assert.equal(hasValidatedV6SkyProfile(world),true);
 const sites=[[0,0],[512,0],[0,512],[-512,0],[0,-512]];
 const names=new Set();
 for(const [x,z] of sites){
  const region=resolveV6SkyBiome(world,x,z),name=classifyLiveBiome(region?.name??'plains',4,false);
  names.add(name);let solids=0;
  for(let y=0;y<=19;y++){const block=base.get(x,y,z);assert.equal(Number.isInteger(block),true);if(block!==0)solids++;}
  assert.equal(solids>0,true);
 }
 assert.equal(names.size,5);assert.equal(base.edits.size,0);
});
