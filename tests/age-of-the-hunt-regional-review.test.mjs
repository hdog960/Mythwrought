import test from 'node:test';
import assert from 'node:assert/strict';
import {speciesRegistry} from '../src/mobs/species.mjs';
import {createWorldQuery} from '../src/mobs/world-query.mjs';
import {classifyLiveBiome} from '../src/mobs/live-game.mjs';
import {BLOCK} from '../src/voxel.mjs';
import {inspectRegionalCandidate,inspectCoverCandidate} from '../src/age-of-the-hunt/regional-review.mjs';
function runRegionalTests(assert,{speciesRegistry,createWorldQuery,classifyLiveBiome,BLOCK,inspectRegionalCandidate,inspectCoverCandidate}){
 const habitats=["meadow","forest","alpine","desert","snow","cave","wetland","volcanic"];
 let biome="meadow",light=.7,rev=7,loaded=true,wall=false,floor=0,unknownRay=false;
 const world={get(x,y,z){return y<floor||wall&&x===2&&y>=floor&&y<floor+3&&z===0?BLOCK.STONE:BLOCK.AIR}};
 const query=createWorldQuery(world,{resident:()=>loaded,revision:()=>rev,observe:()=>({biome,hazard:false,light,dayPhase:light<.5?"night":"day"})});
 const counts={admitted:0,denied:0,ground:0,unmapped:0};
 for(const sp of speciesRegistry)for(const habitat of habitats){
 biome=habitat;floor=habitat==="cave"?-10:0;light=habitat==="cave"?.2:.7;
 const x=inspectRegionalCandidate({query,site:[8.5,floor,.5],observer:[.5,floor,.5],speciesId:sp.id});
 const expected=sp.habitat.biomes.includes(habitat)&&floor>=sp.habitat.depth[0]&&floor<=sp.habitat.depth[1]&&light>=sp.habitat.light[0]&&light<=sp.habitat.light[1];
 assert.equal(x.ok,expected);
 if(x.ok){counts.admitted++;assert.equal(x.candidate.naturalLifetimeVerified,false);assert.equal(x.candidate.traceMedium,sp.movement.capabilities.includes("walk")?"ground-candidate":"no-ground-trace");if(x.candidate.traceMedium==="ground-candidate")counts.ground++;if(["wetland","volcanic"].includes(habitat))counts.unmapped++}else counts.denied++;
 }
 for(const [raw,y,cave,expect] of [["plains",0,false,"meadow"],["enchanted",0,false,"forest"],["mountains",0,false,"alpine"],["desert",0,false,"desert"],["snow",0,false,"snow"],["plains",-10,true,"cave"],["wetland",0,false,null],["volcanic",0,false,null]])assert.equal(classifyLiveBiome(raw,y,cave),expect);
 floor=0;light=.7;biome="meadow";
 const sp=speciesRegistry.find(s=>s.habitat.biomes.includes("meadow")&&s.movement.capabilities.includes("walk"));
 const input={query,site:[8.5,0,.5],observer:[.5,0,.5],speciesId:sp.id};
 assert.equal(inspectRegionalCandidate({...input,speciesId:"not-a-species"}).ok,false);
 loaded=false;assert.equal(inspectRegionalCandidate(input).ok,false);loaded=true;
 assert.equal(inspectRegionalCandidate({...input,site:[1,0,.5]}).ok,false);
 const mob={species:sp,position:[.5,0,.5],state:"active"},target={id:"player",position:[4.5,0,.5],height:1.72,alive:true};
 const c={query,mob,target};const open=inspectCoverCandidate(c);assert.equal(open.ok,true);assert.equal(open.review.visible,true);assert.equal(open.review.coverCandidate,false);
 wall=true;const covered=inspectCoverCandidate(c);assert.equal(covered.ok,true);assert.equal(covered.review.visible,false);assert.equal(covered.review.coverCandidate,true);assert.equal(covered.review.heardPlayer,null);assert.equal(covered.review.authoritativeDetection,false);
 const unavailable={...query,residentAt:p=>p[0]<2||p[0]>3};assert.equal(inspectCoverCandidate({...c,query:unavailable}).ok,false);
 assert.equal(inspectCoverCandidate({...c,target:{...target,position:[50,0,.5]}}).ok,false);
 assert.equal(inspectCoverCandidate({...c,mob:{...mob,state:"dormant"}}).ok,false);
 loaded=false;assert.equal(inspectCoverCandidate(c).ok,false);
 return counts;
}
test('WH6/7 all original species across controlled legacy voxel habitats and real sight rays',()=>runRegionalTests(assert,{speciesRegistry,createWorldQuery,classifyLiveBiome,BLOCK,inspectRegionalCandidate,inspectCoverCandidate}));
