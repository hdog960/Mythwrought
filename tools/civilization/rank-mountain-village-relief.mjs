// Advisory only: order authentic regional Mountain Village candidates using pure terrain estimates.
// No world/save/authority, no acceptance change. The normal discovery and full brush checks still run.
import assert from 'node:assert/strict';
import {terrainHeight} from '../../src/voxel.mjs';
import {WORLD_MAX_Y} from '../../src/depth.mjs';
import {v6BiomeAt} from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import {planMountainV8Candidate} from '../../src/manual-biomes/mountain-v8-candidate.mjs';
import {inspectPrimarySettlementSite,matchesPrimarySettlementBiome,settlementClassAtRegion,settlementBiomeAt} from '../../src/civilization/site-discovery.mjs';
import {WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR as generator} from '../../src/environment-ground.mjs';
const offsets=[[4,0],[-4,0],[0,4],[0,-4]],alt=[[0,-120],[0,120],[-120,0],[120,0],[-120,-120],[-120,120],[120,-120],[120,120],[0,0]];
const range=a=>Math.max(...a)-Math.min(...a);
function point(seed,x,z){const legacy=terrainHeight(x,z,seed),b=v6BiomeAt(x,z,seed),neighbor=offsets.map(([dx,dz])=>[terrainHeight(x+dx,z+dz,seed),v6BiomeAt(x+dx,z+dz,seed)]);const p=planMountainV8Candidate({x,z,seed,legacyTop:legacy,biomeWeight:b.weight,biomeName:b.name,neighborTops:neighbor.map(v=>v[0]),neighborBiomeWeights:neighbor.map(v=>v[1]?.name==='mountain'?v[1].weight:0),worldMaxY:WORLD_MAX_Y});return {legacy,estimated:p?.top??legacy};}
function score(seed,x,z){const a=[];for(const dx of [-16,-8,0,8,16])for(const dz of [-16,-8,0,8,16]){if(settlementBiomeAt(x+dx,z+dz,seed)!=='mountain')return null;a.push(point(seed,x+dx,z+dz));}const old=range(a.map(p=>p.legacy)),pred=range(a.map(p=>p.estimated));const uncertainty=range(a.flatMap(p=>[p.legacy,p.estimated]));return {center:[x,z],legacyRelief:old,predictedRelief:pred,uncertainty,rank:Math.max(old,pred)+uncertainty*.25};}
export function rankMountainVillages(villages){const rows=villages.map(({seed,region:[rx,rz]})=>{const fake={seed,edits:new Map(),generationProfile:{generator},get:()=>0,shatteredPeaksTerraceTopY:()=>undefined};const center=inspectPrimarySettlementSite(fake,rx,rz).refusal?.centerXZ;const primary=center&&score(seed,...center);const alternatives=alt.map(([x,z])=>score(seed,rx*768+384+x,rz*768+384+z)).filter(Boolean).sort((a,b)=>a.rank-b.rank);const best=[primary,...alternatives].filter(Boolean).sort((a,b)=>a.rank-b.rank)[0];return {seed,region:[rx,rz],primary,best,score:best?.rank??1e6};});return rows.sort((a,b)=>a.score-b.score||a.seed-b.seed||a.region[0]-b.region[0]||a.region[1]-b.region[1]);}
export function listMountainVillages(seeds,span){assert(Number.isSafeInteger(span)&&span>=0&&span<=50);return seeds.flatMap(seed=>Array.from({length:(2*span+1)**2},(_,i)=>[i%(2*span+1)-span,Math.floor(i/(2*span+1))-span]).filter(([x,z])=>settlementClassAtRegion(seed,x,z)==='village'&&matchesPrimarySettlementBiome(seed,x,z,'mountain')).map(region=>({seed,region})));}
